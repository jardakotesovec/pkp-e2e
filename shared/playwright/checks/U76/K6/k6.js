// U76 claim check, chunk K6 — Eidos's Login, "Reset Password", registration
// and its completion, account activation and the app's message pages: spec
// lines 501–553 (Rules 47–53), Settings bullet 23 (682–684), register
// A42–A46 and A52. docs/process/briefs/claim-check.md; brief
// .reports/U76/brief-cc-K6.md.
//
// One process, all three apps; OJS does the drive, OMP and OPS (and OJS
// `publicknowledge`) get the read-only control (`control`: the Login,
// "Reset Password" and registration addresses of `publicknowledge` on the
// probe server and on the validation-variant server, GETs only).
//
//   PROBE_RUN=r1 PROBE_NOTES_FEATURE=U76 PROBE_FEATURE=U76 PROBE_AGENT=ccK6 node bin/probe.js all shared/playwright/checks/U76/K6/k6.js
//   PROBE_RUN=r2 …                                  (the second run: new scratch journals, its own files)
//   PHASES=seed,base,… re-runs named phases on the run's saved state.
//
// No other script, no PART. Parts it needs: the kit, and
// shared/playwright/pages/UsersManagementPages.js (the Users list, for
// "Login As"). State between phases: outFile('state.json')
// (`state-<run>-ojs.json` in .reports/U76/ccK6/), written by `seed` and the
// phases after it, read by every later phase.
//
// Phases (OJS, in order):
//   seed       scratch journals R (main; ORCID on; support contact set), X (a second journal one of
//              R's users also belongs to), C (registration closed), G (a second reviewer role);
//              C and G and R get Eidos ticked by the seed's plugins key
//   base       R still on the Default Theme: Login, refused sign-in, "Reset Password" and its message,
//              the reset link used and used again, registration (ORCID), "Create Account" from a Login
//              reached through the Dashboard address (A45's other end), the validation-variant server
//              (ALTCHA on Login, "Reset Password" and registration; a registration that awaits
//              activation, whose activation link `activation` opens later), "Login As" refused (A46's other end)
//   switch     R, C, G switched to Eidos on screen (Theme tab, "Save") by their managers
//   panels     signed out: Login, "Reset Password", registration on R; the frame and the first line (Rule 47)
//   login      Rule 48: fields, "Keep me logged in", a refused sign-in, A52's attribute, a sign-in that works
//   a45        Dashboard address signed out → Login → "Create Account" → register → where it lands (A45)
//   register   Rule 50: refusals (username taken, passwords differ, consent unticked), a reviewer
//              registration, the completion panel and each of its links pressed (Rule 52); leaving the
//              form with changes unsaved
//   levels     the registration address opened signed in at every level (manager, section editor,
//              reviewer, author, reader): the completion panel and "View Submissions"
//   reviewer   G: two reviewer roles open to self-registration, then none (sql), then one (Rule 50's axis)
//   closed     C: Login and "Reset Password" without "Create Account", the registration address's message
//   reset      "Reset Password" sent, the link from the email, a new password saved, the link again (Rule 53)
//   variant    the validation-variant server on R (Eidos): registration refused (A42), Login and
//              "Reset Password" with ALTCHA on
//   activation the activation link `base` captured, opened on Eidos, "Activate Account" pressed (Rule 52)
//   loginas    "Login As" refused for a user in another journal, on Eidos (Rule 53, A46)
//   (all apps) control
// No assertions: every screen is recorded with screen()/shot(); the fact-* records carry what the
// report cites.
const fs = require('fs');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, outFile, sql, serverLog} =
    require('../../../probe');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ONLY = process.env.PHASES ? process.env.PHASES.split(',') : null;
const on = (p) => !ONLY || ONLY.includes(p);
const log = (...a) => console.log('[k6]', ...a);
const flat = (s, n = 400) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
const rel = (u) => (u ? String(u).replace(/^https?:\/\/[^/]+/, '') : u);
const J = (o) => JSON.stringify(o);
const PW = 'K6-pass-word9';           // every scratch account's password (short: Eidos's boxes take 32)
const NEWPW = 'K6-new-pass-word7';     // the password a reset saves

