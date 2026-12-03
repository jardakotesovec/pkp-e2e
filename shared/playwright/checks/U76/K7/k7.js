// U76 claim check, chunk K7 — the pages Eidos has no design for and the
// plugin additions (Rule 54, A5, A6), the site's own pages under Eidos
// (Rules 55–57: the site's Plugins list, its "Theme" tab, its home page,
// login, registration and search; A47–A51, the site parts of A36 and A43),
// page structure for screen readers (Rule 58, A12, A9's two raw keys), and
// the "Side effects" section. docs/process/briefs/claim-check.md; brief
// .reports/U76/brief-cc-K7.md.
//
//   PROBE_RUN=r1 PROBE_NOTES_FEATURE=U76 PROBE_FEATURE=U76 PROBE_AGENT=ccK7 node bin/probe.js all shared/playwright/checks/U76/K7/k7.js
//   PROBE_RUN=r2 …                                   (the second run: new scratch journals, its own files)
//   PHASES=seed,deftheme,… re-runs named phases on the run's saved state.
//
// Phases: (all apps, read only) control; (OJS, in order) seed, deftheme,
// switch, eidos, sweep, site; secret (on its own scratch journal). `site` makes Eidos the SITE's theme for about a
// minute (the site's name, its privacy statement and Eidos's site options
// changed meanwhile) and puts everything back: Eidos unticked, "Default
// Theme" saved, no site name and no site privacy statement (the fresh
// install's state). Run it in one run at a time; other agents' site-level
// sign-ins fail while it lasts.
//
// Other parts it needs: ../K1/lib.js (Settings tabs, the "Theme" tab as
// data, the Plugins grid rows, the logo upload), the page object
// shared/playwright/pages/SiteSettingsPages.js (the site's "Site Name"),
// the OJS fixture profile-image-400.png, and the kit. State between
// phases: outFile('scratch.json') (`scratch-<run>-ojs.json` in
// .reports/U76/ccK7/), written by `seed` and read by every later phase.
// No other script, no other env part.
// No assertions: every screen is recorded with screen()/shot(); the
// fact-* records carry what the report cites.
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, outFile, sql, drainJobs, serverLog, rawKeys, axExposure} =
    require('../../../probe');
const L = require('../K1/lib.js');

