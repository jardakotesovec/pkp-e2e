// U76 claim check, chunk K5 — Eidos's search page, a category's page, the
// announcements, and the About pages ("About the Journal", "Privacy
// Statement", a navigation menu's custom page, "Submissions", "Contact",
// "Editorial Masthead", "Editorial History"): spec lines 430–500 (Rules
// 39–46), register A10, A35–A41 (and A9's announcements key, line 456).
// docs/process/briefs/claim-check.md; brief .reports/U76/brief-cc-K5.md.
//
// One process, all three apps; OJS does the drive, OMP and OPS get the
// read-only control (`control`: the same public addresses on
// `publicknowledge`, which has no Eidos there).
//
//   PROBE_RUN=r1 PROBE_NOTES_FEATURE=U76 PROBE_FEATURE=U76 PROBE_AGENT=ccK5 node bin/probe.js all shared/playwright/checks/U76/K5/k5.js
//   PROBE_RUN=r2 …                                  (the second run: new scratch journals, its own files)
//   PHASES=seed,deftheme,… re-runs named phases on the run's saved state.
//
// Other parts it needs: ../K1/lib.js (the site Plugins grid and "Theme"
// tab helpers, for `site`), shared/playwright/pages/CategoriesPages.js (the
// category window, for the picture and description in `seed`), the OJS
// fixture profile-image-400.png, and the kit. State between phases:
// outFile('scratch.json') (`scratch-<run>-ojs.json` in .reports/U76/ccK5/),
// written by `seed` and read by every later phase. No other script.
//
// Phases (OJS, in order): seed, deftheme, switch, search, category, ann,
//   about, submissions, masthead, edit, extra, site; (all apps) control.
// `site` saves Eidos as the SITE's theme for the few seconds of one read
// (A36) and puts the site back as it found it (theme and Plugins tick).
// No assertions: every screen is recorded with screen()/shot(); the console
// lines and the fact-* records carry what the report cites.
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, outFile, sql, drainJobs, serverLog, axExposure, rawKeys} =
    require('../../../probe');

const T = 20_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ONLY = process.env.PHASES ? process.env.PHASES.split(',') : null;
const on = (p) => !ONLY || ONLY.includes(p);
const log = (...a) => console.log('[k5]', ...a);
const flat = (s, n = 400) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
const J = (o) => JSON.stringify(o);
const FILES = path.join(__dirname, '..', '..', '..', '..', '..', 'apps', 'ojs', 'playwright', 'fixtures', 'files');
const ORCID = 'https://orcid.org/0000-0002-1825-0097';
const WORD = 'Kelpforest';
const NOWORD = 'Zyxwvutnomatch';