async function sect(name, fn) {
    try { await fn(); } catch (e) { log(`[${name} FAILED]`, flat(e.stack || e.message, 900)); }
}
const fact = (name, data) => { record(`fact-${name}`, data); log(`FACT ${name}:`, flat(J(data), 1200)); };
const esc = (s) => String(s).replace(/'/g, "''");

// ------------------------------------------------------------------ the page as data (Eidos panel or Default Theme)
async function pd(page) {
    return page.evaluate(() => {
        const t = (e) => (e ? (e.innerText || '').replace(/\s+/g, ' ').trim() : null);
        const rl = (u) => (u || '').replace(/^https?:\/\/[^/]+/, '');
        const vis = (el) => !!(el && (el.offsetWidth || el.offsetHeight || el.getClientRects().length));
        const panel = document.querySelector('.system-panel');
        const root = panel || document.querySelector('.pkp_structure_main') || document.querySelector('main') || document.body;
        const form = root.querySelector('form');
        const labelOf = (i) => { const l = i.labels && i.labels[0]; return l ? t(l) : (i.closest('label') ? t(i.closest('label')) : null); };
        const bg = document.querySelector('.system-bg');
        const ps = panel ? getComputedStyle(panel) : null;
        return {
            url: rl(location.href), title: document.title, bodyClass: String(document.body.className).slice(0, 120),
            eidosPanel: !!panel, defaultTheme: !!document.querySelector('.pkp_structure_head'),
            frame: {
                header: [...document.querySelectorAll('header')].filter(vis).length,
                nav: [...document.querySelectorAll('nav')].filter(vis).length,
                footer: [...document.querySelectorAll('footer')].filter(vis).length,
                menus: [...document.querySelectorAll('.pkp_navigation_primary, .header-desktop, .header-mobile, .pkp_structure_sidebar, .footer')].filter(vis).length,
                bodyLinks: [...document.querySelectorAll('a')].filter(vis).filter((a) => !root.contains(a)).map((a) => t(a) || a.getAttribute('aria-label')).slice(0, 12),
            },
            colours: panel ? {bg: bg ? getComputedStyle(bg).backgroundColor : null, bgImage: bg ? getComputedStyle(bg).backgroundImage.slice(0, 80) : null, panelBg: ps.backgroundColor, panelShadow: ps.boxShadow.slice(0, 60), panelWidth: Math.round(panel.getBoundingClientRect().width)} : null,
            h1: [...root.querySelectorAll('h1')].map(t),
            lines: (root.innerText || '').split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 45),
            firstLink: (() => { const a = root.querySelector('a'); return a ? {text: t(a), href: rl(a.getAttribute('href')), inText: t(a.parentElement)} : null; })(),
            links: [...root.querySelectorAll('a')].filter(vis).map((a) => ({text: t(a), href: rl(a.getAttribute('href')), cls: String(a.className).slice(0, 50)})),
            buttons: [...root.querySelectorAll('button, input[type=submit]')].filter(vis).map((b) => ({text: t(b) || b.value, type: b.type, cls: String(b.className).slice(0, 40)})),
            fields: form ? [...form.querySelectorAll('input:not([type=hidden]), select, textarea')].map((i) => ({
                tag: i.tagName.toLowerCase(), type: i.type, name: i.name, id: i.id, label: labelOf(i), required: i.required,
                autocomplete: i.getAttribute('autocomplete'), maxlength: i.getAttribute('maxlength'),
                value: i.type === 'checkbox' ? undefined : (i.tagName === 'SELECT' ? (i.selectedOptions[0] || {}).text : i.value),
                checked: i.type === 'checkbox' ? i.checked : undefined, invalid: i.getAttribute('aria-invalid'), visible: vis(i)})) : null,
            hidden: form ? [...form.querySelectorAll('input[type=hidden]')].map((i) => ({name: i.name, value: /csrf/i.test(i.name) ? '(token)' : i.value})) : null,
            formAction: form ? rl(form.getAttribute('action')) : null,
            legends: form ? [...form.querySelectorAll('legend')].map((l) => ({text: t(l) || l.textContent.replace(/\s+/g, ' ').trim(), visible: vis(l)})) : null,
            errors: [...root.querySelectorAll('.system-form-error, .system-form-field-error, .pkp_form_error, #formErrors, .cmp_notification, [role=alert]')].filter(vis).map((e) => {
                const f = e.closest('.system-form-field, .system-form-fieldset, fieldset, li, .fields > div');
                const i = f && f.querySelector('input:not([type=hidden]),select');
                const first = form ? form.querySelector('input:not([type=hidden]), select') : null;
                return {cls: String(e.className).slice(0, 60), text: t(e), color: getComputedStyle(e).color, bg: getComputedStyle(e).backgroundColor, field: i ? i.name : null,
                    beforeFirstField: first ? !!(e.compareDocumentPosition(first) & Node.DOCUMENT_POSITION_FOLLOWING) : null};
            }),
            altcha: (() => { const w = document.querySelector('altcha-widget'); if (!w) return null; const r = w.getBoundingClientRect(); return {inForm: !!(form && form.contains(w)), defined: !!customElements.get('altcha-widget'), text: t(w), rendered: !!w.querySelector('.altcha'), size: [Math.round(r.width), Math.round(r.height)]}; })(),
            altchaScripts: [...document.querySelectorAll('script[src*="altcha"]')].map((s) => rl(s.getAttribute('src'))),
            recaptcha: !!document.querySelector('.g-recaptcha'),
            orcid: {controls: [...document.querySelectorAll('a, button')].filter((e) => /ORCID/i.test(e.innerText || '')).map((e) => t(e)).slice(0, 3), inText: /ORCID/i.test(root.innerText || '')},
            html: panel ? panel.querySelector('.system-html-content') ? panel.querySelector('.system-html-content').innerHTML.replace(/\s+/g, ' ').trim().slice(0, 600) : null : null,
        };
    });
}

async function snap(page, name, extra) {
    let s;
    try { s = await screen(page); } catch (e) { s = {url: page.url(), error: flat(e.message, 200)}; }
    const d = await pd(page).catch((e) => ({pdError: flat(e.message, 200)}));
    record(name, {...s, pd: d, ...(extra ? {extra} : {})});
    await shot(page, name).catch(() => {});
    return d;
}
async function go(page, url, name, extra) {
    const r = await page.goto(url).catch((e) => ({error: e.message}));
    await page.waitForLoadState('load').catch(() => {});
    await idle(page).catch(() => {});
    const d = await snap(page, name, extra);
    return {status: r && r.status ? r.status() : (r && r.error ? flat(r.error, 120) : null), ...d};
}
/** The page's form (Eidos `.system-form`, Default Theme `form#register` / `form.cmp_form`). */
const theForm = (page) => page.locator('.system-panel form, form#register, form#login, form.cmp_form, main form').first();