const T = 25_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ONLY = process.env.PHASES ? process.env.PHASES.split(',') : null;
const on = (p) => !ONLY || ONLY.includes(p);
const log = (...a) => console.log('[k7]', ...a);
const flat = (s, n = 400) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
const J = (o) => JSON.stringify(o);
const rel = (u) => (u ? String(u).replace(/^https?:\/\/[^/]+/, '') : u);
const esc = (s) => String(s).replace(/'/g, "''");
const PNG = path.join(__dirname, '..', '..', '..', '..', '..', 'apps', 'ojs', 'playwright', 'fixtures', 'files', 'profile-image-400.png');
const PK = 'publicknowledge';

async function sect(name, fn) {
    try { await fn(); } catch (e) { log(`[${name} FAILED]`, flat(e.stack || e.message, 900)); }
}
const fact = (name, data) => { record(`fact-${name}`, data); log(`FACT ${name}:`, flat(J(data), 3000)); };

// ------------------------------------------------------------------ readers
/** What a public page is and offers: which theme drew it, its frame, structure, links, footer logo. */
async function pageData(page) {
    return page.evaluate(() => {
        const t = (e) => (e ? (e.innerText || '').replace(/\s+/g, ' ').trim() : null);
        const vis = (el) => !!(el && (el.offsetWidth || el.offsetHeight || el.getClientRects().length) && getComputedStyle(el).visibility !== 'hidden');
        const box = (el) => { if (!el || !vis(el)) return null; const r = el.getBoundingClientRect(); return {x: Math.round(r.x + scrollX), y: Math.round(r.y + scrollY), w: Math.round(r.width), h: Math.round(r.height)}; };
        const q = (s) => document.querySelector(s);
        const qa = (s) => [...document.querySelectorAll(s)];
        const head = q('.pkp_structure_head');
        const content = q('.pkp_structure_content');
        const brand = q('.pkp_brand_footer img, .pkp_brand_footer svg');
        const sidebar = q('.pkp_structure_sidebar');
        return {
            url: location.href.replace(/^https?:\/\/[^/]+/, ''),
            title: document.title,
            bodyClass: String(document.body.className).slice(0, 160),
            eidosHeader: !!q('header.header-desktop'),
            eidosFooter: !!q('footer.footer'),
            eidosSystem: !!q('.system-panel, .system-layout, .system-form'),
            defaultHead: !!head,
            stylesheets: qa('link[rel=stylesheet]').map((l) => (l.getAttribute('href') || '').replace(/^https?:\/\/[^/]+/, '').replace(/\?.*$/, '').slice(0, 140)),
            headStyle: head ? {box: box(head), bg: getComputedStyle(head).backgroundColor, display: getComputedStyle(head).display} : null,
            contentDisplay: content ? getComputedStyle(content).display : null,
            sidebar: sidebar ? {box: box(sidebar), text: (t(sidebar) || '').slice(0, 200)} : null,
            bodyFont: getComputedStyle(document.body).fontFamily,
            firstLinks: qa('a').filter(vis).slice(0, 14).map((a) => ({text: (t(a) || a.getAttribute('aria-label') || '').slice(0, 60), href: (a.getAttribute('href') || '').replace(/^https?:\/\/[^/]+/, ''), listStyle: a.closest('li') ? getComputedStyle(a.closest('li')).listStyleType : null})),
            linkCount: qa('a').filter(vis).length,
            brandImg: brand ? {box: box(brand), src: (brand.getAttribute('src') || '').replace(/^.*\//, ''), alt: brand.getAttribute('alt')} : null,
            bigImgs: qa('img').filter(vis).map((i) => ({src: (i.getAttribute('src') || '').replace(/^.*\//, '').slice(0, 60), alt: i.getAttribute('alt'), box: box(i)})).filter((i) => i.box && i.box.w > 150),
            text: (t(document.body) || '').slice(0, 1800),
            mainCount: qa('main, [role=main]').length,
            mainTags: qa('main, [role=main]').map((m) => `${m.tagName.toLowerCase()}${m.id ? '#' + m.id : ''}.${String(m.className).split(/\s+/)[0]}`),
            skipToMain: (() => { const el = q('#skip-to-main, #pkp_content_main, #main-content'); return el ? `${el.tagName.toLowerCase()}#${el.id}` : null; })(),
            articleEl: qa('article').length,
            h1: qa('h1').map((h) => ({text: h.textContent.replace(/\s+/g, ' ').trim().slice(0, 100), visible: vis(h), cls: String(h.className).slice(0, 60), inHeader: !!h.closest('header')})),
            h2: qa('h2').slice(0, 12).map((h) => h.textContent.replace(/\s+/g, ' ').trim().slice(0, 80)),
            foot: {
                byAuthor: t(q('#articlesBySameAuthorList')),
                bySimilarity: t(q('#articlesBySimilarityList')),
                citedBy: t(q('.crossref-cited-by')),
                citedByInDom: !!q('.crossref-cited-by'),
            },
            editLinks: qa('a').filter((a) => /^\s*Edit\s*$/.test(a.textContent)).map((a) => (a.getAttribute('href') || '').replace(/^https?:\/\/[^/]+/, '')),
            forms: qa('form').map((f) => ({action: (f.getAttribute('action') || '').replace(/^https?:\/\/[^/]+/, ''), id: f.id, cls: String(f.className).slice(0, 40),
                fields: [...f.querySelectorAll('input:not([type=hidden]), select, textarea')].map((i) => `${i.tagName.toLowerCase()}[${i.type || ''}] ${i.name}`).slice(0, 40),
                buttons: [...f.querySelectorAll('button, input[type=submit]')].map((b) => (b.textContent || b.value || '').replace(/\s+/g, ' ').trim()).slice(0, 6)})),
        };
    });
}
/** The accessibility tree's landmarks and level-1 headings, from the body's aria snapshot. */
async function struct(page) {
    const aria = await page.locator('body').ariaSnapshot({timeout: 15_000}).catch((e) => `ERR ${e.message}`);
    const lines = aria.split('\n');
    return {
        landmarks: lines.filter((l) => /^\s*- (main|banner|contentinfo|navigation|complementary|search|region)\b/.test(l)).map((l) => l.trim().slice(0, 90)),
        mainInTree: lines.some((l) => /^\s*- main\b/.test(l)),
        h1: lines.filter((l) => /\[level=1\]/.test(l)).map((l) => l.trim().slice(0, 120)),
    };
}
async function snap(page, name, extra) {
    let s;
    try { s = await screen(page); } catch (e) { s = {url: page.url(), error: flat(e.message, 200)}; }
    if (extra) s.extra = extra;
    record(name, s);
    await shot(page, name).catch(() => {});
    return s;
}
/** Open an address, record the screen, return status + page data (+ structure). */
async function go(page, url, name, {withStruct = false, extra} = {}) {
    const r = await page.goto(url).catch((e) => ({error: e.message}));
    await page.waitForLoadState('load').catch(() => {});
    await idle(page).catch(() => {});
    await snap(page, name, extra);
    const d = await pageData(page).catch((e) => ({pdError: flat(e.message, 200)}));
    if (withStruct) d.struct = await struct(page);
    d.status = r && r.status ? r.status() : (r && r.error ? flat(r.error, 120) : null);
    d.rawKeys = await rawKeys(page).catch(() => null);
    record(`${name}-data`, d);
    return d;
}
const sumBare = (d) => d && ({status: d.status, title: d.title, eidosHeader: d.eidosHeader, eidosFooter: d.eidosFooter, defaultHead: d.defaultHead, headStyle: d.headStyle,
    contentDisplay: d.contentDisplay, sidebar: !!d.sidebar, brandImg: d.brandImg, bigImgs: d.bigImgs, links: d.firstLinks && d.firstLinks.slice(0, 6).map((l) => `${l.text}${l.listStyle ? ' (' + l.listStyle + ')' : ''}`),
    sheets: d.stylesheets, font: d.bodyFont, text: flat(d.text, 300), editLinks: d.editLinks, rawKeys: d.rawKeys && d.rawKeys.length});

// ------------------------------------------------------------------ helpers
/** Fill the open site-level Register page (either theme), press its own button, return what came back. */
async function registerAtSite(vp, username, name) {
    const rf = vp.locator('.system-panel form, form#register, main form').first();
    const fill = async (n, val) => { const el = rf.locator(`[name="${n}"]`).first(); if (await el.count()) { if ((await el.evaluate((e) => e.tagName)) === 'SELECT') await el.selectOption({label: val}); else await el.fill(val); return true; } return false; };
    const filled = [];
    for (const [n, val] of [['givenName', 'Kay'], ['familyName', 'Seven'], ['affiliation', 'K7 University'], ['country', 'Canada'], ['email', `${username}@mail.test`], ['username', username], ['password', 'K7-pass-word9'], ['password2', 'K7-pass-word9']]) if (await fill(n, val)) filled.push(n);
    const siteBox = await rf.locator('input[name="privacyConsent[0]"]').count();
    const btn = rf.locator('button[type=submit], input[type=submit]').last();
    const button = flat(await btn.innerText().catch(() => ''), 40) || flat(await btn.getAttribute('value').catch(() => ''), 40);
    const posted = vp.waitForResponse((r) => r.request().method() === 'POST' && r.request().resourceType() === 'document', {timeout: 40_000}).catch(() => null);
    await btn.click();
    const rr = await posted;
    await vp.waitForLoadState('load').catch(() => {}); await idle(vp).catch(() => {});
    const sc = await snap(vp, name);
    const text = await vp.locator('body').innerText().catch(() => '');
    return {filled, siteBox, button, post: rr ? {status: rr.status(), keys: (rr.request().postData() || '').split('&').map((kv) => decodeURIComponent(kv.split('=')[0])).filter((k) => k !== 'csrfToken' && !/Group\[|privacyConsent\[[1-9]/.test(k))} : null,
        landed: rel(vp.url()), notices: sc.notices,
        errors: (await vp.locator('.system-form-error, .pkp_form_error, .cmp_notification, [role=alert], .error, .system-form-field-error, label.error').allInnerTexts().catch(() => [])).map((x) => flat(x, 160)).filter(Boolean),
        consentWords: (text.match(/.{0,80}(consent|privacy statement).{0,80}/gi) || []).map((x) => flat(x, 170)).slice(0, 4),
        userRow: sql(vp.__app, `SELECT count(*) FROM users WHERE username = '${username}'`)};
}
function setCtx(app, id, name, value, locale = '') {
    sql(app, `DELETE FROM journal_settings WHERE journal_id = ${id} AND setting_name = '${name}' AND locale = '${locale}'`);
    sql(app, `INSERT INTO journal_settings (journal_id, locale, setting_name, setting_value) VALUES (${id}, '${locale}', '${name}', '${esc(value)}')`);
}
/** Create a scratch journal from the first of [variant, spec] pairs the seed accepts. */
async function makeContext(app, specs) {
    for (const [variant, s] of specs) {
        try { const r = await app.api.createContext(s); r.variant = variant; return r; } catch (e) { log(`createContext (${variant}) refused:`, flat(e.message, 400)); }
    }
    throw new Error('every createContext variant refused');
}
/** Choose a theme on a journal's (ctx) or the site's (null) "Theme" tab and save. */
async function saveThemeChoice(page, app, ctx, label) {
    const panel = await L.openTab(page, app, ctx, 'appearance', 'theme');
    await panel.locator('.pkpFormField').first().waitFor({timeout: T});
    const before = await L.themeSelect(panel);
    if (!before.options.includes(label)) return {before, error: `no option ${label}`};
    await L.chooseTheme(panel, label);
    const save = await L.saveForm(page, panel);
    return {before: before.value, options: before.options, save};
}
/** Table fingerprints of one journal, for "Side effects". */
function fingerprint(app, id, tg) {
    const one = (q) => { try { return sql(app, q); } catch (e) { return `ERR ${flat(e.message, 100)}`; } };
    return {
        journalSettings: one(`SELECT md5(string_agg(setting_name || '|' || locale || '|' || coalesce(setting_value,''), ',' ORDER BY setting_name, locale)) FROM journal_settings WHERE journal_id = ${id} AND setting_name <> 'themePluginPath'`),
        journalSettingsRows: one(`SELECT setting_name || '|' || locale || '|' || md5(coalesce(setting_value,'')) FROM journal_settings WHERE journal_id = ${id} ORDER BY 1`).split('\n'),
        themePluginPath: one(`SELECT setting_value FROM journal_settings WHERE journal_id = ${id} AND setting_name = 'themePluginPath'`),
        pluginSettingsOther: one(`SELECT md5(string_agg(plugin_name || '|' || setting_name || '|' || coalesce(setting_value,''), ',' ORDER BY plugin_name, setting_name)) FROM plugin_settings WHERE context_id = ${id} AND plugin_name <> 'eidostheme'`),
        pluginSettingsEidos: one(`SELECT count(*) FROM plugin_settings WHERE context_id = ${id} AND plugin_name = 'eidostheme'`),
        notifications: one(`SELECT count(*) FROM notifications WHERE context_id = ${id}`),
        emailLog: one(`SELECT count(*) FROM email_log WHERE recipients LIKE '%${tg}%'`),
        eventLog: one(`SELECT count(*) FROM event_log WHERE assoc_type = 1048585 AND assoc_id IN (SELECT submission_id FROM submissions WHERE context_id = ${id})`),
        submissions: one(`SELECT md5(string_agg(submission_id || '|' || coalesce(date_last_activity::text,'') || '|' || coalesce(last_modified::text,''), ',' ORDER BY submission_id)) FROM submissions WHERE context_id = ${id}`),
        publications: one(`SELECT md5(string_agg(p.publication_id || '|' || coalesce(p.last_modified::text,''), ',' ORDER BY p.publication_id)) FROM publications p JOIN submissions s ON s.submission_id = p.submission_id WHERE s.context_id = ${id}`),
        userSettings: one(`SELECT md5(string_agg(u.user_id || '|' || us.setting_name || '|' || coalesce(us.setting_value,''), ',' ORDER BY u.user_id, us.setting_name, us.locale)) FROM user_settings us JOIN users u ON u.user_id = us.user_id WHERE u.user_id IN (SELECT user_id FROM user_user_groups uug JOIN user_groups ug ON ug.user_group_id = uug.user_group_id WHERE ug.context_id = ${id})`),
    };
}

// ------------------------------------------------------------------ the drive
forEachApp(async (app) => {
    const isOJS = app.name === 'ojs';
    const STATE = outFile('scratch.json');
    const S = fs.existsSync(STATE) ? JSON.parse(fs.readFileSync(STATE, 'utf8')) : {};
    const save = () => fs.writeFileSync(STATE, JSON.stringify(S, null, 2));
    const slog = serverLog(app); const slogFrom = slog.mark();
    const u = (p) => app.url(`/index.php/${p}`);

    // ================================================================ control (all apps, read only)
    if (on('control')) await sect('control', async () => {
        const {page, close} = await launch(app);
        const v = await launch(app);
        try {
            const out = {};
            await signIn(page, 'admin', {password: 'admin', contextPath: PK});
            await L.openPlugins(page, app, null);
            await snap(page, 'c1-site-plugins-admin');
            out.sitePlugins = await L.themeRows(page);
            const panel = await L.openTab(page, app, null, 'appearance', 'theme');
            await panel.locator('.pkpFormField').first().waitFor({timeout: T});
            await snap(page, 'c2-site-theme-admin');
            out.siteTheme = await L.themeSelect(panel);
            const h = await go(v.page, u('index/en'), 'c3-site-home-visitor', {withStruct: true});
            out.siteHome = {status: h.status, defaultHead: h.defaultHead, eidosHeader: h.eidosHeader, mainCount: h.mainCount, struct: h.struct};
            const k = await go(v.page, u(`${PK}/en`), 'c4-pk-home-visitor', {withStruct: true});
            out.pkHome = {status: k.status, defaultHead: k.defaultHead, eidosHeader: k.eidosHeader, mainCount: k.mainCount, struct: k.struct};
            const lg = await go(v.page, u(`${PK}/en/login`), 'c5-pk-login-visitor', {withStruct: true});
            out.pkLogin = {status: lg.status, mainCount: lg.mainCount, struct: lg.struct};
            fact('control', out);
        } finally { await v.close(); await close(); }
    });
    if (!isOJS) return;

    // ================================================================ seed
    if (on('seed')) await sect('seed', async () => {
        for (const k of Object.keys(S)) delete S[k];
        // P: the journal for Rule 54's pages, the plugin additions and Rule 58
        const tP = tag('u76k7p');
        const usersP = [
            {username: `${tP}mgr`, roles: ['manager'], givenName: 'Pia', familyName: 'Manager'},
            {username: `${tP}au`, roles: ['author'], givenName: 'Kelvin', familyName: 'Samename'},
            {username: `${tP}rdr`, roles: ['reader'], givenName: 'Rae', familyName: 'Reader'},
            {username: `${tP}se`, roles: ['sectionEditor'], givenName: 'Sid', familyName: 'Editor'},
            {username: `${tP}rv`, roles: ['externalReviewer'], givenName: 'Rita', familyName: 'Openreviewer'},
        ];
        const baseP = {
            tag: tP,
            context: {name: `K7 Pages ${tP}`, acronym: 'K7P', country: 'CA', description: '<p>K7 journal summary.</p>'},
            sections: [{title: 'Articles', abbrev: 'ART'}],
            categories: [{path: 'k7par', title: 'K7 Parent', children: [{path: 'k7sub', title: 'K7 Sub'}]}],
            issues: [{volume: 1, number: 1, year: 2025, published: true, datePublished: '2025-06-01'}],
            enableAnnouncements: true,
            enableLockss: true, enableClockss: true,
            orcid: {enabled: true},
            review: {defaultReviewMode: 'open', defaultReviewPublicVisibility: true},
            users: usersP,
        };
        const crossref = {enabled: true, settings: {depositorName: 'K7 Depositor', depositorEmail: 'k7dep@mail.test', username: 'k7user', password: 'k7pass', citedBy: true}};
        const pl = {eidostheme: {enabled: true}, staticpagesplugin: {enabled: true}, recommendbyauthorplugin: {enabled: true}, recommendbysimilarityplugin: {enabled: true}};
        const noCited = {...crossref, settings: {...crossref.settings}}; delete noCited.settings.citedBy;
        const rP = await makeContext(app, [
            ['full', {...baseP, enableDois: true, doiPrefix: '10.1234', registrationAgency: 'crossrefplugin', plugins: {...pl, crossrefplugin: crossref}}],
            ['noCitedBy', {...baseP, enableDois: true, doiPrefix: '10.1234', registrationAgency: 'crossrefplugin', plugins: {...pl, crossrefplugin: noCited}}],
            ['noCrossref', {...baseP, enableDois: true, doiPrefix: '10.1234', plugins: pl}],
        ]);
        S.P = {tag: tP, path: rP.path, id: rP.contextId, variant: rP.variant, categories: rP.categories};
        if (rP.variant === 'noCitedBy') {
            sql(app, `INSERT INTO plugin_settings (plugin_name, context_id, setting_name, setting_value, setting_type) VALUES ('crossrefplugin', ${rP.contextId}, 'citedBy', '1', 'bool')`);
            S.P.citedBySql = true;
        }
        save();
        // three articles by one author, two sharing keywords (similarity)
        const arts = [];
        for (let i = 0; i < 3; i++) {
            const spec = {tag: `${tP}s${i}`, context: rP.path, submitter: `${tP}au`, title: `K7 Kelp Tide Study ${['One', 'Two', 'Three'][i]}`,
                submitted: true, published: true, issue: {volume: 1, number: 1, year: 2025}, section: 'ART', datePublished: `2025-06-0${i + 1}`, keywords: ['kelp', 'tide']};
            let r;
            try { r = await app.api.createSubmission(spec); } catch (e) { log('keywords refused:', flat(e.message, 200)); delete spec.keywords; r = await app.api.createSubmission(spec); S.P.noKeywords = true; }
            arts.push({id: r.submissionId, pub: r.publicationId});
        }
        S.P.articles = arts;
        // a reviewed article with one open review made public (Cross-feature: the Default Theme never shows it)
        const rv = await app.api.createSubmission({tag: `${tP}rv`, context: rP.path, submitter: `${tP}au`, title: 'K7 Openly Reviewed Article', submitted: true, published: true,
            issue: {volume: 1, number: 1, year: 2025}, section: 'ART', datePublished: '2025-06-09', participants: [{username: `${tP}se`, role: 'sectionEditor'}],
            decisions: ['sendExternalReview'], reviewRounds: [{reviewers: [{username: `${tP}rv`, status: 'completed', recommendation: 'accept', comments: 'K7 OPEN REVIEW COMMENT TEXT.', dateCompleted: '2025-05-10'}]}]});
        S.P.reviewed = rv.submissionId;
        sql(app, `UPDATE review_assignments SET considered = 3, date_considered = date_completed + interval '1 day' WHERE submission_id = ${rv.submissionId}`);
        S.P.reviewRows = sql(app, `SELECT review_method || '|' || is_review_publicly_visible || '|' || considered FROM review_assignments WHERE submission_id = ${rv.submissionId}`);
        // a static page, and the masthead turned off (no key sets either)
        const sp = sql(app, `INSERT INTO static_pages (path, context_id) VALUES ('k7static', ${rP.contextId}) RETURNING static_page_id`).split('\n')[0];
        sql(app, `INSERT INTO static_page_settings (static_page_id, locale, setting_name, setting_value, setting_type) VALUES (${sp}, 'en', 'title', 'K7 Static Title', 'string'), (${sp}, 'en', 'content', '<p>K7 STATIC CONTENT.</p>', 'string')`);
        S.P.staticPage = sp;
        sql(app, `DELETE FROM journal_settings WHERE journal_id = ${rP.contextId} AND setting_name = 'enableEnrollmentMasthead'`);
        sql(app, `INSERT INTO journal_settings (journal_id, locale, setting_name, setting_value) VALUES (${rP.contextId}, '', 'enableEnrollmentMasthead', '0')`);
        S.P.dois = sql(app, `SELECT p.publication_id || ':' || coalesce(d.doi,'none') FROM publications p JOIN submissions s ON s.submission_id = p.submission_id LEFT JOIN dois d ON d.doi_id = p.doi_id WHERE s.context_id = ${rP.contextId}`).split('\n');
        S.P.crossrefRows = sql(app, `SELECT setting_name || '=' || setting_value FROM plugin_settings WHERE plugin_name = 'crossrefplugin' AND context_id = ${rP.contextId}`).split('\n');
        save();

        // S: a subscription journal (no logo)
        const tS = tag('u76k7s');
        const rS = await makeContext(app, [['full', {
            tag: tS,
            context: {name: `K7 Subs ${tS}`, acronym: 'K7S', country: 'CA'},
            sections: [{title: 'Articles', abbrev: 'ART'}],
            publishingMode: 'subscription',
            payments: {currency: 'USD', paymentPluginName: 'ManualPayment', manualInstructions: '<p>K7 pay by cheque.</p>'},
            subscriptionName: 'K7 Subscriptions Desk', subscriptionEmail: 'k7subs@mail.test', subscriptionMailingAddress: 'K7 Street 1',
            subscriptionTypes: [
                {name: 'K7 Individual Year', cost: 10, currency: 'USD', duration: 12, description: '<p>K7 individual type.</p>'},
                {name: 'K7 Institution Year', cost: 100, currency: 'USD', duration: 12, institutional: true},
            ],
            issues: [{volume: 2, number: 1, year: 2025, published: true, datePublished: '2025-07-01'}],
            plugins: {eidostheme: {enabled: true}},
            users: [
                {username: `${tS}mgr`, roles: ['manager'], givenName: 'Sal', familyName: 'Manager'},
                {username: `${tS}rd1`, roles: ['reader'], givenName: 'Ria', familyName: 'Oner'},
                {username: `${tS}rd2`, roles: ['reader'], givenName: 'Rob', familyName: 'Twoer'},
                {username: `${tS}au`, roles: ['author'], givenName: 'Sue', familyName: 'Author'},
            ],
        }]]);
        S.S = {tag: tS, path: rS.path, id: rS.contextId, types: rS.subscriptionTypes};
        const a = await app.api.createSubmission({tag: `${tS}s0`, context: rS.path, submitter: `${tS}au`, title: 'K7 Locked Article', submitted: true, published: true, issue: {volume: 2, number: 1, year: 2025}, section: 'ART'});
        S.S.article = a.submissionId;
        save();
        await drainJobs(app).catch((e) => log('drainJobs', e.message));

        // P's logo, on screen (Settings › Website › Appearance › Setup)
        const {page, close} = await launch(app);
        try {
            await signIn(page, `${tP}mgr`, {contextPath: PK});
            const panel = await L.openTab(page, app, rP.path, 'appearance', 'appearance-setup');
            const up = await L.uploadImage(page, panel, 'pageHeaderLogoImage', PNG, 'K7 logo alternate text', 0);
            const thumb = await L.uploadImage(page, panel, 'journalThumbnail', PNG, 'K7 thumbnail alternate text', 1);
            S.P.thumb = thumb;
            const sv = await L.saveForm(page, panel);
            await snap(page, 'sd-01-P-setup-logo-saved');
            S.P.logo = {up, save: sv};
        } finally { await close(); }
        save();
        fact('seed', S);
    });

    // ================================================================ secret: what a theme change rewrites besides the theme (Side effects)
    if (on('secret')) await sect('secret', async () => {
        const out = {};
        const tO = tag('u76k7o');
        const rO = await app.api.createContext({tag: tO, context: {name: `K7 Orcid ${tO}`, acronym: 'K7O', country: 'CA'}, orcid: {enabled: true}, plugins: {eidostheme: {enabled: true}},
            users: [{username: `${tO}mgr`, roles: ['manager'], givenName: 'Oli', familyName: 'Manager'}]});
        const rows = () => sql(app, `SELECT setting_name || '|' || locale || '|' || md5(coalesce(setting_value,'')) FROM journal_settings WHERE journal_id = ${rO.contextId} ORDER BY 1`).split('\n');
        const diff = (a, b) => ({gone: a.filter((x) => !b.includes(x)), added: b.filter((x) => !a.includes(x))});
        const {page, close} = await launch(app);
        try {
            await signIn(page, `${tO}mgr`, {contextPath: PK});
            const r0 = rows();
            out.toEidos = await saveThemeChoice(page, app, rO.path, 'Eidos').then((x) => x.save && x.save.status);
            const r1 = rows(); out.diffToEidos = diff(r0, r1);
            out.eidosAgain = await saveThemeChoice(page, app, rO.path, 'Eidos').then((x) => x.save && x.save.status);
            const r2 = rows(); out.diffEidosAgain = diff(r1, r2);
            out.toDefault = await saveThemeChoice(page, app, rO.path, 'Default Theme').then((x) => x.save && x.save.status);
            const r3 = rows(); out.diffToDefault = diff(r2, r3);
            out.defaultAgain = await saveThemeChoice(page, app, rO.path, 'Default Theme').then((x) => x.save && x.save.status);
            out.diffDefaultAgain = diff(r3, rows());
            out.secretLength = sql(app, `SELECT length(setting_value) FROM journal_settings WHERE journal_id = ${rO.contextId} AND setting_name = 'orcidClientSecret'`);
            // the ORCID tab after the changes: does it still open with its client secret?
            await page.goto(u(`${rO.path}/en/management/settings/access#orcidSettings`)); await idle(page);
            await snap(page, 'oc-01-orcid-tab-after-theme-changes-manager');
        } finally { await close(); }
        fact('secret', out);
    });

    if (!S.P) { log('no state: run the seed phase first'); return; }
    const P = S.P.path, SJ = S.S.path, art = S.P.articles[0].id;

    /** Rule 54's pages and the structure pages of P and S, as one role sees them (prefix names the theme). */
    async function readAll(th) {
        const out = {P: {}, S: {}, struct: {}};
        const v = await launch(app);
        try {
            const pg = v.page;
            // Rule 54: pages with no Eidos design (visitor)
            const bare = [
                ['static', `${P}/en/k7static`],
                ['info-readers', `${P}/en/information/readers`],
                ['info-authors', `${P}/en/information/authors`],
                ['info-librarians', `${P}/en/information/librarians`],
                ['about-system', `${P}/en/about/aboutThisPublishingSystem`],
                ['orcid-about', `${P}/en/orcid/about`],
                ['orcid-verify', `${P}/en/orcid/verify?token=k7none`],
                ['lockss', `${P}/en/gateway/lockss`],
                ['clockss', `${P}/en/gateway/clockss`],
                ['masthead-off', `${P}/en/about/editorialMasthead`],
                ['subscriptions', `${SJ}/en/about/subscriptions`],
            ];
            let i = 0;
            for (const [k, p] of bare) {
                i++;
                const d = await go(pg, u(p), `${th}-b${String(i).padStart(2, '0')}-${k}-visitor`, {withStruct: true});
                (k === 'subscriptions' ? out.S : out.P)[k] = {...sumBare(d), struct: d.struct};
            }
            // the bare page's own links: press the first link of the static page's list
            await go(pg, u(`${P}/en/k7static`), `${th}-b20-static-again-visitor`);
            const firstNav = pg.locator('#navigationPrimary a, .pkp_navigation_primary a').filter({hasText: /Archives/}).first();
            if (await firstNav.count()) {
                const txt = flat(await firstNav.innerText().catch(() => ''), 60);
                await firstNav.click().catch(() => {});
                await pg.waitForLoadState('load').catch(() => {}); await idle(pg).catch(() => {});
                await snap(pg, `${th}-b21-static-first-link-pressed-visitor`);
                out.P.staticFirstLink = {pressed: txt, landed: rel(pg.url()), eidosHeader: await pg.locator('header.header-desktop').count()};
            }
            // the article's foot: plugin additions (A6)
            const a = await go(pg, u(`${P}/en/article/view/${art}`), `${th}-a01-article-visitor`, {withStruct: true});
            out.P.article = {status: a.status, foot: a.foot, h2: a.h2, struct: a.struct, mainCount: a.mainCount, mainTags: a.mainTags, articleEl: a.articleEl, h1: a.h1, skipToMain: a.skipToMain,
                mentions: {sameAuthor: /same author/i.test(a.text), similar: /similar/i.test(a.text), citedBy: /cited by/i.test(a.text)}};
            // the openly reviewed article (Cross-feature: open peer review on the article page)
            if (S.P.reviewed) {
                const rv = await go(pg, u(`${P}/en/article/view/${S.P.reviewed}`), `${th}-a02-reviewed-article-visitor`);
                out.P.reviewed = {status: rv.status, reviewText: /K7 OPEN REVIEW COMMENT TEXT/.test(rv.text), peerReviewWords: (rv.text.match(/.{40}(Peer Review|Reviewer).{40}/g) || []).slice(0, 4), h2: rv.h2};
                if (th === 'ei') {
                    const pr = await go(pg, u(`${P}/en/article/view/${S.P.reviewed}?section=peer-review`), `${th}-a03-reviewed-article-peer-review-tab-visitor`);
                    out.P.reviewedTab = {status: pr.status, reviewText: /K7 OPEN REVIEW COMMENT TEXT/.test(pr.text) || (await pg.locator('.peer-review-content').allInnerTexts().catch(() => [])).join(' ').includes('K7 OPEN'), text: flat((pr.text.match(/Peer Review.{0,400}/) || [''])[0], 400)};
                    const trig = pg.locator('.peer-review-trigger').first();
                    if (await trig.count()) { await trig.click().catch(() => {}); await sleep(500); out.P.reviewedTab.opened = flat(await pg.locator('.peer-review-content').first().innerText().catch(() => ''), 300); await snap(pg, `${th}-a04-reviewed-article-review-opened-visitor`); }
                }
            }
            // Rule 58's pages on P (logo) and S (no logo)
            for (const [jk, j] of [['P', P], ['S', SJ]]) {
                const pages = [['home', ''], ['about', '/about'], ['login', '/login'], ['register', '/user/register'], ['lost', '/login/lostPassword'], ['archive', '/issue/archive'], ['search', '/search/search?query=kelp']];
                if (jk === 'P') pages.push(['category-sub', '/catalog/category/k7sub'], ['announcements', '/announcement']);
                if (jk === 'S') pages.push(['article', `/article/view/${S.S.article}`]);
                for (const [k, p] of pages) {
                    const d = await go(pg, u(`${j}/en${p}`), `${th}-s-${jk}-${k}-visitor`, {withStruct: true});
                    out.struct[`${jk}-${k}`] = {status: d.status, eidosHeader: d.eidosHeader, mainCount: d.mainCount, mainTags: d.mainTags, skipToMain: d.skipToMain, articleEl: d.articleEl,
                        h1: d.h1, ariaMain: d.struct.mainInTree, ariaH1: d.struct.h1, landmarks: d.struct.landmarks, rawKeys: d.rawKeys};
                    if (k === 'category-sub') out.struct[`${jk}-${k}`].parentLink = await pg.locator('a.page-category-breadcrumb-item, .page-category-breadcrumb a').evaluateAll((as) => as.map((x) => ({text: x.textContent.replace(/\s+/g, ' ').trim(), aria: x.getAttribute('aria-label'), href: (x.getAttribute('href') || '').replace(/^https?:\/\/[^/]+/, '')}))).catch(() => null);
                    if (k === 'announcements') out.struct[`${jk}-${k}`].text = flat(d.text, 600);
                }
            }
            // the journal-name heading's exposure (Rule 58: "hidden")
            await pg.goto(u(`${P}/en/about`)); await idle(pg);
            out.struct.hiddenH1 = await pg.evaluate(() => [...document.querySelectorAll('h1')].map((h) => ({text: h.textContent.trim().slice(0, 80), cls: h.className, parentCls: String(h.parentElement.className).slice(0, 60), display: getComputedStyle(h).display, visibility: getComputedStyle(h).visibility, w: h.getBoundingClientRect().width, inMobileHeader: !!h.closest('header.header-mobile')})));
            out.struct.hiddenH1ax = await axExposure(pg, 'header.header-mobile').catch(() => null);

            // signed in: the reader on S (My Subscriptions, purchase, payment page), the manager on P (Edit links)
            const rd = th === 'dt' ? `${S.S.tag}rd1` : `${S.S.tag}rd2`;
            await signIn(pg, rd, {contextPath: PK});
            const my = await go(pg, u(`${SJ}/en/user/subscriptions`), `${th}-b30-my-subscriptions-reader`, {withStruct: true});
            out.S.mySubscriptions = sumBare(my);
            const pu = await go(pg, u(`${SJ}/en/user/purchaseSubscription/individual`), `${th}-b31-purchase-individual-reader`, {withStruct: true});
            out.S.purchaseIndividual = {...sumBare(pu), forms: pu.forms};
            const pi = await go(pg, u(`${SJ}/en/user/purchaseSubscription/institutional`), `${th}-b32-purchase-institutional-reader`);
            out.S.purchaseInstitutional = {...sumBare(pi), forms: pi.forms};
            // press the individual purchase form's own button: the payment page
            await pg.goto(u(`${SJ}/en/user/purchaseSubscription/individual`)); await idle(pg);
            const f = pg.locator('form#subscriptionForm, form.cmp_form, main form, .pkp_structure_main form').first();
            if (await f.count()) {
                const btn = f.locator('button[type=submit], input[type=submit], button').last();
                const btnText = flat(await btn.innerText().catch(() => ''), 40) || flat(await btn.getAttribute('value').catch(() => ''), 40);
                const posted = pg.waitForResponse((r) => r.request().method() === 'POST' && r.request().resourceType() === 'document', {timeout: 30_000}).catch(() => null);
                await btn.click();
                const r = await posted;
                await pg.waitForLoadState('load').catch(() => {}); await idle(pg).catch(() => {});
                await snap(pg, `${th}-b33-payment-page-reader`);
                const pay = await pageData(pg);
                out.S.paymentPage = {pressed: btnText, post: r ? {status: r.status(), url: rel(r.url())} : null, landed: rel(pg.url()), ...sumBare(pay)};
                record(`${th}-b33-payment-page-reader-data`, pay);
                // the payment page's own control: "Send notification of payment"
                const send = pg.getByRole('link', {name: /Send notification of payment/}).first();
                if (await send.count()) {
                    const mgrEmail = sql(app, `SELECT email FROM users WHERE username = '${S.S.tag}mgr'`);
                    const t1 = new Date();
                    const href = rel(await send.getAttribute('href'));
                    await send.click(); await pg.waitForLoadState('load').catch(() => {}); await idle(pg).catch(() => {});
                    const sc = await snap(pg, `${th}-b34-payment-notification-sent-reader`);
                    const sd = await pageData(pg);
                    out.S.sendNotification = {href, landed: rel(pg.url()), notices: sc.notices, ...sumBare(sd),
                        mail: await app.mail.find({to: mgrEmail, since: t1, timeoutMs: 15_000}).then((m) => m.Subject).catch(() => 'none in 15 s'),
                        status: sql(app, `SELECT s.status FROM subscriptions s JOIN users u ON u.user_id = s.user_id WHERE u.username = '${rd}'`)};
                }
            }
            await signIn(pg, `${S.P.tag}mgr`, {contextPath: PK});
            for (const [k, p] of [['info-readers', '/information/readers'], ['static', '/k7static'], ['about-system', '/about/aboutThisPublishingSystem']]) {
                const d = await go(pg, u(`${P}/en${p}`), `${th}-b4-${k}-manager`);
                out.P[`${k}-manager`] = {status: d.status, eidosHeader: d.eidosHeader, defaultHead: d.defaultHead, editLinks: d.editLinks, links: d.firstLinks.slice(0, 8).map((l) => l.text)};
            }
            await signOut(pg).catch(() => {});
        } finally { await v.close(); }
        return out;
    }

    // ================================================================ deftheme: everything under the Default Theme
    if (on('deftheme')) await sect('deftheme', async () => {
        const out = await readAll('dt');
        fact('deftheme', out);
    });

    // ================================================================ switch: P and S to Eidos on screen, with Side effects measured on P
    if (on('switch')) await sect('switch', async () => {
        const out = {};
        const t0 = new Date();
        out.before = fingerprint(app, S.P.id, S.P.tag);
        const {page, close} = await launch(app);
        try {
            await signIn(page, `${S.P.tag}mgr`, {contextPath: PK});
            out.P = await saveThemeChoice(page, app, P, 'Eidos');
            await snap(page, 'sw-01-P-theme-eidos-saved');
            // an option changed and saved (Site Width → "Fixed Width" if present, else the tagline)
            let panel = await L.openTab(page, app, P, 'appearance', 'theme');
            await panel.locator('.pkpFormField').first().waitFor({timeout: T});
            out.fieldsP = L.brief(await L.formFields(panel));
            const fixed = panel.locator('input[type=radio][value="fixed"]').first();
            if (await fixed.count()) { await fixed.check(); out.optionChanged = 'siteWidth=fixed'; }
            out.optionSave = await L.saveForm(page, panel);
            await snap(page, 'sw-02-P-theme-option-saved');
            out.afterSave = fingerprint(app, S.P.id, S.P.tag);
            // read P's pages as a visitor (reading writes nothing either)
            const v = await launch(app);
            try {
                for (const p of ['', '/about', `/article/view/${art}`, '/issue/archive', '/search/search?query=kelp', '/login']) { await v.page.goto(u(`${P}/en${p}`)); await idle(v.page); }
            } finally { await v.close(); }
            out.afterReads = fingerprint(app, S.P.id, S.P.tag);
            const diff = (a, b) => ({gone: a.filter((x) => !b.includes(x)), added: b.filter((x) => !a.includes(x))});
            out.settingsDiffSave = diff(out.before.journalSettingsRows, out.afterSave.journalSettingsRows);
            out.settingsDiffReads = diff(out.afterSave.journalSettingsRows, out.afterReads.journalSettingsRows);
            // back to "Full Width" so later reads see the defaults
            panel = await L.openTab(page, app, P, 'appearance', 'theme');
            const full = panel.locator('input[type=radio][value="full"]').first();
            if (await full.count()) { await full.check(); out.optionBack = await L.saveForm(page, panel); }
            // mail: a positive control (P reader's "Reset Password") bounds the wait, then count every P user's mail since t0
            const emails = sql(app, `SELECT u.email FROM users u WHERE u.username LIKE '${S.P.tag}%'`).split('\n').filter(Boolean);
            const v2 = await launch(app);
            try {
                await v2.page.goto(u(`${PK}/en/login/lostPassword`)); await idle(v2.page);
                const rdEmail = sql(app, `SELECT email FROM users WHERE username = '${S.P.tag}rdr'`);
                await v2.page.locator('input[name="email"]').fill(rdEmail);
                await v2.page.locator('form button[type=submit], form button').last().click();
                await idle(v2.page);
                out.control = await app.mail.find({to: rdEmail, since: t0, timeoutMs: 30_000}).then((m) => ({subject: m.Subject})).catch((e) => ({error: flat(e.message, 150)}));
            } finally { await v2.close(); }
            out.mail = {};
            for (const e of emails) out.mail[e] = await app.mail.count({to: e, since: t0});
            out.mail.admin = await app.mail.count({to: sql(app, "SELECT email FROM users WHERE username = 'admin'"), since: t0});
            out.notificationsAfter = sql(app, `SELECT count(*) FROM notifications WHERE context_id = ${S.P.id} AND date_created >= '${t0.toISOString()}'`);
            out.pluginRows = sql(app, `SELECT setting_name || '=' || left(coalesce(setting_value,''), 40) FROM plugin_settings WHERE context_id = ${S.P.id} AND plugin_name = 'eidostheme' ORDER BY setting_name`).split('\n');
            // S to Eidos
            await signIn(page, `${S.S.tag}mgr`, {contextPath: PK});
            out.S = await saveThemeChoice(page, app, SJ, 'Eidos');
            await snap(page, 'sw-03-S-theme-eidos-saved');
        } finally { await close(); }
        fact('switch', out);
    });

    // ================================================================ eidos: the same reads under Eidos
    if (on('eidos')) await sect('eidos', async () => {
        const out = await readAll('ei');
        fact('eidos', out);
    });

    // ================================================================ sweep: Eidos, the narrow window's headings and the bare pages' own controls
    if (on('sweep')) await sect('sweep', async () => {
        const out = {narrow: {}, bare: {}};
        const v = await launch(app);
        const pg = v.page;
        try {
            // Rule 58 at a phone's width (390 px), where the mobile header with the hidden heading shows
            await pg.setViewportSize({width: 390, height: 844});
            for (const [k, p] of [['P-home', `${P}/en`], ['P-about', `${P}/en/about`], ['P-article', `${P}/en/article/view/${art}`], ['P-archive', `${P}/en/issue/archive`], ['P-login', `${P}/en/login`], ['S-about', `${SJ}/en/about`], ['S-home', `${SJ}/en`]]) {
                const d = await go(pg, u(p), `sw-n-${k}-narrow-visitor`, {withStruct: true});
                out.narrow[k] = {status: d.status, h1: d.h1, ariaH1: d.struct.h1, ariaMain: d.struct.mainInTree, mobileHeaderAx: await axExposure(pg, 'header.header-mobile').catch(() => null)};
            }
            await pg.setViewportSize({width: 1280, height: 900});
            // desktop again, for the same pages' AX exposure of the mobile header
            await pg.goto(u(`${P}/en/about`)); await idle(pg);
            out.desktopMobileHeaderAx = await axExposure(pg, 'header.header-mobile').catch(() => null);
            // a bare page's "Open Menu" button, pressed (visitor)
            await go(pg, u(`${P}/en/information/readers`), 'sw-b01-info-readers-before-menu-visitor');
            const om = pg.getByRole('button', {name: 'Open Menu'}).first();
            out.bare.openMenu = {count: await om.count()};
            if (out.bare.openMenu.count) {
                const before = await pg.evaluate(() => document.body.innerText.length);
                await om.click().catch((e) => { out.bare.openMenu.clickError = flat(e.message, 100); });
                await sleep(600); await idle(pg).catch(() => {});
                await snap(pg, 'sw-b02-info-readers-open-menu-pressed-visitor');
                out.bare.openMenu.after = {expanded: await om.getAttribute('aria-expanded').catch(() => null), textLenBefore: before, textLenAfter: await pg.evaluate(() => document.body.innerText.length), url: rel(pg.url())};
            }
            // the payment page's "Send notification of payment", as the second reader (S, on Eidos)
            await signIn(pg, `${S.S.tag}rd2`, {contextPath: PK});
            const my = await go(pg, u(`${SJ}/en/user/subscriptions`), 'sw-b03-my-subscriptions-rd2');
            out.bare.myText = flat(my.text, 900);
            const pay = pg.locator('a').filter({hasText: /Pay|Renew/i}).first();
            out.bare.payLink = (await pay.count()) ? {text: flat(await pay.innerText(), 40), href: rel(await pay.getAttribute('href'))} : null;
            if (out.bare.payLink) {
                await pay.click(); await pg.waitForLoadState('load').catch(() => {}); await idle(pg).catch(() => {});
                await snap(pg, 'sw-b04-payment-page-rd2');
                out.bare.paymentUrl = rel(pg.url());
                const send = pg.getByRole('link', {name: /Send notification of payment/}).or(pg.getByRole('button', {name: /Send notification of payment/})).first();
                out.bare.send = {count: await send.count()};
                if (out.bare.send.count) {
                    out.bare.send.href = rel(await send.getAttribute('href').catch(() => null));
                    const mgrEmail = sql(app, `SELECT email FROM users WHERE username = '${S.S.tag}mgr'`);
                    const t1 = new Date();
                    await send.click(); await pg.waitForLoadState('load').catch(() => {}); await idle(pg).catch(() => {});
                    const sc = await snap(pg, 'sw-b05-payment-notification-sent-rd2');
                    const sd = await pageData(pg);
                    out.bare.send.after = {url: rel(pg.url()), notices: sc.notices, title: sd.title, eidosHeader: sd.eidosHeader, defaultHead: sd.defaultHead, text: flat(sd.text, 500)};
                    out.bare.send.mail = await app.mail.find({to: mgrEmail, since: t1, timeoutMs: 15_000}).then((m) => m.Subject).catch(() => 'none in 15 s');
                    out.bare.send.subscriptionStatus = sql(app, `SELECT s.status FROM subscriptions s JOIN users u ON u.user_id = s.user_id WHERE u.username = '${S.S.tag}rd2'`);
                }
            }
            await signOut(pg).catch(() => {});
        } finally { await v.close(); }
        fact('sweep', out);
    });

    // ================================================================ site: Eidos as the site's theme, then put back
    if (on('site')) await sect('site', async () => {
        const out = {pre: {}, eidos: {}, restore: {}};
        const {page, close} = await launch(app);
        const v = await launch(app);
        const vp = v.page;
        vp.__app = app;
        const siteHome = u('index/en');
        try {
            // before: the site as it stands, and the Default Theme's site pages with a site privacy statement
            out.pre.title = sql(app, "SELECT locale || '=' || setting_value FROM site_settings WHERE setting_name = 'title'");
            out.pre.privacy = sql(app, "SELECT locale || '=' || left(setting_value, 40) FROM site_settings WHERE setting_name = 'privacyStatement'");
            out.pre.theme = sql(app, "SELECT setting_value FROM site_settings WHERE setting_name = 'themePluginPath'");
            out.pre.siteEidosRows = sql(app, "SELECT setting_name || '=' || left(coalesce(setting_value,''), 60) FROM plugin_settings WHERE plugin_name = 'eidostheme' AND context_id = 0 ORDER BY setting_name").split('\n');
            if (!S.P.thumb) {
                // a run seeded before the thumbnail was part of `seed`: give P one now (A50's other end)
                await signIn(page, `${S.P.tag}mgr`, {contextPath: PK});
                const tp = await L.openTab(page, app, P, 'appearance', 'appearance-setup');
                S.P.thumb = await L.uploadImage(page, tp, 'journalThumbnail', PNG, 'K7 thumbnail alternate text', 1);
                S.P.thumb.save = (await L.saveForm(page, tp)).status;
                save();
            }
            await signIn(page, 'admin', {password: 'admin', contextPath: PK});
            sql(app, "DELETE FROM site_settings WHERE setting_name = 'privacyStatement'");
            sql(app, "INSERT INTO site_settings (setting_name, locale, setting_value) VALUES ('privacyStatement', 'en', '<p>K7 SITE PRIVACY STATEMENT.</p>')");
            const dh = await go(vp, siteHome, 'si-01-site-home-default-visitor', {withStruct: true});
            out.pre.home = {status: dh.status, defaultHead: dh.defaultHead, text: flat(dh.text, 500), mainCount: dh.mainCount};
            out.pre.homeJournals = await vp.evaluate(() => { const ls = [...document.querySelectorAll('.journals > ul > li, .journals li')]; return {count: ls.length, first: ls.slice(0, 3).map((li) => ({text: li.innerText.replace(/\s+/g, ' ').trim().slice(0, 200), imgs: li.querySelectorAll('img').length, links: [...li.querySelectorAll('a')].map((a) => a.textContent.replace(/\s+/g, ' ').trim())})), withImg: ls.filter((li) => li.querySelector('img')).length, currentIssueLinks: ls.filter((li) => /Current Issue/.test(li.innerText)).length}; });
            const dr = await go(vp, u('index/en/user/register'), 'si-02-site-register-default-visitor');
            out.pre.register = {status: dr.status, siteConsentBox: (dr.forms[0] || {fields: []}).fields.some((f) => /privacyConsent\[0\]/.test(f)), consentText: flat((dr.text.match(/.{80}privacy statement.{80}/i) || [''])[0], 200)};
            // the Default Theme's answer to a site registration without the site consent (the control for A43's "no message")
            out.pre.regRefused = await registerAtSite(vp, tag('u76k7d'), 'si-02b-site-register-default-submitted-visitor');
            out.t = {pre: new Date().toISOString()};

            // ---- the Eidos stretch starts: tick, choose (fields read unsaved), save
            const t0 = Date.now();
            await L.openPlugins(page, app, null);
            out.eidos.rowsBefore = await L.themeRows(page);
            const wasTicked = !!(out.eidos.rowsBefore.rows || []).find((r) => r.id === 'eidostheme' && r.checked);
            out.eidos.wasTicked = wasTicked;
            if (!wasTicked) out.eidos.tick = await L.pressBox(page, 'eidostheme');
            await snap(page, 'si-03-site-plugins-eidos-ticked-admin');
            let panel = await L.openTab(page, app, null, 'appearance', 'theme');
            await panel.locator('.pkpFormField').first().waitFor({timeout: T});
            out.eidos.selectBefore = await L.themeSelect(panel);
            await L.chooseTheme(panel, 'Eidos');
            out.eidos.fieldsUnsaved = await L.formFields(panel);
            await snap(page, 'si-04-site-theme-eidos-unsaved-admin');
            out.eidos.save1 = await L.saveForm(page, panel);
            await snap(page, 'si-05-site-theme-eidos-saved-admin');

            // A47: the home page with no site name
            const ls0 = serverLog(app); const m0 = ls0.mark();
            const h0 = await go(vp, siteHome, 'si-06-site-home-eidos-noname-visitor');
            out.eidos.homeNoName = {status: h0.status, text: flat(h0.text, 300), log: ls0.since(m0, {only: /\/index\//}).map((l) => flat(l, 300)).slice(0, 6)};
            const l0 = await go(vp, u('index/en/login'), 'si-07-site-login-eidos-noname-visitor');
            out.eidos.loginNoName = {status: l0.status, eidosSystem: l0.eidosSystem, text: flat(l0.text, 200)};
            const s0 = await go(vp, u('index/en/search/search?query=Kelp'), 'si-07b-site-search-eidos-noname-visitor');
            const g0 = await go(vp, u('index/en/user/register'), 'si-07c-site-register-eidos-noname-visitor');
            const j0 = await go(vp, u(`${P}/en`), 'si-07d-journal-home-eidos-site-noname-visitor');
            out.eidos.noName = {search: s0.status, register: g0.status, journalHome: j0.status, journalHomeEidos: j0.eidosHeader, log: ls0.since(m0, {only: /\/index\/|\/u76k7/}).filter((l) => /\[5\d\d\]|Error|Exception/.test(l)).map((l) => flat(l, 220)).slice(0, 10)};
            out.t.noName = new Date().toISOString();

            // a site name, on screen (Site Setup › Settings › "Site Name")
            const {SiteSettingsPage} = require('../../../pages/SiteSettingsPages.js');
            const site = new SiteSettingsPage(page);
            await site.goto();
            const form = await site.settings();
            const siteName = `K7 Site ${S.P.tag.slice(-6)}`;
            await form.siteName('en').fill(siteName);
            const rs = await form.pressSave();
            out.eidos.siteNameSave = {status: rs.status(), name: siteName};
            await snap(page, 'si-08-site-name-saved-admin');

            // the named site's pages
            const ls1 = serverLog(app); const m1 = ls1.mark();
            const h1 = await go(vp, siteHome, 'si-09-site-home-eidos-named-visitor', {withStruct: true});
            out.eidos.homeNamed = {status: h1.status, eidosHeader: h1.eidosHeader, eidosFooter: h1.eidosFooter, title: h1.title, text: flat(h1.text, 800), h1: h1.h1, h2: h1.h2, mainCount: h1.mainCount, struct: h1.struct,
                blocks: await vp.evaluate(() => [...document.querySelectorAll('section[class*="homepage-block"]')].map((s) => s.className)), log: ls1.since(m1, {only: /\/index\//}).map((l) => flat(l, 300)).slice(0, 6)};
            const l1 = await go(vp, u('index/en/login'), 'si-10-site-login-eidos-visitor', {withStruct: true});
            out.eidos.login = {status: l1.status, eidosSystem: l1.eidosSystem, eidosHeader: l1.eidosHeader, defaultHead: l1.defaultHead, forms: l1.forms, mainCount: l1.mainCount, struct: l1.struct};
            const r1 = await go(vp, u('index/en/user/register'), 'si-11-site-register-eidos-visitor', {withStruct: true});
            out.eidos.register = {status: r1.status, eidosSystem: r1.eidosSystem, defaultHead: r1.defaultHead, forms: r1.forms, consentText: /privacy/i.test(r1.text), text: flat(r1.text, 900)};
            // register at the site level (A43): with the site's privacy statement, then without it (the control)
            await vp.goto(u('index/en/user/register')); await idle(vp);
            out.eidos.regResult = await registerAtSite(vp, tag('u76k7r'), 'si-12-site-register-eidos-submitted-visitor');
            sql(app, "DELETE FROM site_settings WHERE setting_name = 'privacyStatement'");
            await vp.goto(u('index/en/user/register')); await idle(vp);
            out.eidos.regControl = await registerAtSite(vp, tag('u76k7c'), 'si-12b-site-register-eidos-no-statement-submitted-visitor');
            out.t.register = new Date().toISOString();
            const sr = await go(vp, u('index/en/search/search?query=Kelp'), 'si-13-site-search-eidos-visitor');
            out.eidos.search = {status: sr.status, text: flat(sr.text, 300), forms: sr.forms};

            // Rule 57: the site's "Homepage Blocks" and options; tick "List of Journals", change browse/share, save
            panel = await L.openTab(page, app, null, 'appearance', 'theme');
            await panel.locator('.pkpFormField').first().waitFor({timeout: T});
            const ff = await L.formFields(panel);
            out.eidos.fieldsSaved = L.brief(ff);
            const hb = (ff.fields || []).find((f) => /Homepage Blocks/.test(f.label || ''));
            out.eidos.homepageBlocks = hb ? hb.options.map((o) => `${o.checked ? '[x]' : '[ ]'} ${flat(o.label, 60).replace(/ Increase position.*$/, '')} (${o.value})`) : null;
            const ctxOpt = hb && hb.options.find((o) => /^List of Journals/.test(o.label || ''));
            if (ctxOpt) { await panel.locator(`input[value="${ctxOpt.value}"]`).first().check(); out.eidos.ticked = ctxOpt.value; }
            const share = (ff.fields || []).find((f) => /Social Share/.test(f.label || ''));
            out.eidos.shareBefore = share ? share.options.filter((o) => o.checked).map((o) => o.value) : null;
            if (share) for (const o of share.options.filter((x) => x.checked)) await panel.locator(`input[value="${o.value}"]`).first().uncheck().catch(() => {});
            const browse = (ff.fields || []).find((f) => /Browse By Category - Title/.test(f.label || ''));
            const browseBox = browse && browse.texts.find((x) => x.visible);
            out.eidos.browseBefore = browseBox ? browseBox.value : null;
            if (browseBox) await panel.locator(`[id="${browseBox.id}"]`).fill('K7 BROWSE TITLE');
            out.eidos.save2 = await L.saveForm(page, panel);
            await snap(page, 'si-14-site-theme-journals-ticked-admin');
            const h2 = await go(vp, siteHome, 'si-15-site-home-eidos-journals-visitor');
            out.eidos.homeJournals = await vp.evaluate(() => {
                const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
                const b = document.querySelector('section[class*="homepage-block-contexts"], section[class*="contexts"]');
                if (!b) return {block: null, blocks: [...document.querySelectorAll('section[class*="homepage-block"]')].map((s) => s.className)};
                const items = [...b.querySelectorAll('li, article, .context-summary')];
                return {cls: b.className, heading: t(b.querySelector('h2, h3')), intro: t(b.querySelector('p, .homepage-block-description')),
                    introLinks: [...b.querySelectorAll('p a, .homepage-block-description a')].map((a) => ({text: t(a), href: a.getAttribute('href')})),
                    count: items.length, first: items.slice(0, 3).map((li) => ({text: t(li).slice(0, 250), imgs: li.querySelectorAll('img').length, links: [...li.querySelectorAll('a')].map((a) => `${t(a)} -> ${(a.getAttribute('href') || '').replace(/^https?:\/\/[^/]+/, '')}`)})),
                    withImg: items.filter((li) => li.querySelector('img')).length, currentIssue: items.filter((li) => /Current Issue/i.test(li.innerText)).length,
                    disabledJournalShown: /disabled/i.test(b.innerText)};
            });
            out.eidos.homeJournals.status = h2.status;
            out.eidos.homeJournals.blockText = flat(await vp.locator('section.homepage-block-contexts').first().innerText().catch(() => ''), 400);
            out.eidos.homeJournals.blockIntroHtml = flat(await vp.locator('section.homepage-block-contexts').first().evaluate((b) => { const c = b.cloneNode(true); c.querySelectorAll('ul, ol').forEach((x) => x.remove()); return c.innerHTML; }).catch(() => ''), 900);
            out.eidos.homeJournals.disabledShown = sql(app, "SELECT s.setting_value FROM journals j JOIN journal_settings s ON s.journal_id = j.journal_id AND s.setting_name = 'name' AND s.locale = 'en' WHERE j.enabled = 0").split('\n').filter(Boolean).map((n) => ({name: n, shown: h2.text.includes(n)}));
            out.eidos.homeJournals.thumbP = await vp.locator('section.homepage-block-contexts li, section.homepage-block-contexts article').filter({hasText: `K7 Pages ${S.P.tag}`}).first().evaluate((li) => ({imgs: li.querySelectorAll('img').length, text: li.innerText.replace(/\s+/g, ' ').trim().slice(0, 200)})).catch(() => null);
            out.t.journals = new Date().toISOString();
            out.eidos.homeJournals.browseTitleShown = /K7 BROWSE TITLE/.test(h2.text);
            out.eidos.homeJournals.shareShown = await vp.locator('.share-links, .article-sidebar-share-button').count();
            out.eidos.enabledJournals = sql(app, 'SELECT count(*) FROM journals WHERE enabled = 1');
            // press "search all journals"
            const sl = vp.locator('section[class*="contexts"] a').filter({hasText: /search all journals/i}).first();
            if (await sl.count()) {
                out.eidos.searchAllHref = await sl.getAttribute('href');
                const nav = vp.waitForNavigation({timeout: 15_000}).catch(() => null);
                await sl.click().catch((e) => { out.eidos.searchAllClickError = flat(e.message, 120); });
                const nr = await nav;
                await idle(vp).catch(() => {});
                await snap(vp, 'si-16-site-search-all-pressed-visitor');
                out.eidos.searchAllPressed = {status: nr ? nr.status() : null, landed: rel(vp.url()), text: flat(await vp.locator('body').innerText().catch(() => ''), 300)};
            }
            const sr2 = await go(vp, u('index/en/search/search'), 'si-17-site-search-empty-eidos-visitor');
            out.eidos.searchEmpty = {status: sr2.status, browseTitleShown: /K7 BROWSE TITLE/.test(sr2.text)};
            // every block ticked: what the site's home page then shows
            panel = await L.openTab(page, app, null, 'appearance', 'theme');
            await panel.locator('.pkpFormField').first().waitFor({timeout: T});
            for (const o of (hb ? hb.options : [])) await panel.locator(`input[value="${o.value}"]`).first().check().catch(() => {});
            out.eidos.saveAll = await L.saveForm(page, panel);
            out.t.allTicked = new Date().toISOString();
            const ha = await go(vp, siteHome, 'si-17b-site-home-eidos-all-blocks-visitor');
            out.eidos.homeAll = {status: ha.status, blocks: await vp.evaluate(() => [...document.querySelectorAll('section[class*="homepage-block"]')].map((x) => `${x.className.replace('homepage-block ', '')}: ${x.innerText.replace(/\s+/g, ' ').trim().slice(0, 120)}`)), crashText: flat(ha.text, 200)};

            // leave the site's "Theme" tab with a change unsaved
            panel = await L.openTab(page, app, null, 'appearance', 'theme');
            await panel.locator('.pkpFormField').first().waitFor({timeout: T});
            const dlg = [];
            const onDlg = async (d) => { dlg.push({type: d.type(), message: d.message()}); await d.accept().catch(() => {}); };
            page.on('dialog', onDlg);
            const tl = (await L.formFields(panel)).fields.find((f) => /^Tagline/.test(f.label || ''));
            const tlBox = tl && tl.texts.find((x) => x.visible);
            if (tlBox) await panel.locator(`[id="${tlBox.id}"]`).fill('K7 unsaved tagline');
            await page.locator('#setup-button, [role=tab]').filter({hasText: /^\s*Setup\s*$/}).first().click().catch(() => {});
            await idle(page); await sleep(500);
            await snap(page, 'si-18-site-theme-left-to-setup-admin');
            await page.locator('#theme-button').first().click().catch(() => {});
            await idle(page); await sleep(500);
            const tl2 = tlBox ? await panel.locator(`[id="${tlBox.id}"]`).inputValue().catch(() => null) : null;
            await page.goto(u('index/en/admin')); await idle(page);
            await snap(page, 'si-19-site-theme-left-by-address-admin');
            page.off('dialog', onDlg);
            out.eidos.leave = {typed: !!tlBox, afterTabSwitch: tl2, dialogs: dlg};
            panel = await L.openTab(page, app, null, 'appearance', 'theme');
            out.eidos.taglineAfterLeave = tlBox ? await panel.locator(`[id="${tlBox.id}"]`).inputValue().catch(() => null) : null;

            // ---- restore: options back, Default Theme, Eidos unticked, no name, no privacy statement
            const ff2 = await L.formFields(panel);
            const hb2 = ff2.fields.find((f) => /Homepage Blocks/.test(f.label || ''));
            for (const o of (hb ? hb.options.filter((x) => !x.checked) : [])) await panel.locator(`input[value="${o.value}"]`).first().uncheck().catch(() => {});
            for (const val of out.eidos.shareBefore || []) await panel.locator(`input[value="${val}"]`).first().check().catch(() => {});
            if (browseBox) await panel.locator(`[id="${browseBox.id}"]`).fill(out.eidos.browseBefore || '');
            out.restore.options = await L.saveForm(page, panel);
            out.restore.theme = await saveThemeChoice(page, app, null, 'Default Theme');
            await L.openPlugins(page, app, null);
            if (!wasTicked) out.restore.untick = await L.pressBox(page, 'eidostheme');
            out.restore.rows = await L.themeRows(page);
            out.stretchSeconds = Math.round((Date.now() - t0) / 1000);
            out.t.restored = new Date().toISOString();
            sql(app, "DELETE FROM site_settings WHERE setting_name = 'privacyStatement'");
            if (!out.pre.title) sql(app, "DELETE FROM site_settings WHERE setting_name = 'title'");
            out.restore.siteRows = sql(app, "SELECT setting_name || ':' || locale || '=' || left(setting_value, 30) FROM site_settings WHERE setting_name IN ('title', 'privacyStatement', 'themePluginPath')");
            const hb3 = await go(vp, siteHome, 'si-20-site-home-restored-visitor');
            out.restore.home = {status: hb3.status, defaultHead: hb3.defaultHead, eidosHeader: hb3.eidosHeader, title: hb3.title};
        } finally {
            // never leave the site on Eidos
            const th = sql(app, "SELECT setting_value FROM site_settings WHERE setting_name = 'themePluginPath'");
            if (th !== 'default') { log('site theme still', th, '- putting it back'); await saveThemeChoice(page, app, null, 'Default Theme').catch((e) => log('restore failed', e.message)); }
            await v.close(); await close();
        }
        fact('site', out);
    });

    record('zz-serverlog', {lines: slog.since(slogFrom, {only: /\/u76k7|\/index\//}).filter((l) => !/plugin-gallery|PluginGallery/.test(l)).map((l) => flat(l, 400)).slice(0, 80)});
});
