/**
 * @file dataset/lib/session.js
 *
 * One HTTP session against a PKP app, as one person's browser would hold
 * it: a cookie jar over Node's fetch, the session's CSRF token, and helpers
 * for the three kinds of write the screens send:
 *
 *   - the REST API (`api`): JSON bodies, or form-encoded ones the way
 *     jQuery's `$.param` encodes them (the older Vue forms post that way);
 *     PUT and DELETE travel as POST with `X-Http-Method-Override`, as the UI
 *     sends them, unless the caller asks for the real method;
 *   - the legacy handlers (`legacy`): `$$$call$$$/...` components that answer
 *     200 with a JSON message whose `status` says whether it worked;
 *   - plain page forms (`form`): sign-in, registration, the installer.
 *
 * Every helper checks the answer and throws a StepError naming the step,
 * the request and the response, so the build stops at the first fault.
 */
'use strict';

class StepError extends Error {
    constructor(step, request, response, why) {
        const body = response && typeof response.body === 'string' ? response.body.replace(/\s+/g, ' ').slice(0, 1500) : '';
        super(
            `${step ? `[${step}] ` : ''}${why}\n  request: ${request.method} ${request.url}` +
                (request.summary ? `\n  sent: ${request.summary}` : '') +
                (response ? `\n  answer: HTTP ${response.status}${body ? ` ${body}` : ''}` : ''),
        );
        this.name = 'StepError';
    }
}