async function sect(name, fn) {
    try { await fn(); } catch (e) { log(`[${name} FAILED]`, flat(e.stack || e.message, 900)); }
}
async function snap(page, name, extra) {
    let s;
    try { s = await screen(page); } catch (e) { s = {url: page.url(), error: flat(e.message, 200)}; }
    if (extra) s.extra = extra;
    record(name, s);
    await shot(page, name).catch(() => {});
    return s;
}
const fact = (name, data) => { record(`fact-${name}`, data); log(`FACT ${name}:`, flat(J(data), 4000)); };
const esc = (s) => String(s).replace(/'/g, "''");

// ------------------------------------------------------------------ public-page readers
/** The page as data: title, headings, main text, links, images, notices, forms, edit links, pagination. */
async function pageData(page) {
    return page.evaluate(() => {
        const t = (e) => (e ? (e.innerText || '').replace(/\s+/g, ' ').trim() : null);
        const main = document.querySelector('main') || document.body;
        const vis = (el) => !!(el && (el.offsetWidth || el.offsetHeight || el.getClientRects().length));
        return {
            url: location.href.replace(/^https?:\/\/[^/]+/, ''),
            title: document.title,
            eidos: !!document.querySelector('header.header-desktop, .header-utility-menu'),
            defaultTheme: !!document.querySelector('.pkp_structure_head'),
            mainClass: main.className ? String(main.className).replace(/\s+/g, ' ').trim() : null,
            headings: [...main.querySelectorAll('h1, h2, h3')].map((h) => `${h.tagName}${vis(h) ? '' : '(hidden)'}: ${t(h) || h.textContent.trim()}`),
            text: t(main).slice(0, 3000),
            links: [...main.querySelectorAll('a')].map((a) => ({text: t(a) || a.textContent.replace(/\s+/g, ' ').trim(), href: (a.getAttribute('href') || '').replace(/^https?:\/\/[^/]+/, ''), aria: a.getAttribute('aria-label'), cls: String(a.className).slice(0, 60)})).slice(0, 60),
            imgs: [...main.querySelectorAll('img')].map((i) => ({src: (i.getAttribute('src') || '').replace(/^https?:\/\/[^/]+/, ''), alt: i.hasAttribute('alt') ? i.getAttribute('alt') : '(no alt)', inLink: i.closest('a') ? (i.closest('a').getAttribute('href') || '').replace(/^https?:\/\/[^/]+/, '') : null, natural: i.naturalWidth})),
            notices: [...main.querySelectorAll('.notice, [class*="notice"]')].map(t).filter(Boolean),
            editLinks: [...document.querySelectorAll('a')].filter((a) => /^\s*Edit\s*$/.test(a.textContent) || /management\/settings/.test(a.getAttribute('href') || '')).map((a) => ({text: t(a), href: (a.getAttribute('href') || '').replace(/^https?:\/\/[^/]+/, '')})),
            pagination: [...document.querySelectorAll('nav.pagination a, nav.pagination span, .cmp_pagination a, .cmp_pagination span')].map((a) => ({tag: a.tagName, text: t(a), aria: a.getAttribute('aria-label'), href: (a.getAttribute('href') || '').replace(/^https?:\/\/[^/]+/, ''), current: a.getAttribute('aria-current')})),
            metaDescription: (document.querySelector('meta[name="description"]') || {}).content || null,
        };
    });
}
/** The search form as data (Eidos and the Default Theme). */
async function searchForm(page) {
    return page.evaluate(() => {
        const t = (e) => (e ? (e.textContent || '').replace(/\s+/g, ' ').trim() : null);
        const f = document.querySelector('form.search-form, form.cmp_form, form#searchForm, main form');
        if (!f) return {noForm: true};
        return {
            action: (f.getAttribute('action') || '').replace(/^https?:\/\/[^/]+/, ''),
            inputs: [...f.querySelectorAll('input:not([type=hidden]), select, textarea')].map((i) => ({tag: i.tagName, type: i.type, name: i.name, id: i.id, placeholder: i.getAttribute('placeholder'), value: i.value,
                label: i.labels && i.labels[0] ? t(i.labels[0]) : null, options: i.tagName === 'SELECT' ? [...i.options].slice(0, 4).map((o) => o.text).concat(i.options.length > 4 ? [`…(${i.options.length})`] : []) : undefined})),
            legends: [...f.querySelectorAll('legend')].map(t),
            buttons: [...f.querySelectorAll('button, input[type=submit]')].map((b) => t(b) || b.value),
        };
    });
}
/** The masthead / history people as data. */
async function mastheadData(page) {
    return page.evaluate(() => {
        const t = (e) => (e ? (e.innerText || '').replace(/\s+/g, ' ').trim() : null);
        const main = document.querySelector('main') || document.body;
        const out = [];
        for (const el of main.querySelectorAll('h2, h3, p, li')) {
            if (el.tagName === 'LI') {
                const a = el.querySelector('a.orcid-link, a[href*="orcid"]');
                const svg = a ? a.querySelector('svg, img') : null;
                out.push({li: t(el), name: t(el.querySelector('.masthead-user-name, .name')),
                    date: t(el.querySelector('.masthead-user-date-start, .date_start')),
                    affiliation: t(el.querySelector('.masthead-user-affiliation, .affiliation')),
                    orcid: a ? {href: a.getAttribute('href'), aria: a.getAttribute('aria-label'), icon: svg ? svg.outerHTML.replace(/\s+/g, ' ').slice(0, 160) : null, iconLen: svg ? svg.outerHTML.length : 0, inner: a.innerHTML.trim().length} : null});
            } else if (!el.closest('li')) out.push({[el.tagName]: t(el)});
        }
        return out;
    });
}

// ------------------------------------------------------------------ settings screens
async function openWebsite(page, app, p, top, side) {
    await page.goto(app.url(`/index.php/${p}/en/management/settings/website`));
    await idle(page);
    const tb = page.locator(`#${top}-button`).first();
    await tb.waitFor({timeout: T});
    if ((await tb.getAttribute('aria-selected')) !== 'true') { await tb.click(); await idle(page); }
    if (side) {
        const panelTop = page.locator(`[role="tabpanel"]#${top}`).first();
        const sb = panelTop.getByRole('tab', {name: side, exact: true}).first();
        await sb.waitFor({timeout: T});
        if ((await sb.getAttribute('aria-selected')) !== 'true') { await sb.click(); await idle(page); }
    }
    await sleep(500);
}
async function openTheme(page, app, p) {
    await openWebsite(page, app, p, 'appearance', 'Theme');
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

// ------------------------------------------------------------------ scratch journals
async function makeContext(app, spec) {
    let res;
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
const uid = (app, username) => sql(app, `SELECT user_id FROM users WHERE username = '${username}'`);

// ------------------------------------------------------------------ the drive
forEachApp(async (app) => {
    const isOJS = app.name === 'ojs';
    const STATE = outFile('scratch.json');
    const S = fs.existsSync(STATE) ? JSON.parse(fs.readFileSync(STATE, 'utf8')) : {};
    const save = () => fs.writeFileSync(STATE, JSON.stringify(S, null, 2));
    const slog = serverLog(app); const slogFrom = slog.mark();

    // ================================================================ control (all apps, read only)
    if (on('control')) await sect('control', async () => {
        const {page, close} = await launch(app);
        try {
            const out = {};
            for (const [k, p] of [['search', `search/search?query=${WORD}`], ['announcement', 'announcement'], ['about', 'about'], ['submissions', 'about/submissions'], ['contact', 'about/contact'], ['masthead', 'about/editorialMasthead'], ['history', 'about/editorialHistory']]) {
                const r = await page.goto(app.url(`/index.php/${app.contextPath}/en/${p}`));
                await idle(page);
                await snap(page, `ctl-${k}-pk-visitor`);
                const d = await pageData(page);
                out[k] = {status: r ? r.status() : null, url: d.url, title: d.title, eidos: d.eidos, defaultTheme: d.defaultTheme, h: d.headings.slice(0, 3)};
            }
            fact('control', out);
        } finally { await close(); }
    });
    if (!isOJS) return;

    // ================================================================ seed
    if (on('seed')) await sect('seed', async () => {
        for (const k of Object.keys(S)) delete S[k];
        // M: the main journal
        const tM = tag('u76k5m');
        const rM = await makeContext(app, {
            tag: tM,
            context: {name: `K5 Main ${tM}`, acronym: 'K5M', country: 'CA', description: '<p>K5 journal summary.</p>'},
            sections: [{title: 'Articles', abbrev: 'ART'}, {title: 'Reviews', abbrev: 'REV'}],
            categories: [{path: 'k5par', title: 'K5 Parent', children: [{path: 'k5sub', title: 'K5 Sub'}]}, {path: 'k5empty', title: 'K5 Empty'}],
            itemsPerPage: 2,
            issues: [{volume: 1, number: 1, year: 2025, published: true, datePublished: '2025-06-01'}],
            enableAnnouncements: true, announcementsIntroduction: '<p>K5 announcements introduction.</p>',
            announcements: [
                {title: 'K5 Full Announcement', descriptionShort: '<p>K5 short of the full one.</p>', description: '<p>K5 FULL BODY text.</p>'},
                {title: 'K5 Short Only', descriptionShort: '<p>K5 SHORT ONLY text.</p>'},
            ],
            copyrightNotice: '<p>K5 copyright notice.</p>',
            enableEnrollmentMastheadReviewers: true,
            users: [
                {username: `${tM}mgr`, roles: ['manager'], givenName: 'Mona', familyName: 'Manager'},
                {username: `${tM}rdr`, roles: ['reader'], givenName: 'Rex', familyName: 'Reader'},
                {username: `${tM}au`, roles: ['author'], givenName: 'Ada', familyName: 'Author'},
                {username: `${tM}ed`, roles: ['editor'], givenName: 'Edda', familyName: 'Verified', affiliation: 'K5 Editor University', orcid: ORCID, orcidIsVerified: true},
                {username: `${tM}eb`, roles: ['editorialBoardMember'], givenName: 'Bo', familyName: 'Noorcid', affiliation: 'K5 Board Institute'},
                {username: `${tM}pb`, roles: ['reader'], givenName: 'Paula', familyName: 'Pastboard', affiliation: 'K5 Past Institute', pastRoles: [{role: 'editorialBoardMember', dateStart: '2023-02-01', dateEnd: '2025-06-30'}]},
                {username: `${tM}rv`, roles: ['externalReviewer'], givenName: 'Rita', familyName: 'Reviewer', affiliation: 'K5 Reviewer College'},
            ],
        });
        S.M = {tag: tM, path: rM.path, id: rM.contextId, eidosSeeded: rM.eidosSeeded, categories: rM.categories, announcements: rM.announcements, issues: rM.issues};
        // V: a reviewer with a verified iD (A37)
        const tV = tag('u76k5v');
        const rV = await makeContext(app, {
            tag: tV, context: {name: `K5 Verified ${tV}`, acronym: 'K5V', country: 'CA'},
            enableEnrollmentMastheadReviewers: true,
            users: [
                {username: `${tV}mgr`, roles: ['manager'], givenName: 'Vera', familyName: 'Manager'},
                {username: `${tV}au`, roles: ['author'], givenName: 'Vic', familyName: 'Author'},
                {username: `${tV}rv`, roles: ['externalReviewer'], givenName: 'Ola', familyName: 'Orcidreviewer', orcid: 'https://orcid.org/0000-0001-5109-3700', orcidIsVerified: true},
            ],
        });
        S.V = {tag: tV, path: rV.path, id: rV.contextId, eidosSeeded: rV.eidosSeeded};
        // E: announcements on with none; the "Submissions" variants
        const tE = tag('u76k5e');
        const rE = await makeContext(app, {
            tag: tE, context: {name: `K5 Empty ${tE}`, acronym: 'K5E', country: 'CA'},
            enableAnnouncements: true,
            users: [
                {username: `${tE}mgr`, roles: ['manager'], givenName: 'Erin', familyName: 'Manager'},
                {username: `${tE}rdr`, roles: ['reader'], givenName: 'Eli', familyName: 'Reader'},
                {username: `${tE}au`, roles: ['author'], givenName: 'Eve', familyName: 'Author'},
                {username: `${tE}se`, roles: ['sectionEditor'], givenName: 'Sam', familyName: 'Sectioneditor'},
            ],
        });
        S.E = {tag: tE, path: rE.path, id: rE.contextId, eidosSeeded: rE.eidosSeeded};
        save();

        // M's articles: five with the word, three in k5par, one in k5sub
        const issueM = {volume: 1, number: 1, year: 2025};
        const arts = [];
        const names = ['One', 'Two', 'Three', 'Four', 'Five'];
        for (let i = 0; i < 5; i++) {
            const cats = i < 3 ? ['k5par'] : (i === 3 ? ['k5sub'] : []);
            arts.push(await app.api.createSubmission({tag: `${tM}s${i}`, context: rM.path, submitter: `${tM}au`, title: `${WORD} Study ${names[i]}`,
                submitted: true, published: true, issue: issueM, section: 'ART', categories: cats, datePublished: `2025-06-0${i + 1}`}));
        }
        S.M.articles = arts.map((a) => ({id: a.submissionId, pub: a.publicationId}));
        // last year's completed reviews (M: reviewer without an iD; V: with a verified one)
        const rvM = await app.api.createSubmission({tag: `${tM}r`, context: rM.path, submitter: `${tM}au`, title: 'K5 Reviewed Manuscript', submitted: true,
            decisions: ['sendExternalReview'], reviewRounds: [{reviewers: [{username: `${tM}rv`, status: 'completed', dateCompleted: '2025-05-10'}]}]});
        const rvV = await app.api.createSubmission({tag: `${tV}r`, context: rV.path, submitter: `${tV}au`, title: 'K5 V Reviewed Manuscript', submitted: true,
            decisions: ['sendExternalReview'], reviewRounds: [{reviewers: [{username: `${tV}rv`, status: 'completed', dateCompleted: '2025-05-10'}]}]});
        S.M.reviewed = rvM.submissionId; S.V.reviewed = rvV.submissionId;
        save();

        // what no key sets: the editor's role started in 2024; About texts; contact; history; a section policy; a custom page
        const edId = uid(app, `${tM}ed`);
        sql(app, `UPDATE user_user_groups SET date_start = '2024-03-01 00:00:00' WHERE user_id = ${edId} AND date_end IS NULL`);
        setCtx(app, rM.contextId, 'about', '<p>K5 ABOUT TEXT.</p>', 'en');
        setCtx(app, rM.contextId, 'mailingAddress', 'K5 Street 1\nK5 City');
        setCtx(app, rM.contextId, 'contactName', 'K5 Principal');
        setCtx(app, rM.contextId, 'contactAffiliation', 'K5 Contact Affiliation', 'en');
        setCtx(app, rM.contextId, 'contactPhone', '+1 555 0100');
        setCtx(app, rM.contextId, 'contactEmail', 'k5principal@mail.test');
        setCtx(app, rM.contextId, 'supportName', 'K5 Support');
        setCtx(app, rM.contextId, 'supportPhone', '+1 555 0199');
        setCtx(app, rM.contextId, 'supportEmail', 'k5support@mail.test');
        setCtx(app, rM.contextId, 'editorialHistory', '<p>K5 EDITORIAL HISTORY TEXT.</p>', 'en');
        sql(app, `DELETE FROM section_settings WHERE setting_name = 'policy' AND section_id IN (SELECT section_id FROM sections WHERE journal_id = ${rM.contextId})`);
        sql(app, `INSERT INTO section_settings (section_id, locale, setting_name, setting_value) SELECT s.section_id, 'en', 'policy', '<p>K5 policy of ' || ss.setting_value || '.</p>' FROM sections s JOIN section_settings ss ON ss.section_id = s.section_id AND ss.setting_name = 'abbrev' AND ss.locale = 'en' WHERE s.journal_id = ${rM.contextId}`);
        const nmi = sql(app, `INSERT INTO navigation_menu_items (context_id, path, type) VALUES (${rM.contextId}, 'k5custom', 'NMI_TYPE_CUSTOM') RETURNING navigation_menu_item_id`).split('\n')[0];
        sql(app, `INSERT INTO navigation_menu_item_settings (navigation_menu_item_id, locale, setting_name, setting_value, setting_type) VALUES (${nmi}, 'en', 'title', 'K5 Custom Page', 'string'), (${nmi}, 'en', 'content', '<p>K5 CUSTOM CONTENT.</p>', 'string')`);
        S.M.nmi = nmi;
        save();
        await drainJobs(app).catch((e) => log('drainJobs', e.message));

        // the parent category's description and picture, on screen (no key sets them)
        const {page, close} = await launch(app);
        try {
            const {CategoriesTab} = require('../../../pages/CategoriesPages.js');
            await signIn(page, `${tM}mgr`);
            const tab = new CategoriesTab(page, rM.path, {locale: 'en'});
            await tab.goto();
            const win = await tab.openEdit('K5 Parent');
            await win.uploadCover(path.join(FILES, 'profile-image-400.png'));
            await win.altTextBox().fill('K5 parent picture');
            await win.typeDescription('K5 PARENT DESCRIPTION.');
            const r = await win.save();
            await idle(page); await sleep(800);
            S.M.catSave = r.status();
            await snap(page, 'sd-01-M-categories-after-save');
            save();
        } finally { await close(); }
        log('seed state', J({M: S.M.path, V: S.V.path, E: S.E.path, catSave: S.M.catSave, eidos: [S.M.eidosSeeded, S.V.eidosSeeded, S.E.eidosSeeded]}));
        note(`K5 ${process.env.PROBE_RUN || ''}: scratch journals M ${S.M.path} (Eidos; 5 "${WORD}" articles, itemsPerPage 2, categories k5par(+picture, description)/k5sub/k5empty, two announcements, contact set, editor from 2024 with verified iD, board member without, past board member 2023–2025, reviewer without iD completed 2025), V ${S.V.path} (reviewer with verified iD completed 2025), E ${S.E.path} (announcements on, none; the Submissions variants)`);
    });
    const M = S.M, V = S.V, E = S.E;
    if (!M) { log('no state: run the seed phase first'); return; }

    const {page, close} = await launch(app);
    const dialogs = [];
    page.on('dialog', async (d) => { dialogs.push({type: d.type(), message: d.message(), url: page.url(), at: Date.now()}); await d.accept().catch(() => {}); });
    const asUser = async (u) => { await signIn(page, u); await idle(page); };
    const visitor = async () => { await signOut(page).catch(() => {}); };
    const go = async (C, p) => { const r = await page.goto(app.url(`/index.php/${C.path}/en/${p}`)).catch((e) => ({status: () => `failed ${flat(e.message, 80)}`})); await idle(page); return r ? r.status() : null; };
    const read = async (C, p, name) => { const st = await go(C, p); await snap(page, name); const d = await pageData(page); return {status: st, ...d}; };
    try {
        // ============================================================ deftheme: M and V on the Default Theme (A35, A38, A39, A41 comparisons)
        if (on('deftheme')) await sect('deftheme', async () => {
            await visitor();
            const out = {};
            const ann = (M.announcements || [])[0];
            out.ann = await read(M, `announcement/view/${ann && ann.id}`, 'dt-01-M-announcement-default-visitor');
            out.annList = await read(M, 'announcement', 'dt-02-M-announcements-default-visitor');
            out.masthead = await read(M, 'about/editorialMasthead', 'dt-03-M-masthead-default-visitor');
            out.mastheadPeople = await mastheadData(page);
            out.history = await read(M, 'about/editorialHistory', 'dt-04-M-history-default-visitor');
            out.historyPeople = await mastheadData(page);
            out.search = await read(M, `search/search?query=${WORD}`, 'dt-05-M-search-default-visitor');
            out.searchForm = await searchForm(page);
            // the date filter given a year alone, then a whole date: what the form shows back and what is found
            out.searchYearOnly = await read(M, `search/search?query=${WORD}&dateFromYear=2025`, 'dt-05b-M-search-year-default-visitor');
            out.searchYearOnlyForm = await searchForm(page);
            out.searchFullDate = await read(M, `search/search?query=${WORD}&dateFromYear=2025&dateFromMonth=6&dateFromDay=3`, 'dt-05c-M-search-date-default-visitor');
            out.searchFullDateForm = await searchForm(page);
            out.contact = await read(M, 'about/contact', 'dt-06-M-contact-default-visitor');
            out.vMasthead = await read(V, 'about/editorialMasthead', 'dt-07-V-masthead-default-visitor');
            out.vPeople = await mastheadData(page);
            out.custom = await read(M, 'k5custom', 'dt-08-M-custom-default-visitor');
            out.submissions = await read(M, 'about/submissions', 'dt-09-M-submissions-default-visitor');
            // the manager's Edit links under the Default Theme
            await asUser(`${M.tag}mgr`);
            out.mgr = {};
            for (const [k, p] of [['about', 'about'], ['contact', 'about/contact'], ['submissions', 'about/submissions'], ['history', 'about/editorialHistory'], ['masthead', 'about/editorialMasthead'], ['privacy', 'about/privacy'], ['announcements', 'announcement']]) {
                const d = await read(M, p, `dt-1${k.length % 10}-M-${k}-default-manager`);
                out.mgr[k] = {status: d.status, editLinks: d.editLinks, title: d.title};
            }
            await visitor();
            // the site's search under the site's theme as it stands (the Default Theme unless K7 has it)
            const r = await page.goto(app.url(`/index.php/index/en/search/search?query=${WORD}`)); await idle(page);
            await snap(page, 'dt-20-site-search-default-visitor');
            out.siteSearch = {status: r ? r.status() : null, ...(await pageData(page)), form: await searchForm(page)};
            fact('deftheme', out);
        });

        // ============================================================ switch: choose Eidos on M, V, E
        if (on('switch')) await sect('switch', async () => {
            for (const key of ['M', 'V', 'E']) {
                const C = S[key];
                await asUser(`${C.tag}mgr`);
                if (!C.eidosSeeded) {
                    await openWebsite(page, app, C.path, 'plugins');
                    const row = page.locator('tr.gridRow').filter({hasText: /Eidos/}).first();
                    await row.waitFor({timeout: T});
                    await row.locator('input[type=checkbox]').first().check();
                    await idle(page); await sleep(800);
                }
                const panel = await openTheme(page, app, C.path);
                await panel.locator('select').first().selectOption('eidos');
                await sleep(1000); await idle(page);
                const r = await saveTheme(page, panel);
                fact(`switch-${key}`, {save: r});
            }
            await visitor();
        });

        // ============================================================ search: Rule 39, A10
        if (on('search')) await sect('search', async () => {
            await visitor();
            const out = {};
            out.empty = await read(M, 'search/search', 'se-01-M-search-empty-visitor');
            out.emptyForm = await searchForm(page);
            out.emptyAx = await axExposure(page, '#search-input').catch((e) => ({error: e.message}));
            out.searchboxNames = await page.getByRole('searchbox').evaluateAll((els) => els.map((e) => ({id: e.id, label: e.labels && e.labels[0] ? e.labels[0].textContent.trim() : null, aria: e.getAttribute('aria-label')})));
            await loc(page, 'Search (Eidos): the search box', page.locator('#search-input'));
            await loc(page, 'Search (Eidos): "Search" button', page.locator('form.search-form').getByRole('button', {name: 'Search', exact: true}));
            // type the word and press "Search" (the form's own button, alone)
            await page.locator('#search-input').fill(WORD);
            await page.locator('form.search-form').getByRole('button', {name: 'Search', exact: true}).click();
            await page.waitForLoadState('domcontentloaded'); await idle(page);
            out.results1 = {...(await pageData(page))};
            await snap(page, 'se-02-M-search-results-p1-visitor');
            out.results1Form = await searchForm(page);
            out.showingHTML = await page.locator('.page-search-showing-text').first().innerHTML().catch(() => null);
            out.skip = await page.evaluate(() => [...document.querySelectorAll('.skip-link')].map((a) => ({text: a.textContent.trim(), href: a.getAttribute('href')})));
            await loc(page, 'Search (Eidos): results count', page.locator('.page-search-header-results-count'));
            await loc(page, 'Search (Eidos): the "Showing …" line', page.locator('.page-search-showing-text'));
            await loc(page, 'Search (Eidos): page link "Goto 2"', page.getByRole('link', {name: 'Goto 2'}));
            // page 2: the page link pressed alone
            const g2 = page.getByRole('link', {name: 'Goto 2', exact: true}).first();
            if (await g2.count()) {
                out.goto2href = await g2.getAttribute('href');
                await g2.click(); await page.waitForLoadState('domcontentloaded'); await idle(page);
                out.results2 = await pageData(page);
                await snap(page, 'se-03-M-search-results-p2-visitor');
            }
            // a word with no match
            out.none = await read(M, `search/search?query=${NOWORD}`, 'se-04-M-search-none-visitor');
            out.noneForm = await searchForm(page);
            // a date filter at the far end: "Published After" year 2026 with the word (pressed "Search again")
            await go(M, `search/search?query=${WORD}`);
            const yr = page.locator('#dateFromYear');
            out.yearOptions = await yr.locator('option').allInnerTexts().catch(() => []);
            const lastYear = out.yearOptions.filter(Boolean).slice(-1)[0];
            if (lastYear) await yr.selectOption(lastYear);
            await page.locator('form.search-form').getByRole('button', {name: 'Search again', exact: true}).click();
            await page.waitForLoadState('domcontentloaded'); await idle(page);
            out.dated = {...(await pageData(page)), form: await searchForm(page)};
            await snap(page, 'se-05-M-search-dated-visitor');
            // a whole date: "Published After" 2025 Jun 3, picked in the three lists and "Search again" pressed alone
            await page.locator('#dateFromYear').selectOption('2025');
            await page.locator('#dateFromMonth').selectOption({label: 'Jun'});
            await page.locator('#dateFromDay').selectOption('3');
            await page.locator('form.search-form').getByRole('button', {name: 'Search again', exact: true}).click();
            await page.waitForLoadState('domcontentloaded'); await idle(page);
            out.datedFull = {...(await pageData(page)), form: await searchForm(page)};
            await snap(page, 'se-05b-M-search-dated-full-visitor');
            // "Published Before" 2025 Jun 2 alone (the other list)
            await go(M, `search/search?query=${WORD}`);
            await page.locator('#dateToYear').selectOption('2025');
            await page.locator('#dateToMonth').selectOption({label: 'Jun'});
            await page.locator('#dateToDay').selectOption('2');
            await page.locator('form.search-form').getByRole('button', {name: 'Search again', exact: true}).click();
            await page.waitForLoadState('domcontentloaded'); await idle(page);
            out.datedBefore = {...(await pageData(page)), form: await searchForm(page)};
            await snap(page, 'se-05c-M-search-dated-before-visitor');
            // signed in (a reader): the same page
            await asUser(`${M.tag}rdr`);
            out.reader = await read(M, `search/search?query=${WORD}`, 'se-06-M-search-reader');
            await visitor();
            fact('search', out);
        });

        // ============================================================ category: Rule 40
        if (on('category')) await sect('category', async () => {
            await visitor();
            const out = {};
            out.parent = await read(M, 'catalog/category/k5par', 'ca-01-M-category-parent-visitor');
            out.parentShowingHTML = await page.locator('.page-category-items-showing').first().innerHTML().catch(() => null);
            await loc(page, 'Category (Eidos): heading', page.locator('h1.page-category-title'));
            await loc(page, 'Category (Eidos): picture link', page.locator('a.page-category-cover-link'));
            await loc(page, 'Category (Eidos): "Subcategories" links', page.locator('a.page-category-subcategories-link'));
            await loc(page, 'Category (Eidos): "Showing …" line', page.locator('.page-category-items-showing'));
            // the picture link pressed alone
            const pic = page.locator('a.page-category-cover-link').first();
            if (await pic.count()) {
                const href = await pic.getAttribute('href');
                const resp = page.waitForResponse((r) => r.request().resourceType() === 'document', {timeout: T}).catch(() => null);
                await pic.click();
                const rr = await resp; await idle(page).catch(() => {});
                out.picPress = {href: flat(href, 200), after: page.url().replace(/^https?:\/\/[^/]+/, ''), status: rr ? rr.status() : null, ct: rr ? rr.headers()['content-type'] : null};
                await snap(page, 'ca-02-M-category-picture-pressed');
            }
            // page 2 pressed alone
            await go(M, 'catalog/category/k5par');
            const g2 = page.getByRole('link', {name: 'Goto 2', exact: true}).first();
            if (await g2.count()) {
                out.goto2href = await g2.getAttribute('href');
                await g2.click(); await page.waitForLoadState('domcontentloaded'); await idle(page);
                out.parentP2 = await pageData(page);
                await snap(page, 'ca-03-M-category-parent-p2-visitor');
            }
            // the sub-category: parent link label
            out.sub = await read(M, 'catalog/category/k5sub', 'ca-04-M-category-sub-visitor');
            out.subParentAx = await axExposure(page, 'a.page-category-breadcrumb-item').catch((e) => ({error: e.message}));
            out.subParentName = await page.locator('a.page-category-breadcrumb-item').first().evaluate((a) => ({text: a.textContent.trim(), aria: a.getAttribute('aria-label')})).catch(() => null);
            out.subRaw = await rawKeys(page).catch(() => null);
            await loc(page, 'Category (Eidos): the parent link above the name', page.locator('a.page-category-breadcrumb-item'));
            // press the parent link alone
            const pl = page.locator('a.page-category-breadcrumb-item').first();
            if (await pl.count()) { await pl.click(); await page.waitForLoadState('domcontentloaded'); await idle(page); out.parentLinkLanded = page.url().replace(/^https?:\/\/[^/]+/, ''); }
            // the empty category and its "Browse the full archive"
            out.empty = await read(M, 'catalog/category/k5empty', 'ca-05-M-category-empty-visitor');
            const br = page.getByRole('link', {name: 'Browse the full archive', exact: true}).first();
            if (await br.count()) { await br.click(); await page.waitForLoadState('domcontentloaded'); await idle(page); out.browseLanded = page.url().replace(/^https?:\/\/[^/]+/, ''); await snap(page, 'ca-06-M-browse-archive-pressed'); }
            fact('category', out);
        });

        // ============================================================ ann: Rule 41, A9 (the list's empty box), A35
        if (on('ann')) await sect('ann', async () => {
            await visitor();
            const out = {};
            out.list = await read(M, 'announcement', 'an-01-M-announcements-visitor');
            out.items = await page.evaluate(() => [...document.querySelectorAll('.announcement-summary')].map((a) => ({title: (a.querySelector('.announcement-summary-title') || {}).innerText, date: (a.querySelector('.announcement-summary-date') || {}).innerText, desc: (a.querySelector('.announcement-summary-desc') || {}).innerText, more: [...a.querySelectorAll('.announcement-summary-actions a')].map((l) => ({text: l.innerText.trim(), aria: l.getAttribute('aria-label')}))})));
            out.subtitle = await page.locator('.page-subtitle').first().innerText().catch(() => null);
            await loc(page, 'Announcements (Eidos): an announcement summary', page.locator('.announcement-summary'));
            await loc(page, 'Announcements (Eidos): "Read More"', page.locator('.announcement-summary-actions a'));
            // "Read More" of the full one, pressed alone
            const full = page.locator('.announcement-summary').filter({hasText: 'K5 Full Announcement'}).locator('.announcement-summary-actions a').first();
            if (await full.count()) {
                await full.click(); await page.waitForLoadState('domcontentloaded'); await idle(page);
                out.fullPage = await pageData(page);
                await snap(page, 'an-02-M-announcement-full-visitor');
            }
            const shortA = (M.announcements || []).find((a) => /Short Only/.test(J(a))) || (M.announcements || [])[1];
            out.shortPage = await read(M, `announcement/view/${shortA && shortA.id}`, 'an-03-M-announcement-short-visitor');
            out.emptyList = await read(E, 'announcement', 'an-04-E-announcements-none-visitor');
            out.emptyRaw = await rawKeys(page).catch(() => null);
            fact('ann', out);
        });

        // ============================================================ about: Rules 42, 44 (A40), signed out and signed in
        if (on('about')) await sect('about', async () => {
            const out = {};
            for (const [who, user] of [['visitor', null], ['reader', `${M.tag}rdr`]]) {
                if (user) await asUser(user); else await visitor();
                const o = out[who] = {};
                o.about = await read(M, 'about', `ab-01-M-about-${who}`);
                o.privacy = await read(M, 'about/privacy', `ab-02-M-privacy-${who}`);
                o.custom = await read(M, 'k5custom', `ab-03-M-custom-${who}`);
                o.contact = await read(M, 'about/contact', `ab-04-M-contact-${who}`);
                o.contactHTML = await page.locator('main .html-text').first().innerHTML().then((h) => h.replace(/\s+/g, ' ').trim().slice(0, 1500)).catch(() => null);
                o.contactMail = await page.locator('main a[href^="mailto:"]').evaluateAll((as) => as.map((a) => ({text: a.textContent.trim(), href: a.getAttribute('href')})));
            }
            // the About page of E (no About text): the heading alone?
            await visitor();
            out.aboutEmpty = await read(E, 'about', 'ab-05-E-about-empty-visitor');
            await loc(page, 'About pages (Eidos): page heading', page.locator('main .page-heading h1.page-title'));
            fact('about', out);
        });

        // ============================================================ submissions: Rule 43 at every level and both states
        if (on('submissions')) await sect('submissions', async () => {
            const out = {};
            const sub = async (C, who, user, name) => {
                if (user) await asUser(user); else await visitor();
                const d = await read(C, 'about/submissions', name);
                d.noticeLinks = await page.locator('main .notice a, main [class*="notice"] a').evaluateAll((as) => as.map((a) => ({text: a.textContent.trim(), href: (a.getAttribute('href') || '').replace(/^https?:\/\/[^/]+/, '')}))).catch(() => []);
                return d;
            };
            for (const [who, user] of [['visitor', null], ['reader', `${M.tag}rdr`], ['author', `${M.tag}au`], ['manager', `${M.tag}mgr`]]) {
                out[`M-${who}`] = await sub(M, who, user, `su-01-M-submissions-${who}`);
            }
            // the box's links pressed alone (signed out: "Login"; signed in: "Make a new submission")
            await visitor(); await go(M, 'about/submissions');
            const li = page.locator('main .notice a, main [class*="notice"] a').filter({hasText: /^\s*Login\s*$/}).first();
            if (await li.count()) { await li.click(); await page.waitForLoadState('domcontentloaded'); await idle(page); out.loginPressed = page.url().replace(/^https?:\/\/[^/]+/, ''); await snap(page, 'su-02-M-login-pressed'); }
            await asUser(`${M.tag}au`); await go(M, 'about/submissions');
            const mk = page.locator('main .notice a, main [class*="notice"] a').first();
            if (await mk.count()) { out.makeText = await mk.innerText(); await mk.click(); await page.waitForLoadState('domcontentloaded'); await idle(page); out.makePressed = page.url().replace(/^https?:\/\/[^/]+/, ''); await snap(page, 'su-03-M-make-pressed-author'); }
            await go(M, 'about/submissions');
            const sec = page.getByRole('link', {name: /Make a new submission to the Articles section/}).first();
            out.sectionLinkCount = await sec.count();
            const secLink = page.locator('main a').filter({hasText: /^\s*Make a new submission to the/}).first();
            out.sectionLinkAlt = await page.locator('main p').filter({hasText: 'section.'}).allInnerTexts().catch(() => []);
            // E: accepting (default), then "Disable Submissions" on, then off with every section editor-only
            out['E-accepting-visitor'] = await sub(E, 'visitor', null, 'su-10-E-accepting-visitor');
            setCtx(app, E.id, 'disableSubmissions', '1');
            for (const [who, user] of [['visitor', null], ['reader', `${E.tag}rdr`], ['manager', `${E.tag}mgr`]]) out[`E-disabled-${who}`] = await sub(E, who, user, `su-11-E-disabled-${who}`);
            setCtx(app, E.id, 'disableSubmissions', '0');
            sql(app, `UPDATE sections SET editor_restricted = 1 WHERE journal_id = ${E.id}`);
            for (const [who, user] of [['visitor', null], ['author', `${E.tag}au`], ['sectionEditor', `${E.tag}se`], ['manager', `${E.tag}mgr`]]) out[`E-editorOnly-${who}`] = await sub(E, who, user, `su-12-E-editoronly-${who}`);
            sql(app, `UPDATE sections SET editor_restricted = 0 WHERE journal_id = ${E.id}`);
            await visitor();
            fact('submissions', out);
        });

        // ============================================================ masthead: Rules 45, 46; A37, A38, A39
        if (on('masthead')) await sect('masthead', async () => {
            await visitor();
            const out = {};
            const lg = serverLog(app);
            out.m = await read(M, 'about/editorialMasthead', 'ma-01-M-masthead-visitor');
            out.mPeople = await mastheadData(page);
            await loc(page, 'Masthead (Eidos): a person', page.locator('.masthead-user'));
            await loc(page, 'Masthead (Eidos): an ORCID link', page.locator('a.orcid-link'));
            // "View the full editorial history." pressed alone
            const vh = page.getByRole('link', {name: /editorial history/i}).first();
            if (await vh.count()) { out.vhText = await vh.innerText(); await vh.click(); await page.waitForLoadState('domcontentloaded'); await idle(page); out.vhLanded = page.url().replace(/^https?:\/\/[^/]+/, ''); }
            const f1 = lg.mark();
            out.h = await read(M, 'about/editorialHistory', 'ma-02-M-history-visitor');
            out.hPeople = await mastheadData(page);
            try { out.hLog = lg.since(f1, {only: `/${M.path}/`}).slice(0, 8).map((l) => flat(l, 300)); } catch (e) { out.hLog = [e.message]; }
            // V: a reviewer with a verified iD
            const f2 = lg.mark();
            out.v = await read(V, 'about/editorialMasthead', 'ma-03-V-masthead-visitor');
            try { out.vLog = lg.since(f2, {only: `/${V.path}/`}).slice(0, 8).map((l) => flat(l, 300)); } catch (e) { out.vLog = [e.message]; }
            // M with the reviewer listing off (the other end)
            setCtx(app, M.id, 'enableEnrollmentMastheadReviewers', '0');
            out.mOff = await read(M, 'about/editorialMasthead', 'ma-04-M-masthead-reviewers-off-visitor');
            setCtx(app, M.id, 'enableEnrollmentMastheadReviewers', '1');
            // signed in as the reader
            await asUser(`${M.tag}rdr`);
            out.mReader = await read(M, 'about/editorialMasthead', 'ma-05-M-masthead-reader');
            await visitor();
            fact('masthead', out);
        });

        // ============================================================ edit: A41 (a signed-in manager on every Eidos About page)
        if (on('edit')) await sect('edit', async () => {
            const out = {};
            await asUser(`${M.tag}mgr`);
            for (const [k, p] of [['about', 'about'], ['contact', 'about/contact'], ['submissions', 'about/submissions'], ['history', 'about/editorialHistory'], ['masthead', 'about/editorialMasthead'], ['privacy', 'about/privacy'], ['announcements', 'announcement'], ['custom', 'k5custom']]) {
                const d = await read(M, p, `ed-${k}-M-eidos-manager`);
                out[k] = {status: d.status, eidos: d.eidos, editLinks: d.editLinks, h: d.headings.slice(0, 2)};
            }
            await visitor();
            fact('edit', out);
        });

        // ============================================================ extra: the Submissions box's "Register" pressed; the
        // signed-in box and the "Information" pages' "Edit" under the Default Theme (publicknowledge, read only) and under Eidos (M)
        if (on('extra')) await sect('extra', async () => {
            const out = {};
            const pk = {path: app.contextPath};
            await visitor();
            await go(M, 'about/submissions');
            const reg = page.locator('main .notice a').filter({hasText: /^\s*Register\s*$/}).first();
            if (await reg.count()) {
                out.registerHref = await reg.getAttribute('href');
                const resp = page.waitForResponse((r) => r.request().resourceType() === 'document', {timeout: T}).catch(() => null);
                await reg.click(); const rr = await resp; await page.waitForLoadState('domcontentloaded'); await idle(page);
                out.registerPressed = {status: rr ? rr.status() : null, firstUrl: rr ? rr.url().replace(/^https?:\/\/[^/]+/, '') : null, landed: page.url().replace(/^https?:\/\/[^/]+/, ''), title: await page.title()};
                await snap(page, 'ex-01-M-register-pressed-visitor');
            }
            out.infoEidosVisitor = await read(M, 'information/readers', 'ex-02-M-information-readers-visitor');
            await asUser(`${M.tag}mgr`);
            for (const k of ['readers', 'authors', 'librarians']) {
                const d = await read(M, `information/${k}`, `ex-03-M-information-${k}-eidos-manager`);
                out[`infoEidos-${k}`] = {status: d.status, eidos: d.eidos, defaultTheme: d.defaultTheme, editLinks: d.editLinks, h: d.headings.slice(0, 2), text: flat(d.text, 200)};
            }
            await asUser('reader.rosa');
            const pr = await read(pk, 'about/submissions', 'ex-04-pk-submissions-default-reader');
            out.pkSubmissionsReader = {status: pr.status, defaultTheme: pr.defaultTheme, box: flat(pr.text, 300), links: pr.links.slice(0, 4)};
            await asUser('manager.maya');
            const pi = await read(pk, 'information/readers', 'ex-05-pk-information-readers-default-manager');
            out.pkInfoManager = {status: pi.status, defaultTheme: pi.defaultTheme, editLinks: pi.editLinks};
            await visitor();
            // the Default Theme's date filter given a year alone (publicknowledge, read only): what the form shows back
            const py = await read(pk, 'search/search?query=article&dateFromYear=2015', 'ex-06-pk-search-year-default-visitor');
            out.pkSearchYearOnly = {status: py.status, defaultTheme: py.defaultTheme, form: await searchForm(page)};
            fact('extra', out);
        });

        // ============================================================ site: A36 (the site's search on Eidos), the site put back
        if (on('site')) await sect('site', async () => {
            const L = require('../K1/lib.js');
            const out = {};
            const v = await launch(app);
            try {
                await signIn(page, 'admin', {password: 'admin'});
                await L.openPlugins(page, app, null);
                out.rowsBefore = await L.themeRows(page);
                const wasOn = !!(out.rowsBefore.rows && out.rowsBefore.rows.find((r) => r.id === 'eidostheme' && r.checked));
                if (!wasOn) out.tick = await L.pressBox(page, 'eidostheme');
                let panel = await L.openTab(page, app, null, 'appearance', 'theme');
                await panel.locator('.pkpFormField').first().waitFor({timeout: T});
                out.selectBefore = await L.themeSelect(panel);
                const wasTheme = out.selectBefore.value;
                if (wasTheme !== 'eidos') { await L.chooseTheme(panel, 'Eidos'); out.save1 = await L.saveForm(page, panel); }
                // the site's search, signed out, in its own browser
                const r1 = await v.page.goto(app.url(`/index.php/index/en/search/search?query=${WORD}`)); await idle(v.page);
                await snap(v.page, 'si-01-site-search-eidos-visitor');
                out.search = {status: r1 ? r1.status() : null, ...(await pageData(v.page)), form: await searchForm(v.page)};
                out.results = await v.page.evaluate(() => [...document.querySelectorAll('.page-search-results-list > li')].map((li) => li.innerText.replace(/\s+/g, ' ').trim().slice(0, 200)));
                const r2 = await v.page.goto(app.url('/index.php/index/en/search/search')); await idle(v.page);
                await snap(v.page, 'si-02-site-search-empty-eidos-visitor');
                out.empty = {status: r2 ? r2.status() : null, ...(await pageData(v.page)), form: await searchForm(v.page)};
                // put the site back
                if (wasTheme !== 'eidos') {
                    panel = await L.openTab(page, app, null, 'appearance', 'theme');
                    await panel.locator('.pkpFormField').first().waitFor({timeout: T});
                    const backLabel = (out.selectBefore.options || []).find((o) => /Default/.test(o)) || 'Default Theme';
                    await L.chooseTheme(panel, backLabel);
                    out.save2 = await L.saveForm(page, panel);
                }
                if (!wasOn) { await L.openPlugins(page, app, null); out.untick = await L.pressBox(page, 'eidostheme'); }
                const p3 = await L.openTab(page, app, null, 'appearance', 'theme');
                out.selectAfter = await L.themeSelect(p3);
                out.rowsAfter = await L.themeRows(page);
                await visitor();
            } finally { await v.close(); }
            fact('site', out);
        });
    } finally {
        await close();
    }
    record('zz-serverlog', {lines: slog.since(slogFrom, {only: /\/u76k5|\/index\//}).filter((l) => !/plugin-gallery|PluginGallery/.test(l)).map((l) => flat(l, 400)).slice(0, 60)});
});
