// U43 claim check, chunk I1201 (2026-12-01): the registry error window over the "Add Funder" panel, and what a
// person's other moves do while it is open (spec docs/specs/U43-funding.md, Fields "Funder" row, line 62, and
// register entry A3). Records; asserts nothing: the reader judges.
//
// Run (campaign fleet U43, one app per process, under the slot's shared lock on that app's checkout; PROBE_RUN r1
// then r2; every part seeds its own scratch context, tag prefix u43cc1201, so a later build re-runs it as is;
// publicknowledge and the roster are never touched; the one site-wide write is `POST site` `rors`, which adds NSERC
// and this run's two made-up registry records to the install's copy, idempotent):
//   bin/app-lock.sh shared ojs -- env PROBE_FEATURE=U43 PROBE_AGENT=cc1201 PROBE_NOTES_FEATURE=U43 PROBE_RUN=r1 \
//       node bin/probe.js ojs shared/playwright/checks/U43/I1201/i1201.js
//   PART=window,panel,wizard,landing narrows (default: all four, in that order; landing reads what window saved,
//   so it runs in the same process as window).
// No other script or file is read. Outputs: .reports/U43/cc1201/<part>-<nn>-<step>-<run>-<app>.{json,png} (screen
// snapshots), facts-<part>-<run>-<app>.json (one key per step), run-<run>-<app>-*.json (the kit's run record).
//
// The server cannot reach api.ror.org on the campaign fleet ([proxy] is dead, seed-facts "Install defaults"); the
// browser's registry search is answered by a page.route stub on api.ror.org (records, a network failure, a 503 or a
// 429). A registry record the install's copy lacks is made up per run (its own id), so its pick always answers
// `POST rors` 404 and raises the "unexpected error" window (A3).
//
//   window   a manager on a published item's workflow Funding page, "Add Funder": four ways the window opens (the
//            pick of a record the copy lacks; the search failing as a network failure, a 503, a 429), and for each,
//            one move while it is open: its "OK", Escape, Tab (six presses, focus read after each), a mouse press
//            where the panel's "Save" sits, on the window's own icon (not its "OK"), on the panel's empty background
//            below its form, and on the page left of the panel. Read: is the window, the panel, the workflow still open, did a funders request go out, what the
//            press would have hit (elementFromPoint), the panel after "OK". On the pick, after the covered "Save"
//            press, the real "Save" (A3's nameless funder), the row, its "Edit Funder" panel, the stored row.
//   panel    the rest of the Fields row on the same page: the empty save, the search at three and four characters,
//            the suggestions, the typed-text pick (one name box per submission language, English and French), its
//            "Delete", a French-only save (A12), the held registry pick (NSERC) with its "Delete" and its save.
//   wizard   the submitter's Details step on a draft: the window raised by the unheld pick, Escape, then a press at
//            "Save" and the real "Save"; the nameless row, the held pick's row, both read again after a reload, and
//            the Review step's Details.
//   landing  signed out, the published item's page; then the made-up record put into the copy, the workflow row
//            and the page read again.
const path = require('path');
const fs = require('fs');
const {forEachApp, launch, signIn, signOut, screen, shot, record, idle, tag, sql, serverLog} = require('../../../probe');

const ROOT = path.resolve(__dirname, '../../../../..');
const RUN = process.env.PROBE_RUN || 'r0';
const ALL = ['window', 'panel', 'wizard', 'landing'];
const PARTS = (process.env.PART || ALL.join(',')).split(',');
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 800) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const NSERC_NAME = 'Natural Sciences and Engineering Research Council of Canada';
const NSERC_ROR = 'https://ror.org/01h531d29';

/** A registry record the install's copy lacks (its own id per run), in ROR API v2 shape. */
const madeUp = (label) => {
    const n = String(Math.floor(Math.random() * 90) + 10);
    const c = 'abcdefghjkmnpqrstvwxyz'[Math.floor(Math.random() * 22)];
    const id = `https://ror.org/05cc1${c}${'0123456789'[Math.floor(Math.random() * 10)]}${n}`;
    return {
        admin: {created: {date: '2018-11-14', schema_version: '1.0'}, last_modified: {date: '2026-03-31', schema_version: '2.1'}},
        domains: [],
        established: 1990,
        external_ids: [],
        id,
        links: [],
        locations: [{geonames_details: {continent_code: 'NA', continent_name: 'North America', country_code: 'US', country_name: 'United States', lat: 39.0, lng: -77.1, name: 'Bethesda'}, geonames_id: 4348599}],
        names: [{lang: 'en', types: ['label', 'ror_display'], value: `${label} ${n}${c}`}],
        relationships: [],
        status: 'active',
        types: ['funder'],
    };
};