/** jQuery's `$.param` (traditional = false): nested objects as `a[b]`, scalar arrays as `a[]`, object arrays as `a[0][b]`. */
function param(data) {
    const parts = [];
    const add = (key, value) => {
        if (value === null || value === undefined) value = '';
        parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`.replace(/%20/g, '+'));
    };
    const build = (prefix, value) => {
        if (Array.isArray(value)) {
            value.forEach((v, i) => build(`${prefix}[${v !== null && typeof v === 'object' ? i : ''}]`, v));
        } else if (value !== null && typeof value === 'object') {
            for (const [k, v] of Object.entries(value)) build(`${prefix}[${k}]`, v);
        } else {
            add(prefix, value);
        }
    };
    if (Array.isArray(data))
        data.forEach(([k, v]) => add(k, v)); // [name, value] pairs, as a form serializes
    else for (const [k, v] of Object.entries(data)) build(k, v);
    return parts.join('&');
}

class Session {
    /**
     * @param {string} baseUrl e.g. http://127.0.0.1:8070 (no trailing slash)
     * @param {{name?: string}} [options] name: whose browser this is, for messages
     */
    constructor(baseUrl, {name = 'anonymous'} = {}) {
        this.baseUrl = baseUrl.replace(/\/+$/, '');
        this.name = name;
        this.cookies = new Map();
        this.csrfToken = null;
        this.step = null; // the step the next error names
    }

    url(path) {
        return /^https?:\/\//.test(path) ? path : `${this.baseUrl}${path.startsWith('/') ? '' : '/'}${path}`;
    }

    cookieHeader() {
        return [...this.cookies].map(([k, v]) => `${k}=${v}`).join('; ');
    }

    keepCookies(res) {
        for (const c of res.headers.getSetCookie()) {
            const [pair, ...attrs] = c.split(';');
            const eq = pair.indexOf('=');
            const name = pair.slice(0, eq).trim();
            const value = pair.slice(eq + 1).trim();
            const expired = attrs.some((a) => /^\s*max-age=(0|-)/i.test(a)) || value === 'deleted' || value === '';
            if (expired) this.cookies.delete(name);
            else this.cookies.set(name, value);
        }
    }

    /**
     * One request. Redirects are not followed; the answer is {status, headers, body, json, location}.
     * @param {string} method
     * @param {string} path
     * @param {{body?: any, contentType?: string, headers?: object, summary?: string}} [options]
     */
    async raw(method, path, {body, contentType, headers = {}, summary} = {}) {
        const url = this.url(path);
        const h = {
            Accept: 'application/json, text/html;q=0.9, */*;q=0.8',
            ...headers,
        };
        if (this.cookies.size) h.Cookie = this.cookieHeader();
        if (contentType) h['Content-Type'] = contentType;
        let res;
        try {
            res = await fetch(url, {method, headers: h, body, redirect: 'manual'});
        } catch (e) {
            throw new StepError(this.step, {method, url, summary}, null, `no answer (${e.cause ? e.cause.code || e.cause.message : e.message})`);
        }
        this.keepCookies(res);
        const text = await res.text();
        let json;
        if ((res.headers.get('content-type') || '').includes('json')) {
            try {
                json = JSON.parse(text);
            } catch {
                json = undefined;
            }
        }
        return {
            status: res.status,
            headers: res.headers,
            body: text,
            json,
            location: res.headers.get('location'),
            request: {method, url, summary},
        };
    }

    fail(answer, why) {
        throw new StepError(this.step, answer.request, answer, why);
    }

    /** A GET that must answer `expect` (default 200). */
    async get(path, {expect = 200} = {}) {
        const answer = await this.raw('GET', path);
        if (![].concat(expect).includes(answer.status)) this.fail(answer, `expected HTTP ${expect}`);
        return answer;
    }

    /** A GET of a JSON API read. */
    async getJson(path) {
        const answer = await this.get(path);
        if (answer.json === undefined) this.fail(answer, 'expected a JSON answer');
        return answer.json;
    }

    /**
     * A REST API write as the UI sends it.
     * @param {'POST'|'PUT'|'DELETE'} method
     * @param {string} path
     * @param {object} [data]
     * @param {{as?: 'json'|'form'|'none', override?: boolean, overrideAlways?: boolean, expect?: number}} [options]
     *   as: body encoding (default json); override: send PUT/DELETE as POST with
     *   X-Http-Method-Override (default true, the UI's way); overrideAlways: the
     *   header on a POST too (Form.vue's $.ajax); expect: status (default 200)
     */
    async api(method, path, data = {}, {as = 'json', override = true, overrideAlways = false, expect = 200} = {}) {
        const headers = {
            'X-Csrf-Token': this.csrfToken || '',
            'X-Requested-With': 'XMLHttpRequest',
        };
        let sendMethod = method;
        if (override && (overrideAlways || (method !== 'POST' && method !== 'GET'))) {
            headers['X-Http-Method-Override'] = method; // Form.vue sends it even with POST
            sendMethod = 'POST';
        }
        let body;
        let contentType;
        if (as === 'json') {
            body = JSON.stringify(data);
            contentType = 'application/json';
        } else if (as === 'form') {
            body = param(data);
            contentType = 'application/x-www-form-urlencoded; charset=UTF-8';
        }
        const summary = body ? body.slice(0, 300) : '';
        const answer = await this.raw(sendMethod, path, {
            body,
            contentType,
            headers,
            summary: `${method !== sendMethod ? `(${method}) ` : ''}${summary}`,
        });
        if (answer.status !== expect) this.fail(answer, `expected HTTP ${expect}`);
        return answer.json;
    }

    /** A multipart POST (file uploads); `fields` values are strings, `files` [{field, name, path|buffer, type}]. */
    async multipart(path, fields, files, {headers = {}, expect = 200} = {}) {
        const fs = require('fs');
        const form = new FormData();
        for (const [k, v] of Object.entries(fields)) form.append(k, String(v));
        for (const f of files) {
            const buffer = f.buffer || fs.readFileSync(f.path);
            form.append(f.field, new Blob([buffer], {type: f.type || 'application/octet-stream'}), f.name);
        }
        const answer = await this.raw('POST', path, {
            body: form,
            headers: {
                'X-Csrf-Token': this.csrfToken || '',
                'X-Requested-With': 'XMLHttpRequest',
                ...headers,
            },
            summary: `multipart ${Object.keys(fields).join(',')} + ${files.map((f) => f.name).join(',')}`,
        });
        if (answer.status !== expect) this.fail(answer, `expected HTTP ${expect}`);
        return answer;
    }

    /**
     * A legacy `$$$call$$$` handler write: form-encoded with the CSRF token,
     * answered 200 with `{status: true, content, event...}` on success.
     * @returns {Promise<object>} the parsed JSON message
     */
    async legacy(path, data = {}, {csrfInBody = true} = {}) {
        let fields = data;
        if (csrfInBody) fields = Array.isArray(data) ? setFields(data, {csrfToken: this.csrfToken}) : {csrfToken: this.csrfToken, ...data};
        const body = param(fields);
        const answer = await this.raw('POST', path, {
            body,
            contentType: 'application/x-www-form-urlencoded; charset=UTF-8',
            headers: {
                'X-Requested-With': 'XMLHttpRequest',
                'X-Csrf-Token': this.csrfToken || '',
            },
            summary: body.slice(0, 300),
        });
        if (answer.status !== 200) this.fail(answer, 'expected HTTP 200');
        if (!answer.json) this.fail(answer, 'expected a JSON message');
        if (answer.json.status !== true) this.fail(answer, 'the handler answered status false');
        await this.fetchNotifications(path);
        return answer.json;
    }

    /**
     * What the page does after every legacy form submit and link action
     * (AjaxFormHandler, LinkActionHandler: the `notifyUser` event): fetch the
     * user's notifications, which shows and deletes the trivial ones
     * ("Locale settings saved." and the like).
     */
    async fetchNotifications(fromPath) {
        const context = (fromPath.match(/\/index\.php\/([^/]+)\//) || [])[1] || 'index';
        const answer = await this.raw('GET', `/index.php/${context}/en/notification/fetchNotification`);
        if (answer.status !== 200) this.fail(answer, 'expected HTTP 200 from fetchNotification');
    }

    /** A legacy handler read (GET), whose JSON message must say status true; returns the message. */
    async legacyGet(path) {
        const answer = await this.get(path);
        if (!answer.json) this.fail(answer, 'expected a JSON message');
        if (answer.json.status !== true) this.fail(answer, 'the handler answered status false');
        return answer.json;
    }

    /** A page form post (urlencoded), expecting `expect` (default a 302 redirect). */
    async form(path, data, {expect = 302} = {}) {
        const body = param(data);
        const answer = await this.raw('POST', path, {
            body,
            contentType: 'application/x-www-form-urlencoded',
            summary: body.replace(/(password2?|adminPassword2?|databasePassword)=[^&]*/g, '$1=***').slice(0, 300),
        });
        if (![].concat(expect).includes(answer.status)) this.fail(answer, `expected HTTP ${expect}`);
        return answer;
    }
}

// Smarty's form builder writes attributes back to back (`placeholder="English"rows="10"`).
function attr(tag, name) {
    const m = tag.match(new RegExp(`[\\s"']${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'));
    if (!m) return null;
    return decodeEntities(m[2] ?? m[3] ?? m[4] ?? '');
}

function hasAttr(tag, name) {
    return new RegExp(`[\\s"']${name}(\\s|=|>|/)`, 'i').test(tag);
}

/**
 * The fields a browser would submit from a form (its successful controls),
 * as [name, value] pairs in document order: inputs (checkboxes and radios
 * only when checked; no buttons, no files), selects (their selected
 * options, a single select's first option otherwise) and textareas.
 * @param {string} html a page or a fragment
 * @param {string} [formId] the form's id; the first form otherwise, or the whole text when it has no <form>
 * @returns {Array<[string, string]>}
 */
function formFields(html, formId) {
    let scope = html;
    const forms = [...html.matchAll(/<form\b[^>]*>[\s\S]*?<\/form>/gi)].map((m) => m[0]);
    if (formId) {
        scope = forms.find((f) => attr(f.match(/<form\b[^>]*>/i)[0], 'id') === formId);
        if (!scope) throw new Error(`no form #${formId} in the page`);
    } else if (forms.length) {
        scope = forms[0];
    }
    const pairs = [];
    const re = /<(input|select|textarea)\b([^>]*)>([\s\S]*?)(?=<(?:input|select|textarea)\b|$)/gi;
    for (const m of scope.matchAll(re)) {
        const kind = m[1].toLowerCase();
        const tag = `<${kind}${m[2]}>`;
        const name = attr(tag, 'name');
        if (!name || hasAttr(tag, 'disabled')) continue;
        if (kind === 'input') {
            const type = (attr(tag, 'type') || 'text').toLowerCase();
            if (['submit', 'button', 'image', 'reset', 'file'].includes(type)) continue;
            if ((type === 'checkbox' || type === 'radio') && !hasAttr(tag, 'checked')) continue;
            // FormHandler renames a datepicker's visible input; its hidden altField carries the value.
            const datepicker = /(^|\s)datepicker(\s|$)/.test(attr(tag, 'class') || '');
            pairs.push([datepicker ? `${name}-removed` : name, attr(tag, 'value') ?? (type === 'checkbox' || type === 'radio' ? 'on' : '')]);
        } else if (kind === 'textarea') {
            const body = m[3].split(/<\/textarea>/i)[0];
            pairs.push([name, decodeEntities(body)]);
        } else {
            const body = m[3].split(/<\/select>/i)[0];
            const options = [...body.matchAll(/<option\b([^>]*)>([\s\S]*?)(?=<option\b|<\/optgroup|$)/gi)].map((o) => ({
                value: attr(`<option${o[1]}>`, 'value') ?? decodeEntities(o[2].replace(/<\/option>[\s\S]*$/i, '').trim()),
                selected: hasAttr(`<option${o[1]}>`, 'selected'),
            }));
            const chosen = options.filter((o) => o.selected);
            if (chosen.length) chosen.forEach((o) => pairs.push([name, o.value]));
            else if (!hasAttr(tag, 'multiple') && options.length) pairs.push([name, options[0].value]);
        }
    }
    return pairs;
}

/**
 * The checkbox or radio a person ticks by its label: the [name, value] of
 * the input inside the `<label>` whose text contains `text` (or labelled
 * by a `for`), as the form would submit it.
 */
function checkboxByLabel(html, text, {scope} = {}) {
    const within = scope ? html.slice(html.indexOf(scope)) : html;
    for (const m of within.matchAll(/<label\b([^>]*)>([\s\S]*?)<\/label>/gi)) {
        const plain = decodeEntities(m[2].replace(/<[^>]+>/g, ' '))
            .replace(/\s+/g, ' ')
            .trim();
        if (!plain.includes(text)) continue;
        let input = m[2].match(/<input\b[^>]*>/i);
        if (!input) {
            const id = attr(`<label${m[1]}>`, 'for');
            if (id) input = within.match(new RegExp(`<input\\b[^>]*id="${id.replace(/[[\]]/g, '\\$&')}"[^>]*>`, 'i'));
        }
        if (input) return [attr(input[0], 'name'), attr(input[0], 'value') ?? 'on'];
    }
    throw new Error(`no checkbox labelled "${text}" in the form`);
}

/** The options of a select (value and label), for looking an id up by its label. */
function selectOptions(html, name) {
    const m = html.match(new RegExp(`<select\\b[^>]*name="${name.replace(/[[\]]/g, '\\$&')}"[^>]*>([\\s\\S]*?)</select>`, 'i'));
    if (!m) return [];
    return [...m[1].matchAll(/<option\b([^>]*)>([\s\S]*?)<\/option>/gi)].map((o) => ({
        value: attr(`<option${o[1]}>`, 'value'),
        label: decodeEntities(o[2].replace(/<[^>]+>/g, '').trim()),
    }));
}

/**
 * Replace (or add) fields in a pairs list: each key of `values` drops the
 * pairs of that name and adds its value(s) (an array adds one pair each).
 */
function setFields(pairs, values) {
    const out = [];
    const done = new Set();
    const expand = (k, v) => [].concat(v).map((one) => [k, one === null || one === undefined ? '' : String(one)]);
    for (const [k, v] of pairs) {
        if (!(k in values)) out.push([k, v]);
        else if (!done.has(k)) {
            out.push(...expand(k, values[k])); // in the field's place, as the form serializes it
            done.add(k);
        }
    }
    for (const [k, v] of Object.entries(values)) if (!done.has(k)) out.push(...expand(k, v));
    return out;
}

/** The value of `<input name="name" value="...">` in a page, or null. */
function inputValue(html, name) {
    const tag = html.match(new RegExp(`<input[^>]*name="${name.replace(/[[\]]/g, '\\$&')}"[^>]*>`));
    if (!tag) return null;
    const value = tag[0].match(/value="([^"]*)"/);
    return value ? decodeEntities(value[1]) : '';
}

function decodeEntities(s) {
    return s
        .replace(/&quot;/g, '"')
        .replace(/&#0?39;/g, "'")
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&amp;/g, '&');
}

module.exports = {
    Session,
    StepError,
    param,
    formFields,
    checkboxByLabel,
    selectOptions,
    setFields,
    inputValue,
    decodeEntities,
};
