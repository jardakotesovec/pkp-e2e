/**
 * @file dataset/lib/pkp.js
 *
 * The verbs OJS, OMP and OPS share, each one the requests a person's
 * actions on the screens send: install, sign in, create a context, save
 * its settings, invite a user and accept as them, register, create and
 * submit a submission, upload a file, record a decision, assign a reviewer
 * or a participant, perform a review, create a version, publish… Nothing
 * app-specific lives here: the context path, role (user group) names,
 * genre names and stage ids come from the caller or are looked up the way
 * the screens look them up.
 *
 * The Builder holds the run: the address, one signed-in Session per user
 * (`b.as('dbarnes')`), the mail catcher, and `b.step()`, which prints one
 * progress line per step and names the step in any error.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const {Session, formFields, checkboxByLabel, selectOptions, setFields, inputValue, decodeEntities} = require('./session.js');
const {MailCatcher} = require('./mail.js');

/** The dataset's password convention: the username twice; admin's is admin. */
function passwordOf(username) {
    return username === 'admin' ? 'admin' : `${username}${username}`;
}

let requestCount = 0;

class Builder {
    constructor({app, env, filesDir}) {
        this.app = app;
        this.env = env;
        this.baseUrl = env.BASE_URL.replace(/\/+$/, '');
        this.filesDir = filesDir;
        this.mail = new MailCatcher(env.MAIL_URL);
        this.sessions = new Map();
        this.steps = 0;
        this.context = null; // the context's url path, once the script sets it
        this.current = null; // the step running now
        this.data = {}; // what the script looked up and keeps (ids by name…)
    }

    requests() {
        return requestCount;
    }

    newSession(name) {
        const s = new Session(this.baseUrl, {name});
        const raw = s.raw.bind(s);
        s.raw = (...args) => {
            requestCount++;
            s.step = this.current;
            return raw(...args);
        };
        return s;
    }

    /** The page/API path prefix of the context (or the site with `index`). */
    url(rest, context = this.context) {
        return `/index.php/${context}/${rest.replace(/^\//, '')}`;
    }

    api(rest, context = this.context) {
        return this.url(`api/v1/${rest.replace(/^\//, '')}`, context);
    }

    /** A path under the context's legacy component router. */
    component(rest, context = this.context) {
        return this.url(`$$$call$$$/${rest.replace(/^\//, '')}`, context);
    }

    file(name) {
        const p = path.join(this.filesDir, name);
        if (!fs.existsSync(p)) throw new Error(`no upload fixture dataset/files/${name}`);
        return p;
    }

    /** The user's browser, signed in through the login form the first time it is asked for. */
    async as(username) {
        let s = this.sessions.get(username);
        if (!s) {
            s = this.newSession(username);
            await signIn(this, s, username);
            this.sessions.set(username, s);
        }
        return s;
    }

    /** Forget a user's browser (they signed out); the next `as()` signs in again. */
    signOut(username) {
        this.sessions.delete(username);
    }

    /** A browser nobody is signed in to. */
    anonymous() {
        return this.newSession('anonymous');
    }

    /**
     * One step: `fn(session)` as `username` (null: no session handed in),
     * timed and printed; errors carry the label.
     */
    async step(label, username, fn) {
        const started = Date.now();
        this.current = `${label}${username ? ` (as ${username})` : ''}`;
        const session = username ? await this.as(username) : null;
        const result = await fn(session);
        this.steps++;
        console.log(`  ${label}${username ? ` — ${username}` : ''} (${((Date.now() - started) / 1000).toFixed(2)} s)`);
        return result;
    }
}

// ---------------------------------------------------------------------------
// Site: install, sign in
// ---------------------------------------------------------------------------

/**
 * The installer's form as an administrator fills it in: the page's own
 * defaults, the admin account, the database and files directory from the
 * environment, the extra locales. It answers once the install (and the
 * ROR registry import) is done.
 */
async function install(b, {adminUsername = 'admin', adminEmail, locale = 'en', additionalLocales = []}) {
    return b.step('install', null, async () => {
        const s = b.anonymous();
        const page = await s.get('/index.php/index/en/install');
        let fields = formFields(page.body, 'installForm');
        const drivers = selectOptions(page.body, 'databaseDriver');
        const driver = drivers.find((o) => o.label === b.env.DBTYPE || o.value === b.env.DBTYPE);
        if (!driver) throw new Error(`the installer offers no database driver "${b.env.DBTYPE}" (${drivers.map((o) => o.label).join(', ')})`);
        fields = setFields(fields, {
            adminUsername,
            adminPassword: passwordOf(adminUsername),
            adminPassword2: passwordOf(adminUsername),
            adminEmail,
            locale,
            'additionalLocales[]': [...new Set([locale, ...additionalLocales])],
            filesDir: b.env.FILESDIR,
            databaseDriver: driver.value,
            databaseHost: b.env.DBHOST,
            databaseUsername: b.env.DBUSERNAME,
            databasePassword: b.env.DBPASSWORD,
            databaseName: b.env.DBNAME,
            submitFormButton: '',
        });
        const done = await s.form('/index.php/index/en/install/install', fields, {
            expect: 200,
        });
        if (!/has completed successfully/.test(done.body)) {
            const error = (done.body.match(
                /<div class="pkp_notification[\s\S]*?<\/div>|<p class="error">[\s\S]*?<\/p>|<span class="error">[\s\S]*?<\/span>/,
            ) || [''])[0];
            s.fail(done, `the installer did not report success ${error.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')}`);
        }
    });
}

/** The login form: its CSRF token, then the credentials; the session keeps the token for the API. */
async function signIn(b, s, username, {context = 'index'} = {}) {
    const page = await s.get(b.url('en/login', context));
    const token = inputValue(page.body, 'csrfToken');
    if (!token) s.fail(page, 'no csrfToken on the login form');
    const answer = await s.form(b.url('en/login/signIn', context), {
        csrfToken: token,
        source: '',
        username,
        password: passwordOf(username),
        remember: '1',
    });
    if (/\/login(\?|$|\/)/.test(answer.location || '')) s.fail(answer, `signing in as ${username} was refused`);
    s.csrfToken = token;
    return s;
}

// ---------------------------------------------------------------------------
// The screens' state: the Vue pages' init data and their forms
// ---------------------------------------------------------------------------

/** The JSON value starting at `text[start]` (an object or array), scanned with strings honoured. */
function scanJson(text, start) {
    let depth = 0;
    let inString = false;
    for (let i = start; i < text.length; i++) {
        const c = text[i];
        if (inString) {
            if (c === '\\') i++;
            else if (c === '"') inString = false;
        } else if (c === '"') inString = true;
        else if (c === '{' || c === '[') depth++;
        else if (c === '}' || c === ']') {
            depth--;
            if (depth === 0) return JSON.parse(text.slice(start, i + 1));
        }
    }
    throw new Error('unterminated JSON in the page');
}

/**
 * The data the page hands its Vue components: every
 * `pkp.registry.init('<id>', '<Type>', {...})` and `pageInitConfig = {...}`.
 * @returns {Array<{id: string, type: string, data: object}>}
 */