forEachApp(async (app) => {
    const A = app.name;
    const NSERC = JSON.parse(fs.readFileSync(path.join(ROOT, 'apps', A, 'playwright', 'fixtures', 'ror-nserc-v2.json'), 'utf8'));
    const log = (...a) => console.log(`[i1201 ${RUN} ${A}]`, ...a);
    const facts = {};
    let part = '';
    const fact = (k, v) => {
        facts[part] = facts[part] || {};
        facts[part][k] = v;
        log(`${part}.${k}: ${flat(JSON.stringify(v), 1500)}`);
        record(`facts-${part}`, facts[part]);
    };
    const cu = (ctx, p = '', loc = 'en') => `/index.php/${ctx}/${loc}${p}`;
    const published = A === 'ops' ? {published: true} : {decisions: ['skipExternalReview', 'sendToProduction'], published: true};
    const LANDING = {ojs: 'article/view', omp: 'catalog/book', ops: 'preprint/view'}[A];
    const cached = (ror) => Number(sql(app, `select count(*) from rors where ror = '${ror}'`).trim());
    let FAKE = madeUp('Probe Window Fund');
    let FAKE2 = madeUp('Probe Wizard Fund');
    for (let i = 0; i < 5 && (cached(FAKE.id) || cached(FAKE2.id)); i++) {
        FAKE = madeUp('Probe Window Fund');
        FAKE2 = madeUp('Probe Wizard Fund');
    }

    // ------------------------------------------------------------------ seeding (one bilingual context, shared by the parts)
    const t = tag('u43cc1201');
    const C = {t, path: t, mg: `${t}mg`, au: `${t}au`};
    await app.api.createContext({
        tag: t,
        users: [
            {username: C.mg, roles: ['manager'], givenName: 'Mona', familyName: 'Manager', email: `${C.mg}@mail.test`},
            {username: C.au, roles: ['author'], givenName: 'Ada', familyName: 'Author', email: `${C.au}@mail.test`},
        ],
        context: {name: `U43 I1201 ${t}`, contactName: 'Paula Principal', contactEmail: `principal${t}@mail.test`, supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']},
    });
    const mkSub = async (key, extra = {}) => {
        const s = await app.api.createSubmission({tag: `${t}${key}`, context: C.path, submitter: C.au, title: `I1201 ${key} ${t}`, ...extra});
        return {id: s.submissionId, pub: s.publicationId, title: `I1201 ${key} ${t}`};
    };
    const P = await mkSub('p', published);
    const D = await mkSub('d', {submitted: false});
    await app.api.setSite({rors: [NSERC]});
    const stored = (sub) =>
        sql(app, `select f.funder_id, coalesce(f.ror, ''), f.seq, coalesce((select string_agg(s.locale || ':' || s.setting_name || '=' || left(coalesce(s.setting_value, ''), 120), ' ; ' order by s.setting_name, s.locale) from funder_settings s where s.funder_id = f.funder_id), '') from funders f where f.submission_id = ${sub.id} order by f.seq, f.funder_id`)
            .split('\n')
            .filter(Boolean);

    // ------------------------------------------------------------------ browser and traffic
    const {page, close} = await launch(app);
    const slog = serverLog(app);
    const from = slog.mark();
    const dialogs = [];
    page.on('dialog', async (d) => {
        dialogs.push({at: Date.now(), type: d.type(), message: flat(d.message(), 300)});
        await (d.type() === 'beforeunload' ? d.accept() : d.dismiss()).catch(() => {});
    });
    const ror = {mode: 'records', records: [NSERC], hits: []};
    await page.route('https://api.ror.org/**', (route) => {
        const url = new URL(route.request().url());
        const q = (url.searchParams.get('query') || url.searchParams.get('affiliation') || '').toLowerCase();
        ror.hits.push({at: Date.now(), q, mode: ror.mode});
        if (ror.mode === 'abort') return route.abort('failed');
        if (typeof ror.mode === 'number') return route.fulfill({status: ror.mode, contentType: 'application/json', headers: {'Access-Control-Allow-Origin': '*'}, body: '{}'});
        const items = q ? ror.records.filter((r) => r.names.some((n) => n.value.toLowerCase().includes(q))) : [];
        return route.fulfill({status: 200, contentType: 'application/json', headers: {'Access-Control-Allow-Origin': '*'}, body: JSON.stringify({number_of_results: items.length, items})});
    });
    // Every write the browser sends (the request, so a request with no answer counts), and every answer.
    const sent = [];
    page.on('request', (r) => {
        const u = r.url();
        if (!/\/api\/v1\//.test(u) || /_test\//.test(u) || r.method() === 'GET') return;
        sent.push({at: Date.now(), op: r.headers()['x-http-method-override'] || r.method(), url: u.split('?')[0].replace(/^.*\/api\/v1\//, ''), body: /funders/.test(u) ? flat(r.postData() || '', 500) : undefined});
    });
    const writes = [];
    page.on('response', async (r) => {
        const u = r.url();
        const m = r.request().method();
        if (!/\/api\/v1\//.test(u) || /_test\//.test(u) || m === 'GET') return;
        const e = {at: Date.now(), op: r.request().headers()['x-http-method-override'] || m, url: u.split('?')[0].replace(/^.*\/api\/v1\//, ''), status: r.status()};
        if (r.status() >= 400 || /funders/.test(u)) e.answer = flat(await r.text().catch(() => ''), 500);
        writes.push(e);
    });
    const since = (list, t0) => list.filter((x) => x.at >= t0).map(({at, ...x}) => x);

    let stepNo = 0;
    const snap = async (name) => {
        const n = `${part}-${String(++stepNo).padStart(2, '0')}-${name}`;
        let s;
        try {
            s = await screen(page);
        } catch (e) {
            s = {url: page.url(), error: flat(e.message, 300)};
        }
        record(n, s);
        await shot(page, n).catch(() => {});
        return s;
    };
    const step = async (key, fn) => {
        const t0 = Date.now();
        try {
            await fn();
        } catch (e) {
            fact(`${key} ERROR`, flat(e.stack || e.message, 900));
            await snap(`${key}-error`);
            for (let i = 0; i < 3 && (await errorWindow().count().catch(() => 0)); i++) {
                await errorWindow().last().getByRole('button', {name: 'OK', exact: true}).click({timeout: 3000}).catch(() => {});
                await sleep(500);
            }
            const d = panelDialog();
            if (await d.count().catch(() => 0)) await d.getByRole('button', {name: 'Close', exact: true}).first().click({timeout: 3000}).catch(() => {});
        }
        const dl = since(dialogs, t0);
        if (dl.length) fact(`${key} browser dialogs`, dl);
    };

    // ------------------------------------------------------------------ readers and moves
    const fmTable = () => page.locator('table[aria-labelledby], table[aria-label]').filter({has: page.locator('thead')}).filter({hasText: /Funder|No funders/});
    const readFM = async () =>
        page.evaluate(() => {
            const vis = (n) => !!(n && (n.offsetWidth || n.offsetHeight || n.getClientRects().length));
            const nm = (b) => (b.getAttribute('aria-label') || b.innerText || '').replace(/\s+/g, ' ').trim();
            const t = [...document.querySelectorAll('table')].find((x) => {
                const lab = x.getAttribute('aria-labelledby');
                const name = (lab && document.getElementById(lab) ? document.getElementById(lab).innerText : x.getAttribute('aria-label') || '').trim();
                return vis(x) && /fund/i.test(name);
            });
            if (!t) return {table: null};
            return {
                rows: [...t.querySelectorAll('tbody tr')].filter(vis).map((r) => ({
                    text: r.innerText.replace(/\s+/g, ' ').trim(),
                    marks: r.querySelector('td') ? r.querySelector('td').querySelectorAll('svg, img').length : null,
                    links: [...r.querySelectorAll('a')].map((a) => ({href: a.getAttribute('href'), text: a.innerText.trim()})),
                    buttons: [...r.querySelectorAll('button')].map(nm),
                })),
            };
        }).catch((e) => ({error: flat(e.message, 200)}));
    const panelDialog = () => page.getByRole('dialog').filter({has: page.locator('.pkpFormField--funder')}).last();
    const errorWindow = () => page.getByRole('dialog').filter({hasText: /An unexpected error has occurred|ROR API Error/}).filter({hasNot: page.locator('.pkpFormField--funder')});
    const readPanel = async (d = panelDialog()) =>
        d.evaluate((el) => {
            const vis = (n) => !!(n && (n.offsetWidth || n.offsetHeight || n.getClientRects().length));
            const nm = (b) => (b.getAttribute('aria-label') || b.innerText || '').replace(/\s+/g, ' ').trim();
            const lab = el.getAttribute('aria-labelledby');
            const f = el.querySelector('.pkpFormField--funder');
            const labelOf = (i) => {
                const ls = i.labels ? [...i.labels].map((l) => l.innerText.replace(/\s+/g, ' ').trim()) : [];
                const lb = i.getAttribute('aria-labelledby');
                return {labels: ls, labelledby: lb ? lb.split(' ').map((id) => (document.getElementById(id) ? document.getElementById(id).innerText.replace(/\s+/g, ' ').trim() : `#${id}?`)) : undefined, aria: i.getAttribute('aria-label') || undefined};
            };
            return {
                title: lab && document.getElementById(lab) ? document.getElementById(lab).innerText.trim() : [...el.querySelectorAll('h1, h2')].map((h) => h.innerText.trim()).slice(0, 2),
                buttons: [...el.querySelectorAll('button')].filter(vis).map((b) => ({name: nm(b), disabled: b.disabled || undefined})),
                funder: f
                    ? {
                          text: f.innerText.replace(/\s+/g, ' ').trim().slice(0, 900),
                          description: [...f.querySelectorAll('.pkpFormField__description')].map((x) => x.innerText.replace(/\s+/g, ' ').trim()),
                          search: [...f.querySelectorAll('input.pkpAutosuggest__input')].filter(vis).map((i) => ({value: i.value, ...labelOf(i), placeholder: i.placeholder || undefined})),
                          nameBoxes: [...f.querySelectorAll('input[name="name"]')].map((i) => ({value: i.value, ...labelOf(i), required: i.required || i.getAttribute('aria-required') || undefined, readonly: i.readOnly || undefined, disabled: i.disabled || undefined, visible: vis(i)})),
                          links: [...f.querySelectorAll('a')].map((a) => ({href: a.getAttribute('href'), target: a.target, text: a.innerText.trim(), aria: a.getAttribute('aria-label'), sr: [...a.querySelectorAll('.sr-only, .-screenReader')].map((s) => s.textContent.trim()), marks: a.querySelectorAll('svg, img').length})),
                          buttons: [...f.querySelectorAll('button')].filter(vis).map(nm),
                          errors: [...f.querySelectorAll('.pkpFieldError')].filter(vis).map((x) => x.innerText.replace(/\s+/g, ' ').trim()),
                          suggestions: [...f.querySelectorAll('li.autosuggest__results-item')].filter(vis).map((li) => ({
                              text: li.innerText.replace(/\s+/g, ' ').trim(),
                              highlighted: /highlighted/.test(li.className) || undefined,
                              selected: li.getAttribute('aria-selected'),
                              marks: li.querySelectorAll('svg, img').length,
                              links: [...li.querySelectorAll('a')].map((a) => ({href: a.getAttribute('href'), target: a.target, aria: a.getAttribute('aria-label'), sr: [...a.querySelectorAll('.sr-only, .-screenReader')].map((s) => s.textContent.trim())})),
                          })),
                      }
                    : null,
                foot: [...el.querySelectorAll('*')].filter((x) => vis(x) && x.children.length === 0 && /correct|error/i.test(x.innerText || '')).map((x) => x.innerText.replace(/\s+/g, ' ').trim()).slice(0, 4),
                requiredMarks: [...el.querySelectorAll('.pkpFormFieldLabel__required')].filter(vis).map((x) => (x.closest('label') || x).innerText.replace(/\s+/g, ' ').trim()).slice(0, 4),
            };
        }).catch((e) => ({error: flat(e.message, 200)}));
    const openFunding = async (sub) => {
        await page.goto(cu(C.path, `/dashboard/editorial?workflowSubmissionId=${sub.id}&workflowMenuKey=publication_${sub.pub}_funding`));
        await idle(page);
        await fmTable().first().waitFor({timeout: 15_000}).catch(() => {});
        await idle(page);
    };
    const addButton = () => page.getByRole('button', {name: 'Add Funder', exact: true});
    const openAdd = async () => {
        await addButton().click();
        await panelDialog().locator('.pkpFormField--funder').waitFor({timeout: T});
        await idle(page);
        await sleep(300);
        return panelDialog();
    };
    const searchBox = (d) => d.locator('.pkpFormField--funder input.pkpAutosuggest__input');
    const typeSearch = async (d, text) => {
        const s = searchBox(d);
        await s.click();
        await s.fill('');
        await s.pressSequentially(text, {delay: 25});
        await sleep(900);
        await idle(page);
    };
    const suggestions = (d) => d.locator('.pkpFormField--funder li.autosuggest__results-item');
    const pickTyped = async (d, text) => {
        await typeSearch(d, text);
        await suggestions(d).filter({hasText: text}).first().click();
        await sleep(500);
        await idle(page);
    };
    const pickRegistry = async (d, text, id) => {
        await typeSearch(d, text);
        const sug = suggestions(d).filter({has: page.locator(`a[href="${id}"]`)}).first();
        await sug.waitFor({timeout: 15_000});
        const posted = page.waitForResponse((r) => /\/api\/v1\/rors\/?(\?|$)/.test(r.url()) && r.request().method() === 'POST', {timeout: 15_000}).then((r) => r.status()).catch(() => null);
        await sug.click();
        const status = await posted;
        await sleep(1200);
        return {rorsStatus: status};
    };
    const closePanel = async () => {
        const d = panelDialog();
        if (await d.count()) await d.getByRole('button', {name: 'Close', exact: true}).first().click().catch(() => {});
        await sleep(900);
    };
    const savePanel = async (d) => {
        const t0 = Date.now();
        await d.getByRole('button', {name: 'Save', exact: true}).last().click();
        await sleep(1500);
        await idle(page);
        return {panel: (await panelDialog().count()) > 0 ? 'open' : 'closed', sent: since(sent, t0).filter((w) => /funders/.test(w.url)), answers: since(writes, t0).filter((w) => /funders/.test(w.url))};
    };
    const deleteChosen = async (d) => {
        await d.locator('.pkpFormField--funder').getByRole('button', {name: 'Delete', exact: true}).click();
        await sleep(600);
    };
    const readLanding = async () =>
        page.evaluate(() => {
            const b = document.querySelector('#funding-data');
            if (!b) return {block: null, headings: [...document.querySelectorAll('h1, h2')].map((h) => h.innerText.trim()).slice(0, 6)};
            return {
                text: b.innerText.replace(/\s+/g, ' ').trim().slice(0, 1500),
                funders: [...b.querySelectorAll('span.funder')].map((s) => ({text: s.innerText.replace(/\s+/g, ' ').trim(), html: s.innerHTML.replace(/\s+/g, ' ').slice(0, 300)})),
                links: [...b.querySelectorAll('a')].map((a) => ({href: a.getAttribute('href'), text: a.innerText.trim(), imgs: a.querySelectorAll('img, svg').length})),
            };
        });
    /** What sits on top at a point of the page: tag, class, text, and the dialog it belongs to (by its heading). */
    const at = (x, y) =>
        page.evaluate(([x, y]) => {
            const e = document.elementFromPoint(x, y);
            if (!e) return null;
            const dlg = e.closest('[role="dialog"], [role="alertdialog"]');
            const head = dlg ? (dlg.getAttribute('aria-labelledby') && document.getElementById(dlg.getAttribute('aria-labelledby')) ? document.getElementById(dlg.getAttribute('aria-labelledby')).innerText : (dlg.querySelector('h1, h2') || {}).innerText || '') : null;
            return {tag: e.tagName.toLowerCase(), cls: String(e.className && e.className.baseVal !== undefined ? e.className.baseVal : e.className).slice(0, 120), text: (e.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 60), dialog: head == null ? null : head.replace(/\s+/g, ' ').trim().slice(0, 60)};
        }, [x, y]);
    const focusInfo = () =>
        page.evaluate(() => {
            const a = document.activeElement;
            if (!a) return null;
            const dlg = a.closest('[role="dialog"], [role="alertdialog"]');
            const head = dlg ? (dlg.getAttribute('aria-labelledby') && document.getElementById(dlg.getAttribute('aria-labelledby')) ? document.getElementById(dlg.getAttribute('aria-labelledby')).innerText : (dlg.querySelector('h1, h2') || {}).innerText || '') : null;
            return {tag: a.tagName.toLowerCase(), name: (a.getAttribute('aria-label') || a.innerText || a.value || a.getAttribute('name') || '').replace(/\s+/g, ' ').trim().slice(0, 60), dialog: head == null ? null : head.replace(/\s+/g, ' ').trim().slice(0, 60)};
        });
    const state = async () => ({
        windows: (await errorWindow().allInnerTexts().catch(() => [])).map((x) => flat(x, 200)),
        windowVisible: await errorWindow().last().isVisible().catch(() => false),
        panelOpen: (await panelDialog().count()) > 0 && (await panelDialog().isVisible().catch(() => false)),
        fundersTableVisible: await fmTable().first().isVisible().catch(() => false),
        focus: await focusInfo().catch(() => null),
    });
    /** A press at a point, as a person's mouse does: what sat there, then the state 1.5 s later. */
    const pressAt = async (x, y) => {
        const top = await at(x, y);
        await page.mouse.click(x, y);
        await sleep(1500);
        return {point: [Math.round(x), Math.round(y)], topmostBefore: top};
    };
    const centre = (b) => [b.x + b.width / 2, b.y + b.height / 2];
    const MOVES = {
        ok: async () => {
            await errorWindow().last().getByRole('button', {name: 'OK', exact: true}).click();
            await sleep(1500);
            return {pressed: 'the window\'s "OK" button'};
        },
        escape: async () => {
            await page.keyboard.press('Escape');
            await sleep(1500);
            return {pressed: 'Escape'};
        },
        tab: async () => {
            const trail = [await focusInfo()];
            for (let i = 0; i < 6; i++) {
                await page.keyboard.press('Tab');
                await sleep(200);
                trail.push(await focusInfo());
            }
            await sleep(800);
            return {pressed: 'Tab x6', focusTrail: trail};
        },
        save: async (d) => {
            const b = await d.getByRole('button', {name: 'Save', exact: true}).last().boundingBox();
            if (!b) return {pressed: false, reason: 'no box for Save'};
            return {target: 'the panel\'s "Save"', ...(await pressAt(...centre(b)))};
        },
        inside: async () => {
            // On the window itself, off its "OK" (its icon).
            const b = await errorWindow().last().locator('svg').first().boundingBox().catch(() => null);
            if (!b) return {pressed: false, reason: 'no icon in the window'};
            return {target: 'the window\'s own icon (not "OK")', ...(await pressAt(...centre(b)))};
        },
        background: async (d) => {
            // The panel's own empty background: below its "Save", left of it (no control there).
            const b = await d.getByRole('button', {name: 'Save', exact: true}).last().boundingBox();
            if (!b) return {pressed: false, reason: 'no box for Save'};
            return {target: 'the panel\'s empty background below its form', ...(await pressAt(b.x - 400, Math.min(b.y + b.height + 100, page.viewportSize().height - 20)))};
        },
        outside: async () => {
            // The page left of the panel (left of the panel's Funder field by more than the panel's margin).
            const f = await page.locator('.pkpFormField--funder').last().boundingBox();
            const x = f ? Math.max(20, (f.x - 70) / 2) : 40;
            return {target: 'the page left of the panel', ...(await pressAt(x, 450))};
        },
    };

    /** Raise the window in an open panel: the unheld pick, or the search failing in one of three ways. */
    const raise = async (d, variant, rec = FAKE) => {
        const t0 = Date.now();
        let out;
        if (variant === 'pick') {
            ror.mode = 'records';
            ror.records = [NSERC, rec];
            out = await pickRegistry(d, rec.names[0].value, rec.id);
        } else {
            ror.mode = variant;
            await typeSearch(d, 'Natural Sciences');
            await sleep(800);
            out = {queries: since(ror.hits, t0).map((h) => `${h.q}:${h.mode}`)};
            ror.mode = 'records';
        }
        const w = errorWindow().last();
        out.windowShown = await w.waitFor({state: 'visible', timeout: 5000}).then(() => true).catch(() => false);
        out.windowCount = await errorWindow().count();
        out.windowText = out.windowShown ? flat(await w.innerText(), 300) : null;
        out.windowButtons = out.windowShown ? await w.getByRole('button').allInnerTexts() : [];
        return out;
    };

    /** One window, one move; then OK if it is still open; then the panel as it stands. */
    const drive = async (variant, move, {after} = {}) => {
        const key = `${variant}-${move}`;
        await step(key, async () => {
            if (!(await fmTable().first().isVisible().catch(() => false)) && (await panelDialog().count()) === 0) await openFunding(P);
            const d = (await panelDialog().count()) ? panelDialog() : await openAdd();
            const raised = await raise(d, variant);
            if (!raised.windowShown) {
                fact(key, {raised, note: 'no window'});
                return;
            }
            const before = await state();
            const t0 = Date.now();
            const did = await MOVES[move](d);
            const s = await snap(key);
            const afterMove = await state();
            const out = {raised, before, move: did, afterMove, funderRequests: since(sent, t0).filter((w) => /funders/.test(w.url)), notices: s.notices, dialogText: flat(s.text && s.text.dialog, 400)};
            // Leave the window by its own "OK" if it is still open, then read the panel.
            if (afterMove.windowVisible) {
                const t1 = Date.now();
                await errorWindow().last().getByRole('button', {name: 'OK', exact: true}).click().catch((e) => (out.okError = flat(e.message, 200)));
                await sleep(900);
                out.afterOk = {...(await state()), funderRequests: since(sent, t1).filter((w) => /funders/.test(w.url))};
            }
            out.panel = (await panelDialog().count()) ? await readPanel() : 'closed';
            out.stored = stored(P);
            if (after) out.after = await after(out);
            fact(key, out);
            if (await panelDialog().count()) await closePanel();
            if (!(await fmTable().first().isVisible().catch(() => false))) await openFunding(P);
        });
    };
    // A nameless registry row shows the ROR mark and no text (no link either): the only row with an img, here.
    const findNameless = () => fmTable().first().locator('tbody tr').filter({has: page.getByRole('img')});
    const readEditOf = async (row) => {
        await row.first().getByRole('button').first().click();
        await sleep(500);
        const items = await page.getByRole('menuitem').allInnerTexts();
        await page.getByRole('menuitem', {name: 'Edit', exact: true}).click();
        await panelDialog().locator('.pkpFormField--funder').waitFor({timeout: T});
        await idle(page);
        await sleep(500);
        const s = await snap('edit-funder-nameless');
        const out = {menu: items, panel: await readPanel(), dialogText: flat(s.text && s.text.dialog, 600)};
        await closePanel();
        return out;
    };

    // ---------------------------------------------------------------- window (the incidental; Fields "Funder"; A3)
    const parts = {};
    parts.window = async () => {
        fact('seed', {C, P, D, FAKE: FAKE.id, FAKE2: FAKE2.id, copyLacks: [cached(FAKE.id), cached(FAKE2.id)], copyHoldsNserc: cached(NSERC_ROR)});
        await signIn(page, C.mg, {contextPath: C.path});
        await step('list', async () => {
            await openFunding(P);
            await snap('list');
            fact('list', await readFM());
            await openAdd();
            await snap('add-open');
            fact('add-open', await readPanel());
            await closePanel();
        });
        for (const variant of ['pick', 'abort', 503, 429]) {
            for (const move of ['ok', 'escape', 'tab', 'save', 'inside', 'background', 'outside']) {
                // On the pick, after a press at "Save" with the window open: the real "Save" (A3's nameless funder).
                const after =
                    variant === 'pick' && move === 'save'
                        ? async (o) => {
                              if (!(await panelDialog().count())) return 'panel closed: no save';
                              const saved = await savePanel(panelDialog());
                              const listNow = await readFM();
                              await openFunding(P);
                              await snap('a3-after-reload');
                              const listReloaded = await readFM();
                              const edit = await readEditOf(findNameless()).catch((e) => ({error: flat(e.message, 200)}));
                              return {saved, listNow, listReloaded, edit, stored: stored(P)};
                          }
                        : undefined;
                await drive(variant, move, {after});
            }
        }
        // The search failures leave the typed text in a name box (A16): "Delete" brings the search back, the next
        // search answers.
        await step('after-failure', async () => {
            const d = await openAdd();
            await raise(d, 'abort');
            await errorWindow().last().getByRole('button', {name: 'OK', exact: true}).click();
            await sleep(800);
            const behind = await readPanel(d);
            await deleteChosen(d);
            const afterDelete = await readPanel(d);
            ror.mode = 'records';
            ror.records = [NSERC];
            await typeSearch(d, 'Natural Sciences');
            await snap('search-again');
            fact('after-failure', {behind, afterDelete, searchAgain: (await readPanel(d)).funder.suggestions});
            await closePanel();
        });
    };

    // ---------------------------------------------------------------- panel (the rest of the Fields "Funder" row)
    parts.panel = async () => {
        await signIn(page, C.mg, {contextPath: C.path});
        ror.mode = 'records';
        ror.records = [NSERC];
        await step('empty-and-search', async () => {
            await openFunding(P);
            const d = await openAdd();
            await d.getByRole('button', {name: 'Save', exact: true}).last().click();
            await sleep(900);
            await snap('empty-save');
            fact('empty-save', await readPanel(d));
            const h0 = ror.hits.length;
            await typeSearch(d, 'Nat');
            fact('three-chars', {queries: ror.hits.length - h0, suggestions: (await readPanel(d)).funder.suggestions});
            const h1 = ror.hits.length;
            await typeSearch(d, 'Natu');
            fact('four-chars', {queries: since(ror.hits, 0).slice(h1).map((h) => h.q), suggestions: (await readPanel(d)).funder.suggestions});
            await typeSearch(d, 'Natural Sciences');
            await snap('suggestions');
            fact('suggestions', (await readPanel(d)).funder.suggestions);
            await closePanel();
        });
        await step('typed', async () => {
            const d = await openAdd();
            await pickTyped(d, 'Typed Window Fund');
            await snap('typed-picked');
            fact('typed-picked', await readPanel(d));
            await deleteChosen(d);
            fact('typed-deleted', await readPanel(d));
            await pickTyped(d, 'French Only Fund');
            await d.locator('input[name="name"]').first().fill('');
            await d.locator('input[name="name"]').nth(1).fill('Fonds seulement FR');
            await sleep(300);
            const saved = await savePanel(d);
            if (saved.panel === 'open') {
                fact('a12-refused', await readPanel(d));
                await closePanel();
            }
            const listNow = await readFM();
            await openFunding(P);
            fact('a12', {saved, listNow, afterReload: await readFM(), stored: stored(P)});
        });
        await step('held', async () => {
            const d = await openAdd();
            const pick = await pickRegistry(d, NSERC_NAME, NSERC_ROR);
            await snap('held-picked');
            fact('held-picked', {pick, windows: await errorWindow().count(), panel: await readPanel(d)});
            await deleteChosen(d);
            fact('held-deleted', await readPanel(d));
            const pick2 = await pickRegistry(d, NSERC_NAME, NSERC_ROR);
            const saved = await savePanel(d);
            const listNow = await readFM();
            await openFunding(P);
            await snap('held-saved');
            fact('held-saved', {pick2, saved, listNow, afterReload: await readFM(), stored: stored(P)});
        });
    };

    // ---------------------------------------------------------------- wizard (the panel in the submitter's Details step)
    const wiz = (() => {
        if (A === 'ojs') {
            const {SubmissionWizardPage} = require(path.join(ROOT, 'apps/ojs/playwright/pages/SubmissionWizardPage.js'));
            let w;
            return {
                open: async (id) => {
                    w = new SubmissionWizardPage(page, C.path);
                    await page.goto(cu(C.path, `/submission?id=${id}`));
                    await idle(page);
                },
                upload: async () => w.uploadFile(),
                to: async (label) => w.continueTo(label),
                steps: ['Details', 'Contributors', 'For the Editors'],
                review: async (id) => w.continueToReview(id),
                current: async () => flat(await w.currentStepLabel().textContent().catch(() => ''), 80),
            };
        }
        const W = require(path.join(ROOT, `apps/${A}/playwright/pages/SubmissionWizardPages.js`));
        return {
            open: async (id) => {
                await page.goto(cu(C.path, `/submission?id=${id}`));
                await idle(page);
            },
            upload: async () => (A === 'omp' ? W.uploadWizardFile(page, `ms-${RUN}.txt`) : W.addGalleyFile(page)),
            to: async (label) => W.continueTo(page, label),
            steps: A === 'omp' ? ['Details', 'Contributors', 'For the Editors'] : ['Details', 'Contributors', 'For Readers'],
            review: async () => {
                if (A === 'ops') await W.setRelationStatus(page).catch(() => {});
                await W.openReview(page);
            },
            current: async () => flat(await W.currentRailStep(page).textContent().catch(() => ''), 80),
        };
    })();
    const toDetails = async (id) => {
        await wiz.open(id);
        for (let i = 0; i < 2 && !/Details/.test(await wiz.current()); i++) await wiz.to('Details').catch(() => {});
        await idle(page);
        await sleep(500);
    };
    parts.wizard = async () => {
        await signIn(page, C.au, {contextPath: C.path});
        await step('details', async () => {
            await wiz.open(D.id);
            await wiz.upload();
            await wiz.to('Details');
            await idle(page);
            await snap('details');
            fact('details', await readFM());
        });
        await step('wizard-escape', async () => {
            const d = await openAdd();
            const raised = await raise(d, 'pick', FAKE2);
            const before = await state();
            const t0 = Date.now();
            const did = await MOVES.escape(d);
            await snap('wizard-escape');
            const afterMove = await state();
            if (afterMove.windowVisible) await errorWindow().last().getByRole('button', {name: 'OK', exact: true}).click().catch(() => {});
            await sleep(600);
            fact('wizard-escape', {raised, before, move: did, afterMove, funderRequests: since(sent, t0).filter((w) => /funders/.test(w.url)), panel: (await panelDialog().count()) ? await readPanel() : 'closed'});
            await closePanel();
        });
        await step('wizard-save-press', async () => {
            if (!(await addButton().isVisible().catch(() => false))) await toDetails(D.id);
            const d = await openAdd();
            const raised = await raise(d, 'pick', FAKE2);
            const before = await state();
            const t0 = Date.now();
            const did = await MOVES.save(d);
            await snap('wizard-save-press');
            const afterMove = await state();
            const out = {raised, before, move: did, afterMove, funderRequests: since(sent, t0).filter((w) => /funders/.test(w.url))};
            if (afterMove.windowVisible) {
                await errorWindow().last().getByRole('button', {name: 'OK', exact: true}).click().catch(() => {});
                await sleep(600);
                out.okNeeded = true;
            }
            out.panel = (await panelDialog().count()) ? await readPanel() : 'closed';
            if (await panelDialog().count()) out.saved = await savePanel(panelDialog());
            out.listNow = await readFM();
            fact('wizard-save-press', out);
        });
        await step('wizard-held', async () => {
            const d = await openAdd();
            const pick = await pickRegistry(d, NSERC_NAME, NSERC_ROR);
            const saved = await savePanel(d);
            const listNow = await readFM();
            await toDetails(D.id);
            await snap('wizard-after-reload');
            fact('wizard-held', {pick, saved, listNow, afterReload: await readFM(), stored: stored(D)});
        });
        await step('wizard-review', async () => {
            for (const s of wiz.steps.slice(1)) await wiz.to(s);
            await wiz.review(D.id);
            await idle(page);
            await sleep(500);
            await snap('review');
            fact(
                'review',
                await page.evaluate(() =>
                    [...document.querySelectorAll('main *')]
                        .filter((e) => e.children.length === 0 && e.textContent.trim() === 'Funders')
                        .map((h) => {
                            const box = h.parentElement;
                            return {text: box.innerText.replace(/\s+/g, ' ').trim().slice(0, 400), items: [...box.querySelectorAll('li, p, div')].map((x) => x.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 8), marks: box.querySelectorAll('svg, img').length, html: box.innerHTML.replace(/\s+/g, ' ').replace(/<!--.*?-->/g, '').slice(0, 900), rorLinks: [...box.querySelectorAll('a[href*="ror.org"]')].map((a) => a.getAttribute('href'))};
                        })
                ),
            );
        });
    };

    // ---------------------------------------------------------------- landing (the published page, then the copy gains the record)
    parts.landing = async () => {
        await signOut(page).catch(() => {});
        await step('landing', async () => {
            await page.goto(cu(C.path, `/${LANDING}/${P.id}`));
            await idle(page);
            await snap('landing');
            fact('landing', await readLanding());
        });
        await step('gain', async () => {
            const res = await app.api.setSite({rors: [FAKE]});
            fact('copy-gains', {res: flat(JSON.stringify(res), 200), cached: cached(FAKE.id)});
            await page.goto(cu(C.path, `/${LANDING}/${P.id}`));
            await idle(page);
            await snap('landing-after-gain');
            fact('landing-after-gain', await readLanding());
            await signIn(page, C.mg, {contextPath: C.path});
            await openFunding(P);
            await snap('workflow-after-gain');
            fact('workflow-after-gain', await readFM());
        });
    };

    // ------------------------------------------------------------------ run
    try {
        for (const p of PARTS) {
            if (!parts[p]) continue;
            part = p;
            stepNo = 0;
            log(`part ${p}`);
            try {
                await parts[p]();
            } catch (e) {
                fact('PART ERROR', flat(e.stack || e.message, 900));
                await snap('part-error');
            }
        }
        part = 'end';
        fact('server log', slog.since(from, {only: `/${C.path}/`}).slice(0, 30));
        fact('ror hits', ror.hits.length);
    } finally {
        record('facts-all', facts);
        await close();
    }
});