async function fillReg(page, who, {consent = true, emailConsent = false, reviewer = false} = {}) {
    const f = theForm(page);
    await f.locator('input[name="givenName"]').fill(who.givenName || 'Kay');
    await f.locator('input[name="familyName"]').fill(who.familyName || 'Sixer');
    await f.locator('input[name="affiliation"]').fill('K6 University');
    await f.locator('select[name="country"]').selectOption({label: 'Canada'});
    await f.locator('input[name="email"]').fill(who.email);
    await f.locator('input[name="username"]').fill(who.username);
    await f.locator('input[name="password"]').fill(who.password || PW);
    await f.locator('input[name="password2"]').fill(who.password2 || who.password || PW);
    const pc = f.locator('input[name="privacyConsent"]');
    if (await pc.count()) await pc.setChecked(!!consent);
    const ec = f.locator('input[name="emailConsent"]');
    if (await ec.count()) await ec.setChecked(!!emailConsent);
    const rv = f.locator('input[name^="reviewerGroup"]');
    if (reviewer && await rv.count()) await rv.first().check();
}
/** Press the form's submit button by its name; resolves after the page that answers has loaded. */
async function pressSubmit(page, name) {
    const btn = theForm(page).getByRole('button', {name, exact: true}).first();
    const posted = page.waitForResponse((r) => r.request().method() === 'POST' && r.request().resourceType() === 'document', {timeout: 60_000}).catch(() => null);
    await btn.click();
    const r = await posted;
    await page.waitForLoadState('load').catch(() => {});
    await idle(page).catch(() => {});
    return r ? {status: r.status(), url: rel(r.url()), location: rel(r.headers()['location'] || '') || null, postedKeys: (r.request().postData() || '').split('&').map((kv) => kv.split('=')[0]).filter((k) => k !== 'csrfToken')} : {status: null};
}
/** Sign in through the Login page at `base` (an Eidos or Default Theme page), pressing "Login". */
async function loginHere(page, base, ctx, username, password = PW, {waitAltcha = false} = {}) {
    await page.goto(`${base}/index.php/${ctx}/en/login`);
    await idle(page).catch(() => {});
    if (await page.locator('input#username, input[name="username"]').count() === 0) {
        await page.goto(`${base}/index.php/${ctx}/en/login/signOut`); await idle(page).catch(() => {});
        await page.goto(`${base}/index.php/${ctx}/en/login`); await idle(page).catch(() => {});
    }
    const f = theForm(page);
    await f.locator('input[name="username"]').fill(username);
    await f.locator('input[name="password"]').evaluate((e) => e.removeAttribute('maxlength'));
    await f.locator('input[name="password"]').fill(password);
    if (waitAltcha && await page.locator('altcha-widget').count()) {
        await page.waitForFunction(() => !!customElements.get('altcha-widget'), undefined, {timeout: 20_000}).catch(() => {});
    }
    const r = await pressSubmit(page, 'Login');
    return {...r, landed: rel(page.url())};
}
async function mailLink(app, to, since, re) {
    const m = await app.mail.find({to, since, timeoutMs: 30_000});
    const full = await app.mail.fullMessage(m.ID);
    const html = full.HTML || full.Text || '';
    const links = [...html.matchAll(/href=(["'])([^"']+)\1/g)].map((x) => x[2].replace(/&amp;/g, '&'));
    const textLinks = [...(full.Text || '').matchAll(/https?:\/\/\S+/g)].map((x) => x[0]);
    return {subject: full.Subject, link: links.concat(textLinks).find((l) => re.test(l)) || null, links: links.slice(0, 8)};
}

// ------------------------------------------------------------------ settings screens (as K5)
async function openTheme(page, app, p) {
    await page.goto(app.url(`/index.php/${p}/en/management/settings/website`));
    await idle(page);
    const tb = page.locator('#appearance-button').first();
    await tb.waitFor({timeout: T});
    if ((await tb.getAttribute('aria-selected')) !== 'true') { await tb.click(); await idle(page); }
    const sb = page.locator('[role="tabpanel"]#appearance').first().getByRole('tab', {name: 'Theme', exact: true}).first();
    await sb.waitFor({timeout: T});
    if ((await sb.getAttribute('aria-selected')) !== 'true') { await sb.click(); await idle(page); }
    const panel = page.locator('[role="tabpanel"]#theme').first();
    await panel.locator('.pkpFormField').first().waitFor({timeout: T});
    await sleep(500);
    return panel;
}
async function saveTheme(page, panel) {
    const w = page.waitForResponse((r) => /\/api\/v1\/contexts\/\d+\/theme/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
    await panel.getByRole('button', {name: 'Save', exact: true}).click();
    const r = await w;
    const saved = await page.locator('[role="status"]').filter({hasText: /Saved/}).first().waitFor({timeout: 8000}).then(() => true).catch(() => false);
    await idle(page);
    return {status: r ? r.status() : null, saved};
}
async function makeContext(app, spec, eidos = true) {
    let res;
    if (!eidos) return app.api.createContext(spec);
    try { res = await app.api.createContext({...spec, plugins: {...(spec.plugins || {}), eidostheme: {enabled: true}}}); res.eidosSeeded = true; } catch (e) {
        log('seed with eidostheme refused:', flat(e.message, 300));
        res = await app.api.createContext(spec); res.eidosSeeded = false;
    }
    return res;
}
function setCtx(app, id, name, value, locale = '') {
    sql(app, `DELETE FROM journal_settings WHERE journal_id = ${id} AND setting_name = '${name}' AND locale = '${locale}'`);
    sql(app, `INSERT INTO journal_settings (journal_id, locale, setting_name, setting_value) VALUES (${id}, '${locale}', '${name}', '${esc(value)}')`);
}
const uid = (app, username) => sql(app, `SELECT user_id FROM users WHERE username = '${username}'`).split('\n')[0];
const userRow = (app, username) => sql(app, `SELECT user_id, email, disabled, date_validated IS NOT NULL AS validated FROM users WHERE username = '${username}'`);

// ------------------------------------------------------------------ "Login As": capture the address a row's action visits
async function captureLoginAs(page, ctx, email) {
    const {UsersListPage} = require('../../../pages/UsersManagementPages.js');
    const list = new UsersListPage(page, ctx);
    await list.goto(); await idle(page);
    const row = list.row(email);
    const labels = await list.menuLabels(row);
    const visited = [];
    const onReq = (r) => { if (r.isNavigationRequest() && /signInAsUser/.test(r.url())) visited.push(r.url()); };
    page.on('request', onReq);
    await list.chooseAction(row, 'Login As');
    const confirm = page.getByRole('dialog').filter({hasText: /Log in as/i}).last();
    let confirmText = null;
    if (await confirm.waitFor({timeout: 10_000}).then(() => true).catch(() => false)) {
        confirmText = flat(await confirm.innerText(), 200);
        await Promise.all([page.waitForNavigation({timeout: T}).catch(() => {}), confirm.getByRole('button', {name: 'OK', exact: true}).click()]);
    }
    await page.waitForLoadState('load').catch(() => {}); await idle(page).catch(() => {}); await sleep(800);
    page.off('request', onReq);
    const landedAs = rel(page.url());
    // the impersonated author's dashboard carries the user menu with "Logout as"
    await page.goto(page.url().replace(/(\/index\.php\/[^/]+\/(?:en\/)?).*$/, '$1submissions')); await idle(page).catch(() => {});
    // back to the manager through the user menu's "Logout as"
    const nav = page.locator('[data-cy="app-user-nav"]').last();
    let logoutAs = null;
    if (await nav.count()) {
        await nav.locator('> button').first().click(); await sleep(400);
        const lo = nav.locator('nav').getByRole('link', {name: /^Logout as/}).first();
        logoutAs = flat(await lo.innerText().catch(() => null), 80);
        await Promise.all([page.waitForNavigation({timeout: T}).catch(() => {}), lo.click().catch(() => {})]);
    } else {
        // a reader-side landing: the public user menu
        const lo = page.getByRole('link', {name: /^Logout as/}).first();
        logoutAs = flat(await lo.innerText().catch(() => null), 80);
        if (logoutAs) await Promise.all([page.waitForNavigation({timeout: T}).catch(() => {}), lo.click().catch(() => {})]);
    }
    await page.waitForLoadState('load').catch(() => {}); await idle(page).catch(() => {});
    return {labels, confirmText, visited: visited.map(rel), landedAs, logoutAs, after: rel(page.url())};
}

// ------------------------------------------------------------------ the drive
forEachApp(async (app) => {
    const isOJS = app.name === 'ojs';
    const V = app.variant('validation');
    const P = app.url('').replace(/\/$/, '');
    const STATE = outFile('state.json');
    const S = fs.existsSync(STATE) ? JSON.parse(fs.readFileSync(STATE, 'utf8')) : {};
    const save = () => fs.writeFileSync(STATE, JSON.stringify(S, null, 2));
    const slog = serverLog(app); const slogFrom = slog.mark();
    const u = (base, ctx, p) => `${base}/index.php/${ctx}/en/${p}`;

    // ================================================================ control (all apps, read only)
    if (on('control')) await sect('control', async () => {
        const {page, close} = await launch(app);
        try {
            const out = {};
            for (const [srv, base] of [['probe', P], ['variant', V]]) {
                for (const [k, p] of [['login', 'login'], ['lost', 'login/lostPassword'], ['register', 'user/register']]) {
                    const d = await go(page, u(base, app.contextPath, p), `ctl-${srv}-${k}-pk-visitor`);
                    out[`${srv}-${k}`] = {status: d.status, eidosPanel: d.eidosPanel, defaultTheme: d.defaultTheme, h1: d.h1, altcha: d.altcha, altchaScripts: d.altchaScripts, orcid: d.orcid,
                        password: (d.fields || []).filter((f) => f.name === 'password').map((f) => f.autocomplete), remember: (d.fields || []).filter((f) => f.name === 'remember').map((f) => f.checked),
                        registerLink: d.links.filter((l) => /register/.test(l.href)).map((l) => `${l.text} -> ${l.href}`)};
                }
            }
            fact('control', out);
        } finally { await close(); }
    });
    if (!isOJS) return;

    // ================================================================ seed
    if (on('seed')) await sect('seed', async () => {
        for (const k of Object.keys(S)) delete S[k];
        const tR = tag('u76k6r');
        const usersR = ['mgr:manager', 'se:sectionEditor', 'rv:externalReviewer', 'au:author', 'rd:reader', 'y:author', 'x:author', 'pw:reader', 'pv:reader']
            .map((s) => { const [k, role] = s.split(':'); return {username: `${tR}${k}`, roles: [role], givenName: `K6${k}`, familyName: 'Person', password: PW}; });
        const rR = await makeContext(app, {
            tag: tR, context: {name: `K6 Main ${tR}`, acronym: 'K6M', country: 'CA'},
            orcid: {enabled: true},
            users: usersR,
        });
        S.R = {tag: tR, path: rR.path, id: rR.contextId, eidosSeeded: rR.eidosSeeded};
        setCtx(app, rR.contextId, 'supportName', 'K6 Support');
        setCtx(app, rR.contextId, 'supportEmail', 'k6support@mail.test');
        // X: a second journal, which R's `x` also belongs to (out of reach of R's manager)
        const tX = tag('u76k6x');
        const rX = await makeContext(app, {tag: tX, context: {name: `K6 Other ${tX}`, acronym: 'K6X', country: 'CA'},
            users: [{username: `${tX}mgr`, roles: ['manager'], password: PW}, {username: `${tR}x`, roles: ['reader']}]}, false);
        S.X = {tag: tX, path: rX.path, id: rX.contextId};
        // C: registration closed
        const tC = tag('u76k6c');
        const rC = await makeContext(app, {tag: tC, context: {name: `K6 Closed ${tC}`, acronym: 'K6C', country: 'CA'},
            users: [{username: `${tC}mgr`, roles: ['manager'], password: PW}]});
        S.C = {tag: tC, path: rC.path, id: rC.contextId, eidosSeeded: rC.eidosSeeded};
        setCtx(app, rC.contextId, 'disableUserReg', '1');
        // G: a second reviewer role, opened to self-registration by sql (the role window's box)
        const tG = tag('u76k6g');
        const rG = await makeContext(app, {tag: tG, context: {name: `K6 Reviewers ${tG}`, acronym: 'K6G', country: 'CA'},
            customRoles: [{key: 'k6rev', level: 'reviewer', name: 'K6 Second Reviewer', abbrev: 'K6R'}],
            users: [{username: `${tG}mgr`, roles: ['manager'], password: PW}]});
        S.G = {tag: tG, path: rG.path, id: rG.contextId, eidosSeeded: rG.eidosSeeded, customRoles: rG.customRoles};
        sql(app, `UPDATE user_groups SET permit_self_registration = 1 WHERE context_id = ${rG.contextId} AND role_id = 4096`);
        S.G.reviewerGroups = sql(app, `SELECT user_group_id, permit_self_registration FROM user_groups WHERE context_id = ${rG.contextId} AND role_id = 4096`);
        S.R.reviewerGroups = sql(app, `SELECT user_group_id, permit_self_registration FROM user_groups WHERE context_id = ${rR.contextId} AND role_id = 4096`);
        save();
        fact('seed', S);
        note(`K6 ${process.env.PROBE_RUN || ''}: scratch journals R ${tR} (main; ORCID on; support contact by sql; users mgr se rv au rd y x pw pv, password "${PW}"), X ${tX} (x also a reader there), C ${tC} (disableUserReg by sql), G ${tG} (custom reviewer role K6 Second Reviewer, both reviewer roles self-registration by sql)`);
    });
    const R = S.R, C = S.C, G = S.G, X = S.X;
    if (!R) { log('no state: run the seed phase first'); return; }

    // ================================================================ base: R on the Default Theme (the other end of every comparison)
    if (on('base')) await sect('base', async () => {
        const {page, close} = await launch(app);
        const f = {};
        try {
            // Login, a refused sign-in, Reset Password, registration (ORCID on)
            f.login = await go(page, u(P, R.path, 'login'), 'b-01-R-login-default');
            await theForm(page).locator('input[name="username"]').fill(`${R.tag}rd`);
            await theForm(page).locator('input[name="password"]').fill('wrong-password');
            f.refused = {press: await pressSubmit(page, 'Login')};
            Object.assign(f.refused, await snap(page, 'b-02-R-login-refused-default'));
            f.lost = await go(page, u(P, R.path, 'login/lostPassword'), 'b-03-R-lost-default');
            f.register = await go(page, u(P, R.path, 'user/register'), 'b-04-R-register-default');
            // Reset Password sent, the link, a new password, the link again
            let since = new Date();
            await page.goto(u(P, R.path, 'login/lostPassword')); await idle(page);
            await theForm(page).locator('input[name="email"]').fill(`${R.tag}pv@mail.test`);
            f.lostSent = {press: await pressSubmit(page, 'Reset Password')};
            Object.assign(f.lostSent, await snap(page, 'b-05-R-lost-sent-default'));
            const ml = await mailLink(app, `${R.tag}pv@mail.test`, since, /resetPassword/).catch((e) => ({error: e.message}));
            f.resetMail = ml;
            if (ml.link) {
                f.resetForm = await go(page, ml.link, 'b-06-R-reset-form-default');
                const pw = page.locator('input[name="password"]');
                if (await pw.count()) {
                    await pw.fill(NEWPW); await page.locator('input[name="password2"]').fill(NEWPW);
                    const btn = page.locator('form').getByRole('button').filter({hasText: /Save|Reset|Submit|OK/}).first();
                    f.resetBtn = flat(await btn.innerText().catch(() => null), 60);
                    await Promise.all([page.waitForLoadState('load'), btn.click()]); await idle(page).catch(() => {});
                    f.resetDone = await snap(page, 'b-07-R-reset-done-default');
                }
                await signOut(page, {origin: P}).catch(() => {});
                f.resetAgain = await go(page, ml.link, 'b-08-R-reset-link-again-default');
            }
            // "Create Account" from a Login reached through the Dashboard address (A45's other end)
            await page.context().clearCookies();
            const dash = await go(page, u(P, R.path, 'dashboard'), 'b-09-R-dashboard-signedout-default');
            f.a45 = {loginUrl: dash.url, createLinks: dash.links.filter((l) => /register/.test(l.href))};
            const ca = page.locator('.pkp_structure_main a.register, main a.register').first();
            if (await ca.count()) {
                await Promise.all([page.waitForLoadState('load'), ca.click()]); await idle(page);
                f.a45.registerUrl = rel(page.url());
                const who = {username: `${R.tag}t0`, email: `${R.tag}t0@mail.test`};
                await fillReg(page, who);
                f.a45.press = await pressSubmit(page, 'Register');
                f.a45.landed = await snap(page, 'b-10-R-a45-landed-default');
            }
            await page.context().clearCookies();
            // the validation-variant server: Login, Reset Password and registration with ALTCHA
            f.vLogin = await go(page, u(V, R.path, 'login'), 'b-11-R-variant-login-default');
            f.vLoginSignIn = await loginHere(page, V, R.path, `${R.tag}rd`, PW, {waitAltcha: true}).catch((e) => ({error: flat(e.message, 200)}));
            await snap(page, 'b-12-R-variant-login-signedin-default');
            await page.context().clearCookies();
            f.vLost = await go(page, u(V, R.path, 'login/lostPassword'), 'b-13-R-variant-lost-default');
            f.vRegister = await go(page, u(V, R.path, 'user/register'), 'b-14-R-variant-register-default');
            const act = {username: `${R.tag}va`, email: `${R.tag}va@mail.test`};
            await fillReg(page, act);
            await page.waitForFunction(() => !!customElements.get('altcha-widget'), undefined, {timeout: 20_000}).catch(() => {});
            since = new Date();
            f.vRegPress = await pressSubmit(page, 'Register');
            f.vRegDone = await snap(page, 'b-15-R-variant-registered-default');
            f.vRegUser = userRow(app, act.username);
            const am = await mailLink(app, act.email, since, /invitation|activat/i).catch((e) => ({error: e.message}));
            f.activationMail = am;
            S.activation = {username: act.username, link: am.link};
            save();
            // the activation link's page on the Default Theme (read only: "Activate Account" is not pressed here)
            if (am.link) f.activationDefault = await go(page, am.link, 'b-15b-R-activation-link-default');
            await page.context().clearCookies();
            // "Login As" refused (the Default Theme's message): R's manager, the address of a row's Login As with x's number
            await loginHere(page, P, R.path, `${R.tag}mgr`);
            const cap = await captureLoginAs(page, R.path, `${R.tag}y@mail.test`).catch((e) => ({error: flat(e.message, 300)}));
            f.loginAsCapture = cap;
            S.loginAs = {visited: cap.visited, xId: uid(app, `${R.tag}x`), yId: uid(app, `${R.tag}y`)};
            save();
            if (cap.visited && cap.visited[0]) {
                const typed = cap.visited[0].replace(/signInAsUser\/\d+/, `signInAsUser/${S.loginAs.xId}`);
                f.loginAsRefused = await go(page, `${P}${typed}`, 'b-16-R-loginas-refused-default');
            }
            await signOut(page, {origin: P}).catch(() => {});
        } finally {
            fact('base', f);
            await close();
        }
    });

    // ================================================================ switch R, C, G to Eidos on screen
    if (on('switch')) await sect('switch', async () => {
        const {page, close} = await launch(app);
        const f = {};
        try {
            for (const key of ['R', 'C', 'G']) {
                const Cx = S[key];
                await signIn(page, `${Cx.tag}mgr`, {password: PW, contextPath: Cx.path});
                const panel = await openTheme(page, app, Cx.path);
                await panel.locator('select').first().selectOption({label: 'Eidos'});
                await sleep(1000); await idle(page);
                f[key] = await saveTheme(page, panel);
                await signOut(page).catch(() => {});
            }
        } finally { fact('switch', f); await close(); }
    });

    // ================================================================ panels: Rule 47 (signed out)
    if (on('panels')) await sect('panels', async () => {
        const {page, close} = await launch(app);
        const f = {};
        try {
            for (const [k, p] of [['login', 'login'], ['lost', 'login/lostPassword'], ['register', 'user/register']]) {
                f[k] = await go(page, u(P, R.path, p), `p-${k}-R-eidos-visitor`);
            }
            await loc(page, 'Eidos system page: the panel', page.locator('.system-panel'));
            await loc(page, 'Eidos system page: the first line (journal link)', page.locator('.system-panel .system-desc a'));
            // press the first line's journal link, alone (Login)
            await page.goto(u(P, R.path, 'login')); await idle(page);
            const jl = page.locator('.system-panel .system-desc a').first();
            if (await jl.count()) {
                await Promise.all([page.waitForLoadState('load'), jl.click()]); await idle(page);
                f.journalLinkLanded = await snap(page, 'p-login-journal-link-pressed');
            }
            // the browser's tab title, the narrow window
            await page.setViewportSize({width: 390, height: 844});
            f.narrow = await go(page, u(P, R.path, 'login'), 'p-login-R-eidos-narrow');
            await page.setViewportSize({width: 1280, height: 900});
        } finally { fact('panels', f); await close(); }
    });

    // ================================================================ login: Rule 48, A52
    if (on('login')) await sect('login', async () => {
        const {page, close} = await launch(app);
        const f = {};
        try {
            f.page = await go(page, u(P, R.path, 'login'), 'l-01-R-login-eidos');
            await loc(page, 'Eidos Login: "Username or Email"', page.getByLabel('Username or Email'));
            await loc(page, 'Eidos Login: "Password" box', page.locator('.system-form input#password'));
            await loc(page, 'Eidos Login: "Login" button', page.locator('.system-form').getByRole('button', {name: 'Login', exact: true}));
            await loc(page, 'Eidos Login: "Create Account"', page.locator('.system-form').getByRole('link', {name: 'Create Account', exact: true}));
            await loc(page, 'Eidos Login: "Forgot your password?"', page.getByRole('link', {name: 'Forgot your password?', exact: true}));
            // a refused sign-in (wrong password); then an unknown username
            for (const [k, user, pw] of [['wrongpw', `${R.tag}rd`, 'wrong-password'], ['nouser', `${R.tag}nobody`, 'whatever-pw']]) {
                await page.goto(u(P, R.path, 'login')); await idle(page);
                await page.locator('.system-form input#username').fill(user);
                await page.locator('.system-form input#password').fill(pw);
                const press = await pressSubmit(page, 'Login');
                f[k] = {press, ...(await snap(page, `l-02-R-login-refused-${k}-eidos`))};
            }
            await loc(page, 'Eidos Login: the refusal', page.locator('.system-form-error'));
            // "Forgot your password?" pressed alone
            await page.goto(u(P, R.path, 'login')); await idle(page);
            await Promise.all([page.waitForLoadState('load'), page.getByRole('link', {name: 'Forgot your password?', exact: true}).click()]); await idle(page);
            f.forgotPressed = rel(page.url());
            // "Create Account" pressed alone
            await page.goto(u(P, R.path, 'login')); await idle(page);
            await Promise.all([page.waitForLoadState('load'), page.locator('.system-form').getByRole('link', {name: 'Create Account', exact: true}).click()]); await idle(page);
            f.createPressed = rel(page.url());
            // a sign-in that works, "Keep me logged in" as the page leaves it
            const ok = await loginHere(page, P, R.path, `${R.tag}rd`);
            f.signIn = ok;
            await snap(page, 'l-03-R-login-ok-reader-eidos');
            const cookies = await page.context().cookies();
            f.cookies = cookies.map((c) => ({name: c.name, session: c.expires === -1}));
            // the Login address signed in
            f.loginSignedIn = await go(page, u(P, R.path, 'login'), 'l-04-R-login-signedin-reader');
            f.lostSignedIn = await go(page, u(P, R.path, 'login/lostPassword'), 'l-05-R-lost-signedin-reader');
            await signOut(page).catch(() => {});
        } finally { fact('login', f); await close(); }
    });

    // ================================================================ a45: the Dashboard address → Login → "Create Account" → register
    if (on('a45')) await sect('a45', async () => {
        const {page, close} = await launch(app);
        const f = {};
        try {
            const d = await go(page, u(P, R.path, 'dashboard'), 'a-01-R-dashboard-signedout-eidos');
            f.login = {url: d.url, hidden: d.hidden, createLinks: d.links.filter((l) => /register/.test(l.href)), lines: d.lines.slice(0, 6)};
            await Promise.all([page.waitForLoadState('load'), page.locator('.system-form').getByRole('link', {name: 'Create Account', exact: true}).click()]); await idle(page);
            f.register = await snap(page, 'a-02-R-register-from-login-eidos');
            const who = {username: `${R.tag}t1`, email: `${R.tag}t1@mail.test`};
            await fillReg(page, who);
            f.press = await pressSubmit(page, 'Create Account');
            f.landed = await snap(page, 'a-03-R-a45-landed-eidos');
            S.t1 = who.username; save();
            // the same from "Reset Password"'s "Create Account" with the Dashboard's source on the Login
            await page.context().clearCookies();
            await page.goto(u(P, R.path, 'dashboard')); await idle(page);
            await Promise.all([page.waitForLoadState('load'), page.getByRole('link', {name: 'Forgot your password?', exact: true}).click()]); await idle(page);
            const lp = await snap(page, 'a-04-R-lost-from-dashboard-login-eidos');
            f.lostCreate = lp.links.filter((l) => /register/.test(l.href));
            f.lostUrl = lp.url;
        } finally { fact('a45', f); await close(); }
    });

    // ================================================================ register: Rule 50 refusals, Rule 52 completion
    if (on('register')) await sect('register', async () => {
        const {page, close} = await launch(app);
        const f = {};
        try {
            f.page = await go(page, u(P, R.path, 'user/register'), 'r-01-R-register-eidos');
            await loc(page, 'Eidos Register: "Create Account" button', page.locator('.system-form').getByRole('button', {name: 'Create Account', exact: true}));
            await loc(page, 'Eidos Register: "Login" link', page.locator('.system-form').getByRole('link', {name: 'Login', exact: true}));
            await loc(page, 'Eidos Register: reviewer box', page.locator('input[name^="reviewerGroup"]'));
            await loc(page, 'Eidos Register: privacy box', page.locator('input#privacyConsent'));
            // the browser's own check: press with every box empty
            const invalid = await theForm(page).evaluate((fm) => [...fm.elements].filter((e) => e.willValidate && !e.validity.valid).map((e) => ({name: e.name, message: e.validationMessage})));
            let sent = 0; const onR = (r) => { if (r.method() === 'POST') sent++; };
            page.on('request', onR);
            await theForm(page).getByRole('button', {name: 'Create Account', exact: true}).click(); await sleep(800);
            page.off('request', onR);
            f.emptyPress = {invalid, posted: sent};
            // refusals: username taken, passwords differ, consent unticked
            await page.goto(u(P, R.path, 'user/register')); await idle(page);
            await fillReg(page, {username: `${R.tag}mgr`, email: `${R.tag}fresh1@mail.test`, password: PW, password2: 'K6-other-pass'}, {consent: false, emailConsent: true});
            f.refusedPress = await pressSubmit(page, 'Create Account');
            f.refused = await snap(page, 'r-02-R-register-refused-eidos');
            // only the email taken
            await page.goto(u(P, R.path, 'user/register')); await idle(page);
            await fillReg(page, {username: `${R.tag}fresh2`, email: `${R.tag}mgr@mail.test`});
            f.emailTakenPress = await pressSubmit(page, 'Create Account');
            f.emailTaken = await snap(page, 'r-03-R-register-email-taken-eidos');
            // leaving the changed form by its "Login" link (dialogs on the way out)
            await page.goto(u(P, R.path, 'user/register')); await idle(page);
            await theForm(page).locator('input[name="givenName"]').fill('Unsaved');
            const dialogs = []; const onD = async (d) => { dialogs.push(`${d.type()}: ${d.message()}`); await d.accept().catch(() => {}); };
            page.on('dialog', onD);
            await Promise.all([page.waitForLoadState('load'), theForm(page).getByRole('link', {name: 'Login', exact: true}).click()]); await idle(page);
            page.off('dialog', onD);
            f.leave = {dialogs, landed: rel(page.url())};
            await snap(page, 'r-04-R-register-left-by-login-link');
            // a reviewer registration → the completion panel
            await page.goto(u(P, R.path, 'user/register')); await idle(page);
            const who = {username: `${R.tag}t2`, email: `${R.tag}t2@mail.test`};
            await fillReg(page, who, {reviewer: true});
            await theForm(page).locator('input[name="interests"]').fill('kelp, sixes').catch(() => {});
            f.okPress = await pressSubmit(page, 'Create Account');
            f.completeReviewer = await snap(page, 'r-05-R-complete-reviewer-eidos');
            f.t2roles = sql(app, `SELECT ug.role_id FROM user_user_groups uug JOIN user_groups ug ON ug.user_group_id = uug.user_group_id WHERE uug.user_id = ${uid(app, who.username)} AND ug.context_id = ${R.id}`);
            // each completion link pressed alone (re-opening the completion panel each time)
            f.links = {};
            for (const name of ['View Submissions', 'Make a New Submission', 'Edit My Profile', 'Manage Notifications', R.tag]) {
                await page.goto(u(P, R.path, 'user/register')); await idle(page);
                const l = name === R.tag ? page.locator('.system-panel a').filter({hasText: R.tag}).first() : page.locator('.system-panel').getByRole('link', {name, exact: true}).first();
                if (!(await l.count())) { f.links[name] = 'absent'; continue; }
                const href = rel(await l.getAttribute('href'));
                await Promise.all([page.waitForLoadState('load'), l.click()]); await idle(page).catch(() => {}); await sleep(600);
                const s = await snap(page, `r-06-R-complete-link-${name === R.tag ? 'back' : name.replace(/\W+/g, '-')}`);
                f.links[name] = {href, landed: s.url, title: s.title, h1: s.h1};
            }
            await signOut(page).catch(() => {});
            // a reader registration → the completion panel (no reviewer role)
            await page.goto(u(P, R.path, 'user/register')); await idle(page);
            const who3 = {username: `${R.tag}t3`, email: `${R.tag}t3@mail.test`};
            await fillReg(page, who3, {emailConsent: true});
            await pressSubmit(page, 'Create Account');
            f.completeReader = await snap(page, 'r-07-R-complete-reader-eidos');
            f.t3 = sql(app, `SELECT setting_name, setting_value FROM user_settings WHERE user_id = ${uid(app, who3.username)} AND setting_name IN ('affiliation','givenName','familyName')`);
            await signOut(page).catch(() => {});
        } finally { fact('register', f); await close(); }
    });

    // ================================================================ levels: the registration address signed in
    if (on('levels')) await sect('levels', async () => {
        const {page, close} = await launch(app);
        const f = {};
        try {
            for (const k of ['mgr', 'se', 'rv', 'au', 'rd']) {
                const sIn = await loginHere(page, P, R.path, `${R.tag}${k}`);
                const d = await go(page, u(P, R.path, 'user/register'), `v-01-R-register-signedin-${k}`);
                f[k] = {loginLanded: sIn.landed, h1: d.h1, lines: d.lines, links: d.links.map((l) => `${l.text} -> ${l.href}`)};
                await page.goto(u(P, R.path, 'login/signOut')); await idle(page).catch(() => {});
            }
        } finally { fact('levels', f); await close(); }
    });

    // ================================================================ reviewer: G with two, none, one reviewer roles open
    if (on('reviewer')) await sect('reviewer', async () => {
        const {page, close} = await launch(app);
        const f = {};
        try {
            f.two = await go(page, u(P, G.path, 'user/register'), 'g-01-G-register-two-reviewer-roles');
            sql(app, `UPDATE user_groups SET permit_self_registration = 0 WHERE context_id = ${G.id} AND role_id = 4096`);
            f.none = await go(page, u(P, G.path, 'user/register'), 'g-02-G-register-no-reviewer-role');
            const one = sql(app, `SELECT user_group_id FROM user_groups WHERE context_id = ${G.id} AND role_id = 4096 ORDER BY user_group_id LIMIT 1`).split('\n')[0];
            sql(app, `UPDATE user_groups SET permit_self_registration = 1 WHERE user_group_id = ${one}`);
            f.one = await go(page, u(P, G.path, 'user/register'), 'g-03-G-register-one-reviewer-role');
            // register with the second role's box ticked (two open again)
            sql(app, `UPDATE user_groups SET permit_self_registration = 1 WHERE context_id = ${G.id} AND role_id = 4096`);
            await page.goto(u(P, G.path, 'user/register')); await idle(page);
            const who = {username: `${G.tag}t4`, email: `${G.tag}t4@mail.test`};
            await fillReg(page, who);
            const boxes = page.locator('input[name^="reviewerGroup"]');
            if (await boxes.count() > 1) await boxes.nth(1).check();
            f.pressTwo = await pressSubmit(page, 'Create Account');
            f.completeTwo = await snap(page, 'g-04-G-complete-second-reviewer');
            f.t4roles = sql(app, `SELECT ug.role_id, ug.user_group_id FROM user_user_groups uug JOIN user_groups ug ON ug.user_group_id = uug.user_group_id WHERE uug.user_id = ${uid(app, who.username)}`);
            await signOut(page).catch(() => {});
        } finally { fact('reviewer', f); await close(); }
    });

    // ================================================================ closed: C with registration closed
    if (on('closed')) await sect('closed', async () => {
        const {page, close} = await launch(app);
        const f = {};
        try {
            f.login = await go(page, u(P, C.path, 'login'), 'c-01-C-login-closed');
            f.lost = await go(page, u(P, C.path, 'login/lostPassword'), 'c-02-C-lost-closed');
            f.register = await go(page, u(P, C.path, 'user/register'), 'c-03-C-register-closed-message');
            const b = page.locator('.system-panel a.system-button, .system-panel a').last();
            if (await b.count()) {
                f.backText = flat(await b.innerText(), 60);
                await Promise.all([page.waitForLoadState('load'), b.click()]); await idle(page);
                f.backLanded = rel(page.url());
                await snap(page, 'c-04-C-closed-message-back-pressed');
            }
        } finally { fact('closed', f); await close(); }
    });

    // ================================================================ reset: Rule 49, Rule 53 (sent, expired link)
    if (on('reset')) await sect('reset', async () => {
        const {page, close} = await launch(app);
        const f = {};
        try {
            f.page = await go(page, u(P, R.path, 'login/lostPassword'), 'e-01-R-lost-eidos');
            await loc(page, 'Eidos Reset Password: email box', page.getByLabel("Registered user's email"));
            await loc(page, 'Eidos Reset Password: "Reset Password" button', page.locator('.system-form').getByRole('button', {name: 'Reset Password', exact: true}));
            const since = new Date();
            await page.locator('.system-form input#email').fill(`${R.tag}pw@mail.test`);
            f.press = await pressSubmit(page, 'Reset Password');
            f.sent = await snap(page, 'e-02-R-lost-sent-eidos');
            const back = page.locator('.system-panel a.system-button').first();
            if (await back.count()) {
                f.sentBack = {text: flat(await back.innerText(), 60), href: rel(await back.getAttribute('href'))};
                await Promise.all([page.waitForLoadState('load'), back.click()]); await idle(page);
                f.sentBack.landed = rel(page.url());
            }
            // an unknown address: the same message
            await page.goto(u(P, R.path, 'login/lostPassword')); await idle(page);
            await page.locator('.system-form input#email').fill(`${R.tag}nobody@mail.test`);
            await pressSubmit(page, 'Reset Password');
            f.unknown = await snap(page, 'e-03-R-lost-unknown-eidos');
            const ml = await mailLink(app, `${R.tag}pw@mail.test`, since, /resetPassword/).catch((e) => ({error: e.message}));
            f.mail = ml;
            if (ml.link) {
                f.form = await go(page, ml.link, 'e-04-R-reset-form-from-link');
                const pw = page.locator('input[name="password"]');
                if (await pw.count()) {
                    await pw.fill(NEWPW); await page.locator('input[name="password2"]').fill(NEWPW);
                    const btn = page.locator('form').getByRole('button').filter({hasText: /Save|Reset|Submit|OK/}).first();
                    f.formButton = flat(await btn.innerText().catch(() => null), 60);
                    await Promise.all([page.waitForLoadState('load'), btn.click()]); await idle(page).catch(() => {});
                    f.done = await snap(page, 'e-05-R-reset-done');
                }
                await page.context().clearCookies();
                f.again = await go(page, ml.link, 'e-06-R-reset-link-again-eidos');
                const b2 = page.locator('.system-panel a.system-button').first();
                if (await b2.count()) {
                    f.againBack = {text: flat(await b2.innerText(), 60), href: rel(await b2.getAttribute('href'))};
                }
            }
        } finally { fact('reset', f); await close(); }
    });

    // ================================================================ variant: the validation-variant server on R (Eidos)
    if (on('variant')) await sect('variant', async () => {
        const {page, close} = await launch(app);
        const f = {};
        try {
            const vfrom = slog.mark();
            f.register = await go(page, u(V, R.path, 'user/register'), 'n-01-R-variant-register-eidos');
            const who = {username: `${R.tag}vb`, email: `${R.tag}vb@mail.test`};
            await fillReg(page, who);
            f.press = await pressSubmit(page, 'Create Account');
            f.after = await snap(page, 'n-02-R-variant-register-refused-eidos');
            f.userRow = userRow(app, who.username) || '(none)';
            // the same, pressed again from the returned page (passwords typed again)
            await page.locator('.system-form input[name="password"]').fill(PW).catch(() => {});
            await page.locator('.system-form input[name="password2"]').fill(PW).catch(() => {});
            await page.locator('.system-form input[name="privacyConsent"]').check().catch(() => {});
            f.press2 = await pressSubmit(page, 'Create Account');
            f.after2 = await snap(page, 'n-03-R-variant-register-refused-again-eidos');
            f.userRow2 = userRow(app, who.username) || '(none)';
            // Login with ALTCHA on
            f.login = await go(page, u(V, R.path, 'login'), 'n-04-R-variant-login-eidos');
            await page.waitForFunction(() => !!customElements.get('altcha-widget'), undefined, {timeout: 8000}).catch(() => {});
            f.loginWidget = await pd(page).then((d) => d.altcha);
            f.signIn = await loginHere(page, V, R.path, `${R.tag}rd`, PW, {waitAltcha: true}).catch((e) => ({error: flat(e.message, 200)}));
            f.signInPage = await snap(page, 'n-05-R-variant-login-pressed-eidos');
            await page.context().clearCookies();
            // Reset Password with ALTCHA on
            f.lost = await go(page, u(V, R.path, 'login/lostPassword'), 'n-06-R-variant-lost-eidos');
            await page.locator('.system-form input#email').fill(`${R.tag}rd@mail.test`);
            f.lostPress = await pressSubmit(page, 'Reset Password');
            f.lostAfter = await snap(page, 'n-07-R-variant-lost-pressed-eidos');
            f.serverLog = slog.since(vfrom, {only: `/${R.path}/`}).slice(0, 20);
        } finally { fact('variant', f); await close(); }
    });

    // ================================================================ activation: the link from base, on Eidos
    if (on('activation')) await sect('activation', async () => {
        const {page, close} = await launch(app);
        const f = {link: S.activation && S.activation.link};
        try {
            if (f.link) {
                f.before = userRow(app, S.activation.username);
                f.page = await go(page, f.link, 'w-01-R-activation-link-eidos');
                await loc(page, 'Eidos activation: "Activate Account"', page.locator('.system-panel').getByRole('link', {name: 'Activate Account', exact: true}));
                const b = page.locator('.system-panel').getByRole('link', {name: 'Activate Account', exact: true}).first();
                if (await b.count()) {
                    f.href = rel(await b.getAttribute('href'));
                    await Promise.all([page.waitForLoadState('load'), b.click()]); await idle(page).catch(() => {});
                    f.after = await snap(page, 'w-02-R-activation-pressed-eidos');
                }
                f.afterRow = userRow(app, S.activation.username);
                f.again = await go(page, f.link, 'w-03-R-activation-link-again-eidos');
            }
        } finally { fact('activation', f); await close(); }
    });

    // ================================================================ loginas: the refused "Login As" on Eidos
    if (on('loginas')) await sect('loginas', async () => {
        const {page, close} = await launch(app);
        const f = {};
        try {
            f.signIn = await loginHere(page, P, R.path, `${R.tag}mgr`);
            const cap = await captureLoginAs(page, R.path, `${R.tag}y@mail.test`).catch((e) => ({error: flat(e.message, 300)}));
            f.capture = cap;
            const visited = (cap.visited && cap.visited[0]) || (S.loginAs && S.loginAs.visited && S.loginAs.visited[0]);
            if (visited) {
                const typed = visited.replace(/signInAsUser\/\d+/, `signInAsUser/${uid(app, `${R.tag}x`)}`);
                f.typed = typed;
                f.refused = await go(page, `${P}${typed}`, 'i-01-R-loginas-refused-eidos');
                const b = page.locator('.system-panel a.system-button').first();
                if (await b.count()) {
                    f.back = {text: flat(await b.innerText(), 60), href: rel(await b.getAttribute('href'))};
                    await Promise.all([page.waitForLoadState('load'), b.click()]); await idle(page).catch(() => {});
                    f.back.landed = rel(page.url());
                }
            }
            await page.goto(u(P, R.path, 'login/signOut')); await idle(page).catch(() => {});
        } finally { fact('loginas', f); await close(); }
    });

    fact('serverlog', slog.since(slogFrom, {only: `/${R.path}/`}).slice(0, 40));
});