function pageState(html) {
    const out = [];
    for (const m of html.matchAll(/pkp\.registry\.init\(\s*['"]([^'"]*)['"]\s*,\s*['"]([^'"]*)['"]\s*,\s*/g)) {
        out.push({
            id: m[1],
            type: m[2],
            data: scanJson(html, m.index + m[0].length),
        });
    }
    for (const m of html.matchAll(/pageInitConfig\s*=\s*/g)) {
        out.push({
            id: 'pageInitConfig',
            type: 'pageInitConfig',
            data: scanJson(html, m.index + m[0].length),
        });
    }
    return out;
}

/** The first object anywhere in `root` for which `test(object)` holds (depth first). */
function findDeep(root, test) {
    const stack = [root];
    while (stack.length) {
        const v = stack.shift();
        if (v && typeof v === 'object') {
            if (!Array.isArray(v) && test(v)) return v;
            for (const child of Object.values(v)) if (child && typeof child === 'object') stack.push(child);
        }
    }
    return null;
}

/** A form component (by its id) of a page's state, or of a page's HTML. */
function vueForm(stateOrHtml, formId) {
    const states = typeof stateOrHtml === 'string' ? pageState(stateOrHtml) : stateOrHtml;
    for (const s of states) {
        const form = findDeep(s.data, (o) => o.id === formId && Array.isArray(o.fields) && 'action' in o);
        if (form) return form;
    }
    throw new Error(`no form "${formId}" in the page's state (${states.map((s) => s.type).join(', ') || 'no state'})`);
}

/**
 * What the form sends when its Save is pressed (ui-library Form.vue
 * `submitValues`): every field not inert, multilingual ones in the form's
 * locales only, empty arrays as '', plus its hidden fields — with the
 * values the person typed (`changes`) applied first. A multilingual
 * field's change is merged per locale.
 */
function vueFormValues(form, changes = {}) {
    const locales = (form.supportedFormLocales || []).map((l) => l.key);
    const known = new Set(form.fields.map((f) => f.name));
    for (const name of Object.keys(changes)) {
        if (!known.has(name) && !(form.hiddenFields && name in form.hiddenFields)) throw new Error(`form "${form.id}" has no field "${name}"`);
    }
    const values = {};
    for (const field of form.fields) {
        if (field.isInert) continue;
        let value = field.value;
        if (field.name in changes) {
            const change = changes[field.name];
            value = field.isMultilingual && change && typeof change === 'object' && !Array.isArray(change) ? {...(value || {}), ...change} : change;
        }
        const empty = (v) => (Array.isArray(v) && !v.length ? '' : v);
        if (!field.isMultilingual) {
            values[field.name] = empty(value);
        } else {
            const perLocale = {};
            // A form whose locales the page sets later (the workflow's dialogs) has none of its own yet.
            for (const key of Object.keys(value || {})) if (!locales.length || locales.includes(key)) perLocale[key] = empty(value[key]);
            if (Object.keys(perLocale).length) values[field.name] = perLocale;
        }
    }
    const hidden = {...(form.hiddenFields || {})};
    for (const name of Object.keys(hidden)) if (name in changes) hidden[name] = changes[name];
    return {...values, ...hidden};
}

/** Press Save on a Vue form: its values (with `changes`) to its action, as $.ajax sends them. */
async function submitVueForm(s, form, changes = {}, {expect = 200} = {}) {
    const values = vueFormValues(form, changes);
    return s.api(form.method, form.action, values, {
        as: 'form',
        override: true,
        overrideAlways: true,
        expect,
    });
}

// ---------------------------------------------------------------------------
// The email composer
// ---------------------------------------------------------------------------

/** ui-library's renderPreparedContent: each `{$key}` replaced by its value. */
function renderPrepared(text, variables) {
    return variables.reduce((out, v) => out.split(`{$${v.key}}`).join(v.value), text || '');
}

/**
 * The subject and body the composer sends untouched (Composer.vue): the
 * template (`templateKey`, else the composer's initial one, else its first)
 * in `locale`, its variables filled in; {$recipientName} stays for
 * separate emails, else becomes the selected recipients' names.
 * @param {object} composer the composer's props from the page or step state
 */
function composeEmail(composer, {locale, templateKey, recipientNames = null} = {}) {
    const templates = composer.emailTemplates || [];
    const key = templateKey || composer.initialTemplateKey;
    const template = templates.find((t) => t.key === key) || templates[0];
    if (!template) throw new Error(`the composer has no email template${key ? ` ${key}` : ''}`);
    locale = locale || composer.locale || Object.keys(template.body)[0];
    const variables = ((composer.variables && composer.variables[locale]) || []).map((v) => ({...v}));
    const recipient = variables.find((v) => v.key === 'recipientName');
    if (recipient) {
        if (composer.separateEmails) recipient.value = '{$recipientName}';
        else if (composer.canChangeRecipients) recipient.value = recipientNames && recipientNames.length ? recipientNames.join(', ') : '{$recipientName}';
    }
    return {
        key: template.key,
        locale,
        subject: renderPrepared(template.subject[locale], variables),
        body: renderPrepared(template.body[locale], variables),
    };
}

// ---------------------------------------------------------------------------
// Legacy forms ($$$call$$$ handlers)
// ---------------------------------------------------------------------------

/** The action attribute of a form in a fragment. */
function formAction(html, formId) {
    const tag = [...html.matchAll(/<form\b[^>]*>/gi)].map((m) => m[0]).find((t) => !formId || new RegExp(`\\sid="${formId}"`).test(t));
    const action = tag && tag.match(/\saction="([^"]*)"/);
    if (!action) throw new Error(`no form${formId ? ` #${formId}` : ''} with an action in the fragment`);
    return decodeEntities(action[1]);
}

/**
 * Open a legacy modal form (GET `openPath`, a JSON message whose content is
 * the form), fill in `values` over the form's own fields and press its
 * submit button: a POST of the serialized form to its action.
 * @returns {Promise<object>} the handler's JSON message
 */
async function legacyForm(s, openPath, {formId, values = {}, check = [], uncheck = [], tick = [], redisplays = false} = {}) {
    const html = (await s.legacyGet(openPath)).content;
    return submitLegacyForm(s, html, {
        formId,
        values,
        check: [...check, ...tick.map((label) => checkboxByLabel(html, label))],
        uncheck,
        redisplays,
    });
}

/**
 * Submit a legacy form already open (its HTML): its own fields, `values`
 * set over them, `check` ([name, value] pairs) added, `uncheck` names
 * dropped. A form that answers with content redisplays itself, which is
 * how these forms report validation errors (AjaxFormHandler): that fails
 * the step unless `redisplays` (a multi-step form whose next step is the
 * content) — then the message is returned for the caller to go on.
 */
async function submitLegacyForm(s, html, {formId, values = {}, check = [], uncheck = [], redisplays = false} = {}) {
    let fields = formFields(html, formId);
    fields = fields.filter(([k]) => !uncheck.includes(k));
    fields = setFields(fields, values);
    for (const [k, v] of check) fields.push([k, v]);
    if (!fields.some(([k]) => k === 'submitFormButton')) fields.push(['submitFormButton', '']);
    const answer = await s.legacy(formAction(html, formId), fields);
    if (!redisplays && typeof answer.content === 'string' && answer.content.trim() !== '') {
        const errors = [...answer.content.matchAll(/<(?:span|div|p|li)[^>]*class="[^"]*(?:error|pkp_form_error)[^"]*"[^>]*>([\s\S]*?)<\/(?:span|div|p|li)>/g)]
            .map((m) =>
                m[1]
                    .replace(/<[^>]+>/g, ' ')
                    .replace(/\s+/g, ' ')
                    .trim(),
            )
            .filter(Boolean);
        throw new Error(
            `[${s.step}] the form ${formAction(html, formId)} was redisplayed${errors.length ? `: ${[...new Set(errors)].join('; ')}` : ' (validation failed?)'}`,
        );
    }
    return answer;
}

// ---------------------------------------------------------------------------
// Contexts and their settings
// ---------------------------------------------------------------------------

/** The admin's "Create" on Hosted Journals/Presses/Servers: the AddContext form. Returns the new context. */
async function createContext(b, s, values) {
    const html = (await s.legacyGet(b.component('grid/admin/context/context-grid/create-context', 'index'))).content;
    return submitVueForm(s, vueForm(html, 'context'), values);
}

/** A back-office page's state, for its forms (e.g. `management/settings/context`). */
async function pageStateOf(b, s, pagePath, context = b.context) {
    const page = await s.get(b.url(`en/${pagePath}`, context));
    return pageState(page.body);
}

/** The languages grid's checkbox for a locale (`setting`: supportedFormLocales, supportedSubmissionLocales…). */
async function saveLanguageSetting(b, s, grid, locale, setting, on = true) {
    return s.legacy(b.component(`grid/settings/languages/${grid}/save-language-setting?rowId=${locale}&setting=${setting}&value=${on ? 1 : 0}`));
}

/** The submission languages grid's "Add language" modal with `locales` ticked. */
async function addSubmissionLanguages(b, s, locales) {
    return legacyForm(s, b.component('grid/settings/languages/submission-language-grid/add-language-modal'), {
        formId: 'addLanguageForm',
        values: Object.fromEntries(locales.map((l) => [`localesToAdd[${l}]`, l])),
    });
}

// ---------------------------------------------------------------------------
// Users: invitations, registration
// ---------------------------------------------------------------------------

/** A page's CSRF token: its csrf-token meta tag, else `pkp.currentUser.csrfToken`. */
function pageCsrf(html) {
    return (html.match(/<meta name="csrf-token" content="([^"]+)"/) || html.match(/"csrfToken":"([^"]+)"/) || [])[1] || null;
}

function today() {
    return new Date().toISOString().slice(0, 10);
}

/**
 * Invite an email address to a role (Users & Roles → Invite to a role), as
 * the inviting manager: the invitation page gives the role's user group and
 * the invitation email's text; then add, populate (role), populate (role
 * and email), invite. Returns the invitation id.
 */
async function inviteToRole(b, s, {email: inviteeEmail, role, masthead = true}) {
    const state = await pageStateOf(b, s, 'invitation/create/userRoleAssignment');
    const userGroups = findDeep(state, (o) => Array.isArray(o.userGroups) && o.userGroups.length && 'userGroupId' in o.userGroups[0]);
    const group = userGroups && userGroups.userGroups.find((g) => g.name && Object.values(g.name).includes(role));
    if (!group) throw new Error(`the invitation page offers no role "${role}"`);
    const page = state.find((x) => x.data && x.data.invitationType).data;
    const composer = findDeep(state, (o) => Array.isArray(o.emailTemplates) && o.emailTemplates.length && o.variables);
    if (!composer) throw new Error('the invitation page has no email composer');
    const email = composeEmail(composer, {locale: page.primaryLocale});
    const added = await s.api('POST', b.api('invitations/add/userRoleAssignment'), {invitationData: {inviteeEmail}});
    const id = added.invitationId ?? added.id;
    if (!id) throw new Error(`the new invitation's id is not in the answer ${JSON.stringify(added)}`);
    const userGroupsToAdd = [
        {
            userGroupId: group.userGroupId,
            dateStart: today(),
            dateEnd: null,
            masthead,
        },
    ];
    await s.api('PUT', b.api(`invitations/${id}/populate`), {
        invitationData: {userGroupsToAdd},
    });
    await s.api('PUT', b.api(`invitations/${id}/populate`), {
        invitationData: {
            userGroupsToAdd,
            emailComposer: {body: email.body, subject: email.subject},
        },
    });
    await s.api('PUT', b.api(`invitations/${id}/invite`), {});
    return id;
}

/**
 * The invitee's side: the accept link from the invitation mail (read from
 * the mail catcher), then the accept page's steps: account, details,
 * accept. `user`: {username, email, givenName, familyName, affiliation, country}
 * with localized values as {locale: text}.
 */
async function acceptInvitation(b, {id, since, user}) {
    const base = b.baseUrl.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const link = await b.mail.waitFor({
        to: user.email,
        since,
        pattern: new RegExp(`${base}/index\\.php/[^"'\\s<>]*invitation/accept\\?id=${id}&key=([A-Za-z0-9]+)`),
    });
    const key = link[1];
    const s = b.anonymous();
    await s.get(link[0].replace(b.baseUrl, ''), {expect: [200, 302]});
    const page = await s.get(b.url(`en/invitation/accept?id=${id}&key=${key}`));
    const token = pageCsrf(page.body);
    if (!token) s.fail(page, 'no CSRF token on the accept page');
    s.csrfToken = token;
    await s.getJson(b.api(`invitations/${id}/key/${key}`));
    await s.api('PUT', b.api(`invitations/${id}/key/${key}/refine`), {
        invitationData: {
            username: user.username,
            password: passwordOf(user.username),
            privacyStatement: true,
        },
    });
    await s.api('PUT', b.api(`invitations/${id}/key/${key}/refine`), {
        invitationData: {
            affiliation: user.affiliation,
            givenName: user.givenName,
            familyName: user.familyName,
            userCountry: user.country,
        },
    });
    await s.api('PUT', b.api(`invitations/${id}/key/${key}/finalize`), {});
}

/** A user created the way the data suite does: invited to their role by `inviter`, accepted by them. */
async function createUserByInvitation(b, inviter, user) {
    const since = Date.now() - 1000;
    const id = await b.step(`invite ${user.username} as ${user.role}`, inviter, (s) => inviteToRole(b, s, {email: user.email, role: user.role}));
    await b.step(`${user.username} accepts the invitation`, null, () => acceptInvitation(b, {id, since, user}));
}

/**
 * The registration form (Register on the public site) for an author:
 * `user` {username, givenName, familyName, affiliation, country (code)}.
 * Registration signs the new user in; their browser is kept for what they
 * do next, with the CSRF token from their profile page (where the data
 * suite reads it too).
 */
async function register(b, user) {
    return b.step(`register ${user.username}`, null, async () => {
        const s = b.newSession(user.username);
        const page = await s.get(b.url('en/user/register'));
        const fields = setFields(formFields(page.body, 'register'), {
            givenName: user.givenName,
            familyName: user.familyName,
            affiliation: user.affiliation,
            country: user.country,
            email: user.email || `${user.username}@mailinator.com`,
            username: user.username,
            password: passwordOf(user.username),
            password2: passwordOf(user.username),
            privacyConsent: '1',
        });
        await s.form(b.url('en/user/register'), fields);
        // A refused registration redisplays the form; only a signed-in account reaches the profile.
        const profile = await s.get(b.url('en/user/profile'));
        s.csrfToken = pageCsrf(profile.body);
        if (!s.csrfToken) s.fail(profile, `${user.username} is not signed in after registering`);
        b.sessions.set(user.username, s);
        return s;
    });
}

// ---------------------------------------------------------------------------
// Submissions: create, files, contributors, submit
// ---------------------------------------------------------------------------

/** The context's genres (file types), by name → id, as the upload form offers them. */
async function genreIds(b, s) {
    if (!b.data.genres) {
        const list = await s.getJson(b.api('genres'));
        b.data.genres = new Map((list.items || list).map((g) => [g.name[Object.keys(g.name)[0]] || Object.values(g.name).find(Boolean), g.id]));
        for (const g of list.items || list) for (const n of Object.values(g.name)) if (n) b.data.genres.set(n, g.id);
    }
    return b.data.genres;
}

/** The context's contributor roles (Author, Translator…), by name → id. */
async function contributorRoleIds(b, s) {
    if (!b.data.contributorRoles) {
        const list = await s.getJson(b.api('contributorRoles'));
        b.data.contributorRoles = new Map();
        for (const r of list.items || list) {
            for (const n of Object.values(r.name || {})) if (n) b.data.contributorRoles.set(n, r.id);
            if (r.contributorRoleIdentifier) b.data.contributorRoles.set(r.contributorRoleIdentifier, r.id);
        }
    }
    return b.data.contributorRoles;
}

/**
 * Upload a file to a submission (the file uploader of the submission
 * wizard and of the workflow's file lists): the multipart POST, then the
 * genre the person picks (a PUT of the new file), unless `genre` is null.
 * Returns the submission file.
 */
async function uploadSubmissionFile(b, s, submissionId, {fixture, name, genre, fileStage = 2, stageId = 1, extra = {}, type}) {
    const answer = await s.multipart(b.api(`submissions/${submissionId}/files`), {fileStage, 'name[en]': name, ...extra}, [
        {
            field: 'file',
            name,
            path: b.file(fixture),
            type: type || mimeType(name),
        },
    ]);
    const file = answer.json;
    if (!file || !file.id) s.fail(answer, 'the upload answered no submission file');
    if (genre) {
        const genres = await genreIds(b, s);
        if (!genres.has(genre)) throw new Error(`no genre "${genre}"`);
        await s.api('PUT', b.api(`submissions/${submissionId}/files/${file.id}?stageId=${stageId}`), {genreId: genres.get(genre)}, {as: 'form'});
    }
    return file;
}

function mimeType(file) {
    const ext = path.extname(file).toLowerCase();
    return (
        {
            '.pdf': 'application/pdf',
            '.odt': 'application/vnd.oasis.opendocument.text',
            '.ods': 'application/vnd.oasis.opendocument.spreadsheet',
            '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            '.png': 'image/png',
            '.jpg': 'image/jpeg',
            '.xml': 'text/xml',
            '.html': 'text/html',
            '.epub': 'application/epub+zip',
            '.zip': 'application/zip',
            '.txt': 'text/plain',
        }[ext] || 'application/octet-stream'
    );
}

/**
 * The data suite's API path for a submission (createSubmissionWithApi):
 * POST the submission with its section, PUT the publication's title,
 * abstract (and keywords), upload the files in the wizard, add the
 * co-authors. Not yet submitted. The section's id comes from the start
 * page's section list, the contributor roles' from the wizard's
 * contributor form. `contributors`: [{givenName, familyName, affiliation
 * (optional), email, country, role (default Author)}]. `group`, when
 * given, is the [field, id] the submission is posted with instead of a
 * section looked up on the start page (OMP's start page offers no series;
 * null: none). `addFiles(s, id, publicationId)`, when given, is what the
 * app's wizard does with the files instead of uploading `files` (OPS adds
 * galleys).
 * @returns {Promise<{id, publicationId}>}
 */
async function createSubmissionWithApi(b, s, {section, group, title, abstract, keywords, files = [], addFiles = null, contributors = []}) {
    const picked = group !== undefined ? group : startSection(vueForm(await pageStateOf(b, s, 'submission'), 'startSubmission'), section);
    const created = await s.api('POST', b.api('submissions'), picked ? {[picked[0]]: picked[1]} : {}, {override: false});
    const id = created.id;
    const publicationId = created.currentPublicationId;
    const metadata = {title: {en: title}, abstract: {en: abstract}};
    if (keywords && keywords.length) metadata.keywords = {en: keywords};
    await s.api('PUT', b.api(`submissions/${id}/publications/${publicationId}`), metadata, {override: false});
    const wizard = await wizardState(b, s, id); // the wizard, whose uploader sends the files
    if (addFiles) await addFiles(s, id, publicationId);
    else for (const f of files) await uploadSubmissionFile(b, s, id, f);
    if (contributors.length) {
        const contributorForm = vueForm(wizard, 'contributor');
        for (const c of contributors) {
            await s.api(
                'POST',
                b.api(`submissions/${id}/publications/${publicationId}/contributors`),
                {
                    contributorType: 'PERSON',
                    givenName: {en: c.givenName},
                    familyName: {en: c.familyName},
                    ...(c.affiliation ? {affiliations: [{name: {en: c.affiliation}}]} : {}),
                    email: c.email,
                    country: c.country,
                    contributorRoles: [optionValue(contributorForm, 'contributorRoles', c.role || 'Author')],
                },
                {override: false},
            );
        }
    }
    return {id, publicationId};
}

/**
 * Make a New Submission through the screens: the start form (section by
 * name, language, the two confirmations, and the option picked in each
 * field of `options` by the start of its label, e.g. OMP's work type),
 * which posts the submission and then saves its title. A start form
 * without sections (OMP's) takes no `section`. Returns {id, publicationId}.
 */
async function startSubmission(b, s, {section = null, locale = 'en', title, options = {}}) {
    const page = await s.get(b.url('en/submission'));
    const form = vueForm(page.body, 'startSubmission');
    const picked = startSection(form, section);
    const chosen = {};
    for (const [name, label] of Object.entries(options)) {
        const field = form.fields.find((f) => f.name === name);
        const option = field && (field.options || []).find((o) => String(o.label).replace(/<[^>]+>/g, '').startsWith(label));
        if (!option) throw new Error(`the start form has no option "${label}" in ${name}`);
        chosen[name] = option.value;
    }
    const values = vueFormValues(form, {
        locale,
        ...(picked ? {[picked[0]]: picked[1]} : {}),
        submissionRequirements: true,
        privacyConsent: true,
        ...chosen,
    });
    delete values.title; // saved on the new publication next (StartSubmissionPage)
    const created = await s.api('POST', form.action, values, {
        as: 'form',
        overrideAlways: true,
    });
    const publicationId = created.currentPublicationId;
    await s.api('PUT', b.api(`submissions/${created.id}/publications/${publicationId}`), {title: {[locale]: title}}, {as: 'form', overrideAlways: true});
    return {id: created.id, publicationId};
}

/**
 * The start form's section (or series) by its label: [field name, id]. A
 * context with one section offers no choice; the form carries that
 * section as a hidden field. No `section`: null (OMP's start form has none).
 */
function startSection(form, section) {
    if (section === null || section === undefined) return null;
    const field = form.fields.find((f) => f.name === 'sectionId' || f.name === 'seriesId');
    if (field) {
        const option = (field.options || []).find((o) => o.label === section);
        if (!option) throw new Error(`the start form offers no section "${section}"`);
        return [field.name, option.value];
    }
    const hidden = Object.entries(form.hiddenFields || {}).find(([k]) => k === 'sectionId' || k === 'seriesId');
    if (!hidden) throw new Error('the start form has no section');
    return hidden;
}

/** The submission wizard's page state (`en/submission?id=`). */
async function wizardState(b, s, submissionId) {
    const page = await s.get(b.url(`en/submission?id=${submissionId}`));
    return pageState(page.body);
}

/**
 * The contributor dialog's Save (Add Contributor): its form from the page
 * state (`contributor`), the person's entries typed in (`changes`, localized
 * ones as {locale: text}; contributor roles by label), posted to the
 * publication's contributors. Returns the new contributor.
 */
async function addContributor(b, s, form, submissionId, publicationId, changes) {
    const values = {...changes};
    if (values.contributorRoles) values.contributorRoles = values.contributorRoles.map((label) => optionValue(form, 'contributorRoles', label));
    const data = vueFormValues(form, values);
    return s.api('POST', contributorsUrl(b, form, submissionId, publicationId), data, {as: 'form', overrideAlways: true});
}

/** Where a contributor form posts: its action, or (a form whose store posts it, action `emit`) the publication's contributors. */
function contributorsUrl(b, form, submissionId, publicationId) {
    if (form.action && form.action !== 'emit') return form.action.replace('__publicationId__', publicationId);
    return b.api(`submissions/${submissionId}/publications/${publicationId}/contributors`);
}

/**
 * The contributor dialog's Save on an existing contributor: the form
 * filled from the contributor as the dialog reads it, `changes` typed
 * over it (localized ones merged per locale).
 */
async function editContributor(b, s, form, submissionId, publicationId, contributorId, changes) {
    const url = `${contributorsUrl(b, form, submissionId, publicationId)}/${contributorId}`;
    const author = await s.getJson(url);
    const filled = {
        ...form,
        fields: form.fields.map((f) => {
            if (!(f.name in author)) return f;
            let value = author[f.name];
            if (f.name === 'contributorRoles') value = (value || []).map((r) => (r && typeof r === 'object' ? r.id : r));
            return {...f, value: value === null ? '' : value};
        }),
    };
    const data = vueFormValues(filled, changes);
    return s.api('PUT', url, data, {as: 'form'});
}

/** The value of a form field's option by its label. */
function optionValue(form, fieldName, label) {
    const field = form.fields.find((f) => f.name === fieldName);
    const option = field && (field.options || []).find((o) => o.label === label);
    if (!option) throw new Error(`form "${form.id}" has no option "${label}" in ${fieldName}`);
    return option.value;
}

/** Submit: the wizard's final "Submit" (a PUT with no body, as the data suite's API helper sends it). */
async function submitSubmission(b, s, submissionId, {wizard = false} = {}) {
    // The wizard's own button sends it as a POST with the method override; the helper as a real PUT.
    return s.api('PUT', b.api(`submissions/${submissionId}/submit`), undefined, {
        as: 'none',
        override: wizard,
    });
}

// ---------------------------------------------------------------------------
// Rich text: what the editors hand over
// ---------------------------------------------------------------------------

const TINYMCE_BLOCKS = new Set(
    'p,h1,h2,h3,h4,h5,h6,blockquote,div,title,style,pre,script,td,th,ul,ol,li,dl,dt,dd,area,table,thead,tfoot,tbody,tr,section,summary,article,hgroup,aside,figure,figcaption,option,optgroup,datalist'.split(
        ',',
    ),
);

/**
 * What the legacy forms' TinyMCE puts back into its textarea (its
 * serializer with `indent` on): runs of white space collapsed, a line
 * break around block elements. The form then submits the textarea's
 * line breaks as CRLF, as browsers do.
 */
function tinymceLegacy(html) {
    const collapsed = html
        .replace(/\s+/g, ' ')
        .replace(/<(\/?)b\b([^>]*)>/gi, '<$1strong$2>')
        .replace(/<(\/?)i\b([^>]*)>/gi, '<$1em$2>');
    // Text and inline elements outside any block go into a paragraph (forced_root_block).
    let rooted = '';
    let depth = 0;
    let open = false;
    for (const m of collapsed.matchAll(/(<\/?([a-zA-Z0-9]+)[^>]*>)|([^<]+)/g)) {
        const block = m[2] && TINYMCE_BLOCKS.has(m[2].toLowerCase());
        if (block) {
            if (open && depth === 0) {
                rooted = rooted.replace(/ $/, '') + '</p>';
                open = false;
            }
            depth += m[1].startsWith('</') ? -1 : 1;
        } else if (depth === 0 && !open && (m[3] === undefined || m[3].trim())) {
            rooted += '<p>';
            open = true;
            if (m[3] !== undefined) {
                rooted += m[3].replace(/^ /, '');
                continue;
            }
        }
        rooted += m[0];
    }
    if (open) rooted = rooted.replace(/ $/, '') + '</p>';
    let out = '';
    for (const m of rooted.matchAll(/(<\/?([a-zA-Z0-9]+)[^>]*>)|([^<]+)/g)) {
        if (m[3] !== undefined) {
            // TinyMCE writes a bare ampersand in text as an entity.
            out += m[3].replace(/&(?!#\d+;|#x[0-9a-f]+;|[a-z][a-z0-9]*;)/gi, '&amp;');
            continue;
        }
        const closing = m[1].startsWith('</');
        const name = m[2].toLowerCase();
        if (TINYMCE_BLOCKS.has(name)) {
            if (!closing) {
                out = out.replace(/ $/, '');
                if (out && !out.endsWith('\n')) out += '\n';
                out += m[1];
            } else {
                out = out.replace(/ $/, '') + m[1] + '\n';
            }
        } else {
            out += m[1];
        }
    }
    return out
        .replace(/\n /g, '\n')
        .replace(/^\s+|\s+$/g, '')
        .replace(/\n/g, '\r\n');
}

// ---------------------------------------------------------------------------
// The editorial workflow: decisions, participants, reviewers, reviews
// ---------------------------------------------------------------------------

/** Decision ids (PKP\decision\Decision), by the name the code gives them. */
const DECISION = {
    INTERNAL_REVIEW: 1,
    ACCEPT: 2,
    EXTERNAL_REVIEW: 3,
    PENDING_REVISIONS: 4,
    RESUBMIT: 5,
    DECLINE: 6,
    SEND_TO_PRODUCTION: 7,
    INITIAL_DECLINE: 8,
    RECOMMEND_ACCEPT: 9,
    RECOMMEND_PENDING_REVISIONS: 10,
    RECOMMEND_RESUBMIT: 11,
    RECOMMEND_DECLINE: 12,
    RECOMMEND_EXTERNAL_REVIEW: 13,
    NEW_EXTERNAL_ROUND: 14,
    REVERT_DECLINE: 15,
    REVERT_INITIAL_DECLINE: 16,
    SKIP_EXTERNAL_REVIEW: 17,
    SKIP_INTERNAL_REVIEW: 18,
    ACCEPT_INTERNAL: 19,
    PENDING_REVISIONS_INTERNAL: 20,
    RESUBMIT_INTERNAL: 21,
    DECLINE_INTERNAL: 22,
    RECOMMEND_ACCEPT_INTERNAL: 23,
    RECOMMEND_PENDING_REVISIONS_INTERNAL: 24,
    RECOMMEND_RESUBMIT_INTERNAL: 25,
    RECOMMEND_DECLINE_INTERNAL: 26,
    REVERT_INTERNAL_DECLINE: 27,
    NEW_INTERNAL_ROUND: 28,
    BACK_FROM_PRODUCTION: 29,
    BACK_FROM_COPYEDITING: 30,
    CANCEL_REVIEW_ROUND: 31,
    CANCEL_INTERNAL_REVIEW_ROUND: 32,
};

/**
 * A submission by its title, as an editor finds it in the dashboard's
 * search (by a word of `search`, e.g. the author's family name).
 * @returns {Promise<object>} the submission
 */
async function findSubmission(b, s, search, title) {
    const found = await s.getJson(b.api(`submissions?searchPhrase=${encodeURIComponent(search)}&count=30`));
    const sub = (found.items || []).find((x) =>
        (x.publications || []).some((p) => Object.values(p.fullTitle || p.title || {}).some((t) => t && t.includes(title))),
    );
    if (!sub) throw new Error(`no submission "${title}" found by "${search}"`);
    return sub;
}

/** The submission as the workflow reads it (its current stage, review rounds…). */
async function getSubmission(b, s, submissionId) {
    return s.getJson(b.api(`submissions/${submissionId}`));
}

/** The id of the submission's latest review round (in `stageId`, if given). */
async function lastReviewRoundId(b, s, submissionId, stageId) {
    const sub = await getSubmission(b, s, submissionId);
    const rounds = (sub.reviewRounds || []).filter((r) => !stageId || r.stageId === stageId);
    if (!rounds.length) throw new Error(`submission ${submissionId} has no review round${stageId ? ` in stage ${stageId}` : ''}`);
    return rounds.reduce((a, r) => (r.id > a.id ? r : a)).id;
}

/**
 * Record a decision on the decision page, as the editor goes through its
 * steps: each email step sends the composer's template as loaded, each
 * file-promotion step keeps the files the page selects and adds the ones
 * named in `promote`, steps in `skip` are skipped. Then the page's own
 * follow-up: the promoted files copied one by one.
 * @param {string|number} decision a DECISION name or id
 * @param {{reviewRoundId?: number, promote?: string[], skip?: string[]}} [options]
 */
async function recordDecision(b, s, submissionId, decision, {reviewRoundId = null, promote = [], skip = []} = {}) {
    const id = typeof decision === 'number' ? decision : DECISION[decision];
    if (!id) throw new Error(`unknown decision ${decision}`);
    const page = await s.get(b.url(`en/decision/record/${submissionId}?decision=${id}${reviewRoundId ? `&reviewRoundId=${reviewRoundId}` : ''}`));
    const state = pageState(page.body).find((x) => x.data && Array.isArray(x.data.steps));
    if (!state) s.fail(page, 'the decision page has no steps');
    const d = state.data;
    const actions = [];
    const copies = [];
    for (const step of d.steps) {
        if (skip.includes(step.id)) continue;
        if (step.type === 'email') {
            const email = composeEmail(step, {
                locale: step.locale,
                recipientNames: step.recipientOptions.map((r) => r.label[step.locale]),
            });
            actions.push({
                id: step.id,
                attachments: [],
                bcc: [],
                cc: [],
                locale: email.locale,
                recipients: step.canChangeRecipients ? step.recipientOptions.map((r) => r.value) : [],
                subject: email.subject,
                body: email.body,
            });
        } else if (step.type === 'form') {
            const data = {id: step.id};
            for (const f of step.form.fields) data[f.name] = f.value;
            actions.push(data);
        } else if (step.type === 'promoteFiles') {
            const selected = [...(step.selected || [])];
            for (const name of promote) {
                const file = step.lists.flatMap((l) => l.files).find((f) => Object.values(f.name || {}).includes(name));
                if (!file) throw new Error(`the decision's file list has no "${name}"`);
                if (!selected.includes(file.id)) selected.push(file.id);
            }
            for (const fileId of selected) copies.push({fileId, toFileStage: step.to});
        }
    }
    const data = {decision: d.decision, actions};
    if (d.reviewRoundId) data.reviewRoundId = d.reviewRoundId;
    const recorded = await s.api('POST', d.submissionApiUrl + '/decisions', data, {as: 'form', override: false});
    for (const c of copies) {
        await s.api('PUT', `${d.submissionApiUrl}/files/${c.fileId}/copy?stageId=${d.stageId}`, {toFileStage: c.toFileStage}, {as: 'form'});
    }
    return recorded;
}

/** A user's id by full name in a grid's rows (the user-select grid of the participant form). */
function radioInRow(html, text, name) {
    for (const row of html.matchAll(/<tr\b[\s\S]*?<\/tr>/gi)) {
        const plain = decodeEntities(row[0].replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ');
        if (!plain.includes(text)) continue;
        const input = row[0].match(new RegExp(`<input[^>]*name="${name}"[^>]*>`, 'i'));
        if (input) return (input[0].match(/value="([^"]*)"/) || [])[1];
    }
    return null;
}

/** A JS option of an inline handler (`name: [..]` or `name: {...}`) in a fragment. */
function handlerOption(html, name) {
    const m = html.match(new RegExp(`\\b${name}\\s*:\\s*`));
    if (!m) return undefined;
    return scanJson(html, m.index + m[0].length);
}

/**
 * Participants → Assign: the participant form, the user picked in its user
 * grid by role (user group name) and full name. The form's script ticks
 * "can change metadata" for the groups that may; `recommendOnly` and
 * `canChangeMetadata` (when given) set those boxes as the person leaves
 * them. With `assignmentId`, the Edit of an existing assignment.
 */
async function assignParticipant(b, s, submissionId, stageId, {role, name, recommendOnly, canChangeMetadata, assignmentId = null}) {
    const html = (
        await s.legacyGet(
            b.component(
                `grid/users/stage-participant/stage-participant-grid/add-participant?submissionId=${submissionId}&stageId=${stageId}${assignmentId ? `&assignmentId=${assignmentId}` : ''}`,
            ),
        )
    ).content;
    let fields = formFields(html, 'addParticipantForm');
    const values = {};
    if (!assignmentId) {
        const gridUrl = b.component(`grid/users/user-select/user-select-grid/fetch-grid?submissionId=${submissionId}&stageId=${stageId}`);
        const grid = (await s.legacyGet(gridUrl)).content;
        const group = selectOptions(grid, 'filterUserGroupId').find((o) => o.label === role);
        if (!group) throw new Error(`the participant form offers no role "${role}"`);
        const family = name.split(' ').slice(-1)[0];
        const filtered = (await s.legacyGet(`${gridUrl}&filterUserGroupId=${group.value}&name=${encodeURIComponent(family)}&clientSubmit=true`)).content;
        const userId = radioInRow(filtered, name, 'userId');
        if (!userId) throw new Error(`no ${role} "${name}" in the participant grid`);
        Object.assign(values, {userGroupId: group.value, userIdSelected: userId});
        fields = setFields(fields, values);
        fields.push(['userId', userId]);
    } else {
        fields.push(['userId', (fields.find(([k]) => k === 'userIdSelected') || [])[1]]);
    }
    const groupId = Number((fields.find(([k]) => k === 'userGroupId') || [])[1]);
    const metadataGroups = handlerOption(html, 'permitMetadataEditUserGroupIds') || [];
    const recommendGroups = handlerOption(html, 'possibleRecommendOnlyUserGroupIds') || [];
    fields = fields.filter(([k]) => k !== 'recommendOnly' && k !== 'canChangeMetadata');
    const recommend = recommendOnly ?? (assignmentId ? /id="recommendOnly"[^>]*checked/.test(html) : false);
    if (recommend && recommendGroups.includes(groupId)) fields.push(['recommendOnly', 'on']);
    const metadata = canChangeMetadata ?? (assignmentId ? /id="canChangeMetadata"[^>]*checked/.test(html) : metadataGroups.includes(groupId));
    if (metadata) fields.push(['canChangeMetadata', 'on']);
    if (!assignmentId) fields = setFields(fields, {template: '', message: ''});
    fields.push(['submitFormButton', '']);
    return s.legacy(formAction(html, 'addParticipantForm'), fields);
}

/** A reviewer's user id by full name, as the reviewer search finds them. */
async function reviewerId(b, s, submissionId, reviewRoundId, stageId, name) {
    const ctx = (await getSubmission(b, s, submissionId)).contextId;
    const found = await s.getJson(
        b.api(
            `users/reviewers?contextId=${ctx}&submissionId=${submissionId}&reviewRoundId=${reviewRoundId}&reviewStage=${stageId}&searchPhrase=${encodeURIComponent(name)}&count=30&offset=0`,
        ),
    );
    const r = (found.items || []).find((u) => u.fullName === name);
    if (!r) throw new Error(`the reviewer search finds no "${name}"`);
    return r.id;
}

/**
 * Review → Add Reviewer: the reviewer form, the reviewer found by name in
 * its search, the review request message the form loads into its editor
 * (the subsequent-round message for a reviewer of the last round), the
 * review files its file list ticks, the review type by label (default:
 * the form's). `selectionType` 2 (create) and 3 (enroll) take their own
 * form's fields in `values`.
 */
async function assignReviewer(
    b,
    s,
    submissionId,
    {reviewRoundId, stageId = 3, name, reviewMethod = null, selectionType = 1, values = {}, reviewerSuggestionId = null},
) {
    const html = (
        await s.legacyGet(
            b.component(
                `grid/users/reviewer/reviewer-grid/show-reviewer-form?selectionType=${selectionType}&submissionId=${submissionId}&stageId=${stageId}&reviewRoundId=${reviewRoundId}${reviewerSuggestionId ? `&reviewerSuggestionId=${reviewerSuggestionId}` : ''}`,
            ),
        )
    ).content;
    const formId = (html.match(/<form[^>]*id="([^"]*Reviewer[^"]*Form)"/) || [])[1];
    if (!formId) throw new Error('no reviewer form in the answer');
    let fields = formFields(html, formId);
    const set = {...values};
    let rid = null;
    if (selectionType === 1) {
        rid = await reviewerId(b, s, submissionId, reviewRoundId, stageId, name);
        set.reviewerId = rid;
    }
    const messages = handlerOption(html, 'reviewerMessages') || {};
    const lastRound = handlerOption(html, 'lastRoundReviewerIds') || [];
    const templateKey = rid && lastRound.includes(rid) ? 'REVIEW_REQUEST_SUBSEQUENT' : 'REVIEW_REQUEST';
    // The search form switches the message by template; the create and enroll forms carry it in the textarea.
    const message = messages[templateKey] ?? (fields.find(([k]) => k === 'personalMessage') || [])[1];
    if (message === undefined) throw new Error(`the reviewer form has no ${templateKey} message`);
    set.template = templateKey;
    set.personalMessage = tinymceLegacy(message);
    // The review files list loads into the form; its boxes come ticked.
    const filesGrid = html.match(/sourceUrl:\s*"([^"]*limit-review-files-grid[^"]*)"/);
    let selectedFiles = [];
    if (filesGrid) {
        const grid = (await s.legacyGet(JSON.parse(`"${filesGrid[1]}"`))).content;
        // The grid's boxes sit outside its (search) form.
        const boxes = [...grid.matchAll(/<input\b[^>]*name="selectedFiles\[\]"[^>]*>/g)].map((m) => m[0]);
        selectedFiles = boxes.filter((tag) => /\schecked\b/.test(tag)).map((tag) => decodeEntities(tag.match(/\svalue="([^"]*)"/)[1]));
        // A round with no files (OMP's external round after an internal one, no files promoted) lists none.
        if (boxes.length && !selectedFiles.length) throw new Error('the review files list ticks no file');
    }
    if (reviewMethod) set.reviewMethod = checkboxByLabel(html, reviewMethod)[1];
    fields = setFields(fields, set);
    for (const f of selectedFiles) fields.push(['selectedFiles[]', f]);
    if (reviewerSuggestionId && !fields.some(([k]) => k === 'reviewerSuggestionId')) fields.push(['reviewerSuggestionId', reviewerSuggestionId]);
    return s.legacy(formAction(html, formId), [...fields, ['submitFormButton', '']]);
}

// ---------------------------------------------------------------------------
// Reviewer suggestions
// ---------------------------------------------------------------------------

/** Workflow settings → Review → Setup: the reviewer suggestions switch, the form's other values as they are. */
async function setReviewerSuggestions(b, s, on) {
    const form = vueForm(await pageStateOf(b, s, 'management/settings/workflow'), 'reviewSetup');
    return submitVueForm(s, form, {reviewerSuggestionEnabled: on});
}

/** The wizard's reviewer suggestion dialog: its form (`reviewerSuggestions`) with the person's entries. */
async function saveReviewerSuggestion(b, s, form, submissionId, values) {
    return s.api('POST', b.api(`submissions/${submissionId}/reviewers/suggestions`), vueFormValues(form, values), {as: 'form', overrideAlways: true});
}

/** A reviewer suggestion's id by the suggested person's email, among those not yet made reviewers. */
async function reviewerSuggestionId(b, s, submissionId, email) {
    const found = (await s.getJson(b.api(`submissions/${submissionId}/reviewers/suggestions?approved=false`))).items.find((x) => x.email === email);
    if (!found) throw new Error(`no open reviewer suggestion for ${email}`);
    return found.id;
}

/** The enroll form's user autocomplete: the user's id (and the input's text) for a name. */
async function enrollUserId(b, s, submissionId, reviewRoundId, name) {
    const found = await s.api(
        'POST',
        b.component(
            `grid/users/reviewer/reviewer-grid/get-users-not-assigned-as-reviewers?submissionId=${submissionId}&stageId=3&reviewRoundId=${reviewRoundId}`,
        ),
        {term: name},
        {as: 'form'},
    );
    const hit = (found.content || found).find((u) => u.label.startsWith(`${name} (`));
    if (!hit) throw new Error(`the enroll autocomplete finds no "${name}"`);
    return {userId: hit.value, userId_input: hit.label};
}

/**
 * The reviewer's three steps on their review page: the request accepted
 * (with the privacy consent), the guidelines, the review with its comments
 * and the recommendation by label.
 */
async function performReview(b, s, submissionId, {recommendation, comments = '<p>Here are my review comments</p>', commentsPrivate = ''}) {
    const page = await s.get(b.url(`en/reviewer/submission/${submissionId}`));
    const step1 = await reviewerStep(b, s, submissionId, 1, page.body);
    await s.legacy(formAction(step1, null), setFields(formFields(step1), {privacyConsent: '1', submitFormButton: ''}));
    const step2 = await reviewerStep(b, s, submissionId, 2);
    await s.legacy(formAction(step2, null), setFields(formFields(step2), {submitFormButton: ''}));
    const step3 = await reviewerStep(b, s, submissionId, 3);
    const option = recommendation ? selectOptions(step3, 'reviewerRecommendationId').find((o) => o.label === recommendation) : null;
    if (recommendation && !option) throw new Error(`the review form offers no recommendation "${recommendation}"`);
    let fields = setFields(formFields(step3), {
        isSave: '0',
        comments,
        commentsPrivate,
        ...(option ? {reviewerRecommendationId: option.value} : {}),
    });
    fields = fields.filter(([k]) => !/^(saveFormButton|submitFormButton)$/.test(k));
    return s.legacy(formAction(step3, null), fields);
}

/** A reviewer step's form (the step tab's content). */
async function reviewerStep(b, s, submissionId, step) {
    const answer = await s.legacyGet(b.url(`en/reviewer/step/${submissionId}?step=${step}`));
    return answer.content;
}

// ---------------------------------------------------------------------------
// Publications: the workflow's publication forms, versions, publishing
// ---------------------------------------------------------------------------

/** A publication form of the workflow (`_components/<name>`: titleAbstract, metadata…) saved with `changes`. */
async function savePublicationForm(b, s, submissionId, publicationId, name, changes = {}) {
    const form = await s.getJson(b.api(`submissions/${submissionId}/publications/${publicationId}/_components/${name}`));
    return submitVueForm(s, form, changes);
}

/** The publish dialog's Publish (after its checks pass). */
async function publish(b, s, submissionId, publicationId) {
    return s.api('PUT', b.api(`submissions/${submissionId}/publications/${publicationId}/publish`), undefined, {as: 'none'});
}

/** A published version's Unpublish, confirmed. */
async function unpublish(b, s, submissionId, publicationId) {
    return s.api('PUT', b.api(`submissions/${submissionId}/publications/${publicationId}/unpublish`), undefined, {as: 'none'});
}

/** Create New Version, confirmed: a copy of `publicationId` as the next version. Returns the new publication. */
async function createVersion(b, s, submissionId, publicationId, {versionStage = 'VoR', versionIsMinor = true} = {}) {
    return s.api(
        'POST',
        b.api(`submissions/${submissionId}/publications/${publicationId}/version`),
        {versionStage, versionIsMinor: String(versionIsMinor)},
        {as: 'json', override: false},
    );
}

/** A participant's stage assignment id by their full name (and role, when they hold several) in a stage. */
async function stageAssignmentId(b, s, submissionId, stageId, name, {role} = {}) {
    const people = await s.getJson(b.api(`submissions/${submissionId}/participants/${stageId}`));
    const person = people.find((p) => p.fullName === name);
    if (!person) throw new Error(`${name} is no participant of stage ${stageId}`);
    const assignments = (person.stageAssignments || []).filter((a) => !role || Object.values(a.stageAssignmentUserGroup.name || {}).includes(role));
    if (assignments.length !== 1) throw new Error(`${name} has ${assignments.length} assignments in stage ${stageId}${role ? ` as ${role}` : ''}`);
    return assignments[0].stageAssignmentId;
}

/**
 * The legacy file upload wizard (galley files, workflow file grids): open
 * it, upload the file with its genre in the first step, save the metadata
 * step as it comes. Returns the new submission file's id.
 */
async function uploadWizard(
    b,
    s,
    {submissionId, stageId, fileStage, assocType = '', assocId = '', uploaderRoles = '', reviewRoundId = '', fixture, name, genre},
) {
    const query = `submissionId=${submissionId}&stageId=${stageId}&uploaderRoles=${uploaderRoles}&fileStage=${fileStage}&revisionOnly=&reviewRoundId=${reviewRoundId}&revisedFileId=&assocType=${assocType}&assocId=${assocId}&dependentFilesOnly=&queryId=`;
    await s.legacyGet(
        b.component(
            `wizard/file-upload/file-upload-wizard/start-wizard?fileStage=${fileStage}&assocType=${assocType}&assocId=${assocId}&submissionId=${submissionId}&stageId=${stageId}&uploaderRoles=${uploaderRoles}`,
        ),
    );
    const html = (await s.legacyGet(b.component(`wizard/file-upload/file-upload-wizard/display-file-upload-form?${query}`))).content;
    const genreOption = selectOptions(html, 'genreId').find((o) => o.label === genre);
    if (!genreOption) throw new Error(`the upload form offers no genre "${genre}"`);
    const uploadUrl = decodeEntities((html.match(/uploadUrl:\s*['"]([^'"]+)['"]/) || html.match(/url:\s*['"]([^'"]*upload-file[^'"]*)['"]/) || [])[1] || '');
    const url = uploadUrl
        ? JSON.parse(`"${uploadUrl}"`)
        : b.component(
              `wizard/file-upload/file-upload-wizard/upload-file?submissionId=${submissionId}&stageId=${stageId}&fileStage=${fileStage}&reviewRoundId=${reviewRoundId}&assocType=${assocType}&assocId=${assocId}&queryId=`,
          );
    const answer = await s.multipart(url, {name, genreId: genreOption.value}, [
        {
            field: 'uploadedFile',
            name,
            path: b.file(fixture),
            type: mimeType(name),
        },
    ]);
    if (!answer.json || answer.json.status !== true) s.fail(answer, 'the upload was refused');
    const fileId = answer.json.uploadedFile ? answer.json.uploadedFile.id : null;
    if (!fileId) s.fail(answer, 'the upload answered no file id');
    const step = (
        await s.legacyGet(
            b.component(
                `wizard/file-upload/file-upload-wizard/edit-metadata?submissionId=${submissionId}&stageId=${stageId}&reviewRoundId=${reviewRoundId}&fileStage=${fileStage}&assocType=${assocType}&assocId=${assocId}&queryId=&submissionFileId=${fileId}`,
            ),
        )
    ).content;
    // The metadata step is a Vue form (FileMetadataForm) mounted with these props; its Save posts multipart.
    const at = step.indexOf('$.extend({},');
    if (at < 0) throw new Error('the metadata step has no form props');
    const props = scanJson(step, step.indexOf('{', at + '$.extend({},'.length));
    const file = props.submissionFile;
    if (props.genreCategory !== 1 || [15, 18].includes(file.fileStage))
        throw new Error(`the metadata form of a genre category ${props.genreCategory} / file stage ${file.fileStage} file is not modelled`);
    const metadataUrl = b.component(
        `api/file/manage-file-api/save-metadata?submissionId=${file.submissionId}&submissionFileId=${file.id}&fileStage=${file.fileStage}&stageId=${props.stageId}&reviewRoundId=${props.reviewRoundId ?? 'null'}`,
    );
    const fields = {csrfToken: s.csrfToken};
    for (const [locale, text] of Object.entries(file.name || {})) fields[`name[${locale}]`] = text ?? '';
    const saved = await s.multipart(metadataUrl, fields, []);
    if (!saved.json || saved.json.status !== true || saved.json.content) s.fail(saved, 'the file metadata was not saved');
    return fileId;
}

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------

/** The category (by title, any depth) in the categories API's tree. */
function findCategory(items, title) {
    for (const c of items || []) {
        if (c.title && Object.values(c.title).includes(title)) return c;
        const sub = findCategory(c.subCategories, title);
        if (sub) return sub;
    }
    return null;
}

/** Settings → Journal → Categories → Add Category (or a parent's Add): the category form of the settings page. */
async function addCategory(b, s, {title, path, parent = null}) {
    const state = await pageStateOf(b, s, 'management/settings/context');
    const form = vueForm(state, 'editCategory');
    let action = form.action;
    if (parent) {
        const list = await s.getJson(b.api('categories'));
        const found = findCategory(Array.isArray(list) ? list : list.items, parent);
        if (!found) throw new Error(`no category "${parent}" to add "${title}" under`);
        action += `?parentCategoryId=${found.id}`;
    }
    return submitVueForm(s, {...form, action}, {title: {en: title}, path});
}

/**
 * The job queue must be empty when the build ends: the site's Jobs API
 * (Administration → Jobs) as the admin, pending and failed. Returns the
 * endpoints read, for the closing line.
 */
async function checkJobQueue(b) {
    return b.step('the job queue is empty', 'admin', async (s) => {
        const read = [];
        for (const [list, label] of [
            ['all', 'pending'],
            ['failed/all', 'failed'],
        ]) {
            const url = b.api(`jobs/${list}`, 'index');
            const answer = await s.getJson(url);
            if (answer.total !== 0) throw new Error(`${answer.total} ${label} jobs in the queue (${url})`);
            read.push(url.replace(b.env.BASE_URL, ''));
        }
        return read;
    });
}

module.exports = {
    checkJobQueue,
    Builder,
    savePublicationForm,
    publish,
    unpublish,
    createVersion,
    stageAssignmentId,
    uploadWizard,
    vueFormValues,
    startSubmission,
    wizardState,
    addContributor,
    editContributor,
    optionValue,
    tinymceLegacy,
    DECISION,
    getSubmission,
    findSubmission,
    lastReviewRoundId,
    recordDecision,
    assignParticipant,
    reviewerId,
    assignReviewer,
    setReviewerSuggestions,
    saveReviewerSuggestion,
    reviewerSuggestionId,
    enrollUserId,
    performReview,
    handlerOption,
    scanJson,
    register,
    genreIds,
    contributorRoleIds,
    uploadSubmissionFile,
    mimeType,
    createSubmissionWithApi,
    submitSubmission,
    findCategory,
    addCategory,
    formAction,
    legacyForm,
    submitLegacyForm,
    createContext,
    pageStateOf,
    saveLanguageSetting,
    addSubmissionLanguages,
    inviteToRole,
    acceptInvitation,
    createUserByInvitation,
    today,
    pageCsrf,
    renderPrepared,
    composeEmail,
    passwordOf,
    install,
    signIn,
    pageState,
    findDeep,
    vueForm,
    vueFormValues,
    submitVueForm,
    formFields,
    checkboxByLabel,
    selectOptions,
    setFields,
    inputValue,
    decodeEntities,
};
