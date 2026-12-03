// U76 claim check, chunk K2 — the journal's home page under Eidos and its
// blocks: "Homepage Blocks" (the list, the defaults, order, emptiness), the
// block texts, "About the Journal with Homepage Menu", "How to Submit", the
// two current-issue blocks, "Latest Publications" (and "by Category"),
// "Search" and its count sentence, "Browse by Category", "Recent Issues",
// "Latest Announcement" and "Highlights"; spec lines 213–289 (Rules 13–21),
// Settings bullets 8–9, 15–16, 21 and register A9, A14–A18.
// docs/process/briefs/claim-check.md; brief .reports/U76/brief-cc-K2.md.
//
// One process, all three apps; OJS does the drive, OMP and OPS (and OJS's
// `publicknowledge`) get the read-only control (`control`): the manager's
// Settings › Website › Appearance › "Theme" and the signed-out home page.
//
//   PROBE_RUN=r1 PROBE_FEATURE=U76 PROBE_AGENT=ccK2 node bin/probe.js all shared/playwright/checks/U76/K2/k2.js
//   PROBE_RUN=r2 …                                  (the second run: new scratch journals, its own files)
//   PHASES=seed,switch,… re-runs named phases on the run's saved state.
//
// Other parts it needs: the U08 claim-check helpers for the Navigation tab
// (shared/playwright/checks/U08/K2/lib.js: openNav, menuWindow, panels,
// assignTop, saveMenu), the OJS fixtures article.pdf, profile-image-400.png
// and figure.png, and the kit. State between phases: outFile('scratch.json')
// (`scratch-<run>-ojs.json` in .reports/U76/ccK2/), written by `seed` and
// read by every later phase. The highlight picture (1600 × 600, dark, text at
// its four edges) is drawn by the script itself into outFile('hl-1600x600.png').
//
// Phases (OJS), in run order: seed, deftheme, hlform, switch, defaults13,
//   blocks, all, toc, texts, howto, about, ann, a9, counts, cont (ten
//   articles published without an issue through the workflow screen, with
//   the suite's PublicationMetadataPages.js; CONT_N changes the number),
//   contorder, longdesc, catlist, settings; (all apps) control. A run with
//   no PHASES runs them all, a new scratch state each time; a phase re-run
//   alone reads the run's scratch file and may change its journals' state.
// No assertions: every screen is recorded with screen()/shot(); the console
// lines and the *-facts records carry what the report cites.
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, outFile, sql, rawKeys} =
    require('../../../probe');
const nav = require('../../U08/K2/lib.js');

const REPO = path.resolve(__dirname, '../../../../..');
const FIX = path.join(REPO, 'apps/ojs/playwright/fixtures/files');
const T = 20_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ONLY = process.env.PHASES ? process.env.PHASES.split(',') : null;
const on = (p) => !ONLY || ONLY.includes(p);
const log = (...a) => console.log('[k2]', ...a);
const flat = (s, n = 400) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
const J = (o) => JSON.stringify(o);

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
const fact = (name, data) => { record(`fact-${name}`, data); log(`FACT ${name}:`, flat(J(data), 2500)); };

// ------------------------------------------------------------------ the home page
const BLOCK_IDS = [
    'homepage-blocks.announcement', 'homepage-blocks.highlights', 'homepage-blocks.issue-summary',
    'homepage-blocks.latest-articles', 'homepage-blocks.latest-articles-by-category', 'homepage-blocks.search',
    'homepage-blocks.categories', 'homepage-blocks.recent-issues', 'homepage-blocks.how-to-submit',
    'homepage-blocks.about', 'homepage-blocks.issue-toc',
];

async function homeData(page) {
    return page.evaluate(() => {
        const vis = (e) => !!(e && e.getClientRects().length);
        const t = (e) => (e ? (e.innerText || '').replace(/\s+/g, ' ').trim() : null);
        const blocks = [...document.querySelectorAll('section.homepage-block')].map((s) => {
            const r = s.getBoundingClientRect();
            return {
                cls: [...s.classList].filter((c) => c.startsWith('homepage-block-')).join(' '),
                text: (t(s) || '').slice(0, 2500),
                height: Math.round(r.height),
                headings: [...s.querySelectorAll('h1,h2,h3,h4')].map((h) => ({tag: h.tagName, text: t(h) || h.textContent.trim(), srOnly: h.classList.contains('sr-only')})),
                links: [...s.querySelectorAll('a')].map((a) => ({text: t(a), aria: a.getAttribute('aria-label'), href: a.getAttribute('href'), cls: a.className})).slice(0, 60),
                buttons: [...s.querySelectorAll('button')].map((b) => ({text: t(b), aria: b.getAttribute('aria-label'), cls: b.className})),
                inputs: [...s.querySelectorAll('input')].map((i) => ({name: i.name, placeholder: i.placeholder, type: i.type, aria: i.getAttribute('aria-label'), id: i.id, label: i.labels && i.labels[0] ? i.labels[0].textContent.trim() : null})),
                imgs: [...s.querySelectorAll('img')].map((i) => ({src: i.getAttribute('src'), alt: i.getAttribute('alt'), cls: i.className})),
                svgs: s.querySelectorAll('svg').length,
            };
        });
        const pc = document.querySelector('.page-homepage');
        return {
            blocks,
            order: blocks.map((b) => b.cls.replace('homepage-block-', '').split(' ')[0]),
            homepageText: pc ? (t(pc) || '').slice(0, 4000) : null,
            homepageChildren: pc ? [...pc.children].map((c) => `${c.tagName}.${String(c.className).slice(0, 60)}${vis(c) ? '' : ' (hidden)'}`) : null,
            bodyChildren: [...document.body.children].filter(vis).map((c) => `${c.tagName}${c.id ? '#' + c.id : ''}.${String(c.className).slice(0, 60)}`),
            header: (t(document.querySelector('header')) || '').slice(0, 600),
            footer: (t(document.querySelector('footer')) || '').slice(0, 1200),
        };
    });
}
async function home(page, app, p, name, {extra} = {}) {
    const resp = await page.goto(app.url(`/index.php/${p}/en`));
    await idle(page);
    const s = await snap(page, name, extra);
    const d = await homeData(page).catch((e) => ({error: flat(e.message, 200)}));
    d.status = resp ? resp.status() : null;
    record(`${name}-blocks`, d);
    log(`${name}: ${d.status} order=${J(d.order)}`);
    return {s, d};
}
const blockOf = (d, slug) => (d.blocks || []).find((b) => b.cls.split(' ')[0] === `homepage-block-${slug}`) || null;

// ------------------------------------------------------------------ the settings screens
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
const blocksField = (panel) => panel.locator('.pkpFormField--options').filter({has: panel.page().locator('input[value="homepage-blocks.announcement"]')}).first();
async function readBlocksField(panel) {
    const f = blocksField(panel);
    if (!(await f.count())) return null;
    return f.evaluate((el) => ({
        legend: (el.querySelector('legend') || {}).innerText?.trim(),
        description: (el.querySelector('.pkpFormField__description') || {}).innerText?.trim(),
        options: [...el.querySelectorAll('label.pkpFormField--options__option')].map((l) => {
            const i = l.querySelector('input');
            return {label: (l.querySelector('.pkpFormField--options__optionLabel') || {}).innerText?.trim(), value: i ? i.value : null, checked: i ? i.checked : null,
                buttons: [...l.querySelectorAll('button')].map((b) => b.innerText.trim())};
        }),
    }));
}
/** The Theme form's text boxes and radio groups, by label. */
async function readThemeForm(panel) {
    return panel.evaluate((root) => {
        const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
        return [...root.querySelectorAll('.pkpFormField')].map((f) => {
            const label = t(f.querySelector('legend, .pkpFormFieldLabel, label'));
            const inputs = [...f.querySelectorAll('input:not([type=hidden]), textarea, select')];
            const val = inputs.map((i) => (i.type === 'checkbox' || i.type === 'radio') ? (i.checked ? i.value : null) : (i.tagName === 'SELECT' ? i.value : i.value)).filter((v) => v !== null);
            return {label: (label || '').slice(0, 80), value: flatJoin(val)};
            function flatJoin(v) { return v.join(' | ').slice(0, 200); }
        });
    }).catch((e) => ({error: e.message.slice(0, 200)}));
}
async function saveTheme(page, panel) {
    const w = page.waitForResponse((r) => /\/api\/v1\/contexts\/\d+\/theme/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
    await panel.getByRole('button', {name: 'Save', exact: true}).click();
    const r = await w;
    const saved = await page.locator('[role="status"]').filter({hasText: /Saved/}).first().waitFor({timeout: 8000}).then(() => true).catch(() => false);
    await idle(page);
    return {status: r ? r.status() : null, saved, errors: await panel.locator('.pkpFieldError, .pkpFormField__error').allInnerTexts().catch(() => [])};
}
/** Tick exactly `values`, in that order (pressing the boxes, then the "Increase position of …" buttons). */
async function setBlocks(page, panel, values) {
    const f = blocksField(panel);
    for (const v of BLOCK_IDS) {
        const box = f.locator(`input[value="${v}"]`);
        if (!(await box.count())) continue;
        const want = values.includes(v);
        if ((await box.isChecked()) !== want) { await box.click(); await sleep(120); }
    }
    for (let i = 0; i < values.length; i++) {
        for (let guard = 0; guard < 15; guard++) {
            const order = await f.locator('input[type=checkbox]').evaluateAll((els) => els.map((e) => e.value));
            const at = order.indexOf(values[i]);
            if (at <= i || at < 0) break;
            await f.locator(`label.pkpFormField--options__option:has(input[value="${values[i]}"]) button.orderer__up`).click();
            await sleep(150);
        }
    }
    return readBlocksField(panel);
}
async function themeTextBox(panel, label) {
    return panel.locator('.pkpFormField').filter({has: panel.page().locator('label', {hasText: new RegExp(`^\\s*${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`)})}).locator('input, textarea').first();
}
async function saveVueForm(page, form, urlRe = /\/api\/v1\/contexts\/\d+/) {
    const w = page.waitForResponse((r) => urlRe.test(r.url()) && r.request().method() !== 'GET' && !/temporaryFiles/.test(r.url()), {timeout: T}).catch(() => null);
    await form.getByRole('button', {name: 'Save', exact: true}).click();
    const r = await w;
    const saved = await page.locator('[role="status"]').filter({hasText: /Saved/}).first().waitFor({timeout: 8000}).then(() => true).catch(() => false);
    await idle(page);
    return {status: r ? r.status() : null, saved, errors: await form.locator('.pkpFieldError, .pkpFormField__error').allInnerTexts().catch(() => [])};
}
async function richType(page, field, text) {
    const frame = field.locator('iframe').first();
    await frame.waitFor({timeout: T});
    await page.waitForFunction((el) => el.contentDocument && el.contentDocument.body && el.contentDocument.body.getAttribute('contenteditable') === 'true', await frame.elementHandle(), {timeout: T}).catch(() => {});
    const body = frame.contentFrame().locator('body');
    await body.click();
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.press('Delete');
    if (text) await body.pressSequentially(text);
    await sleep(300);
}

// ------------------------------------------------------------------ the highlight picture
async function drawPicture(page, file) {
    if (fs.existsSync(file)) return file;
    const p2 = await page.context().newPage();
    await p2.setViewportSize({width: 1600, height: 600});
    await p2.setContent(`<html><body style="margin:0"><div style="position:relative;width:1600px;height:600px;background:linear-gradient(90deg,#101820,#1d2b3a);color:#fff;font:bold 44px sans-serif">
        <div style="position:absolute;left:8px;top:270px">LEFTEDGE</div>
        <div style="position:absolute;right:8px;top:270px">RIGHTEDGE</div>
        <div style="position:absolute;left:640px;top:6px">TOPEDGE</div>
        <div style="position:absolute;left:600px;bottom:6px">BOTTOMEDGE</div>
        <div style="position:absolute;left:560px;top:270px;font-size:60px">CENTRE TEXT</div></div></body></html>`);
    await p2.screenshot({path: file, clip: {x: 0, y: 0, width: 1600, height: 600}});
    await p2.close();
    return file;
}

async function addHighlight(page, {title, description, url, label, image, alt}) {
    const dialog = () => page.locator('[role="dialog"]:visible').last();
    await page.locator('.highlightsListPanel').getByRole('button', {name: 'Add Highlight', exact: true}).click();
    await dialog().locator('.pkpFormPage__footer').waitFor({timeout: T});
    await idle(page); await sleep(500);
    const field = (lab) => dialog().locator('.pkpFormField').filter({has: page.locator('label.pkpFormFieldLabel'), hasText: new RegExp(`(^|\\s)${lab}`)}).first();
    await richType(page, field('Title'), title);
    if (description) await richType(page, field('Description'), description);
    await field('URL').locator('input').first().fill(url);
    await field('Button Label').locator('input').first().fill(label);
    let upload = null;
    if (image) {
        const up = page.waitForResponse((r) => /temporaryFiles/.test(r.url()) && r.request().method() === 'POST', {timeout: T}).catch(() => null);
        await dialog().locator('input[type=file]').last().setInputFiles(image);
        const r = await up; upload = r ? r.status() : null;
        await idle(page); await sleep(800);
        if (alt) await field('Image').locator('input.pkpFormField--uploadImage__altTextInput').fill(alt).catch(() => {});
    }
    const w = page.waitForResponse((r) => /\/api\/v1\/highlights/.test(r.url()) && r.request().method() === 'POST', {timeout: T}).catch(() => null);
    await dialog().getByRole('button', {name: 'Save', exact: true}).click();
    const r = await w;
    await page.locator('[role="dialog"]:visible').waitFor({state: 'hidden', timeout: T}).catch(() => {});
    await idle(page);
    return {upload, save: r ? r.status() : null};
}

// ------------------------------------------------------------------ the scratch journals
async function makeContext(app, spec) {
    let res;
    try { res = await app.api.createContext({...spec, plugins: {...(spec.plugins || {}), eidostheme: {enabled: true}}}); res.eidosSeeded = true; } catch (e) {
        log('seed with eidostheme refused:', flat(e.message, 300));
        res = await app.api.createContext(spec); res.eidosSeeded = false;
    }
    return res;
}
const userSet = (t) => [
    {username: `${t}mgr`, roles: ['manager'], givenName: 'Mona', familyName: 'Manager'},
    {username: `${t}rdr`, roles: ['reader'], givenName: 'Rex', familyName: 'Reader'},
    {username: `${t}au`, roles: ['author'], givenName: 'Ada', familyName: 'Author'},
];
const WORDS = ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot', 'Golf', 'Hotel', 'India', 'Juliet', 'Kilo', 'Lima', 'Mike', 'November', 'Oscar', 'Papa', 'Quebec', 'Romeo', 'Sierra', 'Tango', 'Uniform', 'Victor', 'Whiskey', 'Xray', 'Yankee'];
async function publish(app, C, i, {issue, section = 'ART', categories, date, galley = true}) {
    const spec = {tag: `${C.tag}s${i}`, context: C.path, submitter: `${C.tag}au`, title: `K2 ${WORDS[i % WORDS.length]} article ${i}`,
        submitted: true, published: true, issue, section, datePublished: date};
    if (categories && categories.length) spec.categories = categories;
    if (galley) spec.galleys = [{label: 'PDF', file: 'article.pdf'}];
    return app.api.createSubmission(spec);
}
const dayStr = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

// ------------------------------------------------------------------ the drive
forEachApp(async (app) => {
    const isOJS = app.name === 'ojs';
    const STATE = outFile('scratch.json');
    const S = fs.existsSync(STATE) ? JSON.parse(fs.readFileSync(STATE, 'utf8')) : {};
    const save = () => fs.writeFileSync(STATE, JSON.stringify(S, null, 2));

    // ================================================================ control (all apps, read only)
    if (on('control')) await sect('control', async () => {
        const {page, close} = await launch(app);
        try {
            await signIn(page, 'manager.maya');
            const panel = await openTheme(page, app, app.contextPath);
            const s = await snap(page, 'ctl-01-pk-theme-tab-manager');
            const form = await readThemeForm(panel);
            const selects = await panel.locator('select').evaluateAll((els) => els.map((s) => ({name: s.name, options: [...s.options].map((o) => o.text.trim())})));
            const hasBlocks = /Homepage Blocks/.test(s.text.main || '');
            await openWebsite(page, app, app.contextPath, 'plugins');
            await page.locator('table[id*="plugingrid"]').first().waitFor({timeout: T}).catch(() => {});
            const themeRows = await page.locator('tr.gridRow').evaluateAll((rows) => rows.map((r) => r.innerText.replace(/\s+/g, ' ').trim()).filter((x) => /theme/i.test(x)));
            const cat = await page.locator('tr.category, .category_grid_body .gridRow, tr[id*="category"]').evaluateAll((rows) => rows.map((r) => r.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 20)).catch(() => []);
            await snap(page, 'ctl-02-pk-plugins-manager', {themeRows, cat});
            await signOut(page);
            const h = await home(page, app, app.contextPath, 'ctl-03-pk-home-visitor');
            fact('control', {selects, hasHomepageBlocks: hasBlocks, formLabels: Array.isArray(form) ? form.map((x) => x.label) : form, themeRows, cat,
                eidosCss: await page.locator('section.homepage-block').count(), homeTitle: h.s.title});
        } finally { await close(); }
    });
    if (!isOJS) return;

    // ================================================================ seed
    if (on('seed')) await sect('seed', async () => {
        for (const k of Object.keys(S)) delete S[k];
        const mk = async (key, prefix, extra) => {
            const t = tag(prefix);
            const spec = {tag: t, users: userSet(t), ...extra, context: {name: `K2 ${key} ${t}`, acronym: `K2${key}`, ...(extra.context || {})}};
            const r = await makeContext(app, spec);
            S[key] = {tag: t, path: r.path, id: r.contextId, eidosSeeded: r.eidosSeeded, issues: r.issues, categories: r.categories, announcements: r.announcements};
            log(`seeded ${key}: ${r.path} id=${r.contextId} eidosSeeded=${r.eidosSeeded}`);
            return r;
        };
        // Z: a new journal: no issue, no article, no category, no summary; announcements on with none
        await mk('Z', 'u76k2z', {enableAnnouncements: true, numAnnouncementsHomepage: 3});
        // S1 and S9: one published issue, one and nine articles (the "Search" count)
        await mk('S1', 'u76k2o', {issues: [{volume: 1, number: 1, year: 2025, published: true}]});
        await mk('S9', 'u76k2n', {issues: [{volume: 1, number: 1, year: 2025, published: true}]});
        // A: the main journal
        await mk('A', 'u76k2a', {
            context: {description: '<p>K2 Journal Summary: a journal about everything.</p>'},
            sections: [{title: 'Articles', abbrev: 'ART'}, {title: 'Reviews', abbrev: 'REV'}],
            categories: [{path: 'catone', title: 'Category One', children: [{path: 'catsub', title: 'Category Sub'}]}, {path: 'cattwo', title: 'Category Two'}, {path: 'catempty', title: 'Category Empty'}],
            issues: [
                {volume: 1, number: 1, year: 2024, published: true, datePublished: '2024-06-01'},
                {volume: 1, number: 2, year: 2025, published: true, datePublished: '2025-06-01', coverImage: {file: 'profile-image-400.png', altText: 'K2 cover'}},
            ],
            enableAnnouncements: true, numAnnouncementsHomepage: 3,
            announcements: [
                {title: 'K2 Announcement Old', descriptionShort: '<p>Short of the old one.</p>', description: '<p>Old body.</p>'},
                {title: 'K2 Announcement Middle', descriptionShort: '<p>Short of the middle one.</p>', description: '<p>Middle body.</p>'},
                {title: 'K2 Announcement Newest', descriptionShort: '<p>Short of the newest one.</p>', description: '<p>Newest body.</p>'},
            ],
        });
        // B: ten top-level categories, eleven published issues (half with covers), no article
        const issuesB = [];
        for (let n = 1; n <= 11; n++) issuesB.push({volume: 1, number: n, year: 2014 + n, published: true, datePublished: dayStr(2014 + n, 3, 1), ...(n % 2 ? {coverImage: {file: 'profile-image-400.png', altText: `B cover ${n}`}} : {})});
        const catsB = [];
        for (let n = 1; n <= 10; n++) catsB.push({path: `bcat${n}`, title: `B Category ${n}`});
        await mk('B', 'u76k2b', {categories: catsB, issues: issuesB});
        save();

        // the announcements' dates apart (seeded in one second: the order would be arbitrary)
        const ids = (S.A.announcements || []).map((a) => a.id);
        ids.forEach((id, k) => sql(app, `UPDATE announcements SET date_posted = now() - interval '${(ids.length - k) * 2} days' WHERE announcement_id = ${id}`));
        // the current issue's title, one-line description; a category description
        const cur = (S.A.issues || []).find((i) => i.number === 2 || i.number === '2');
        if (cur) {
            sql(app, `DELETE FROM issue_settings WHERE issue_id = ${cur.id} AND locale = 'en' AND setting_name IN ('description', 'title')`);
            sql(app, `INSERT INTO issue_settings (issue_id, locale, setting_name, setting_value) VALUES (${cur.id}, 'en', 'description', '<p>A one-line issue description.</p>'), (${cur.id}, 'en', 'title', 'K2 Issue Title')`);
            sql(app, `UPDATE issues SET show_title = 1 WHERE issue_id = ${cur.id}`);
        }
        for (const c of (S.A.categories || []).filter((c) => c.path === 'catone' || c.path === 'cattwo')) {
            sql(app, `DELETE FROM category_settings WHERE category_id = ${c.id} AND locale = 'en' AND setting_name = 'description'`);
            sql(app, `INSERT INTO category_settings (category_id, locale, setting_name, setting_value) VALUES (${c.id}, 'en', 'description', '<p>Description of ${c.path}.</p>')`);
        }
        // articles: A eleven (Jan 1–11 2025 into 1/2, catone ×4, cattwo ×4, three without; ART and REV), S1 one, S9 nine
        const issueA = {volume: 1, number: 2, year: 2025};
        for (let i = 0; i < 11; i++) {
            const cats = i < 4 ? ['catone'] : i < 8 ? ['cattwo'] : [];
            await publish(app, S.A, i, {issue: issueA, section: i % 3 === 2 ? 'REV' : 'ART', categories: cats, date: dayStr(2025, 6, 1 + i)});
        }
        await publish(app, S.S1, 0, {issue: {volume: 1, number: 1, year: 2025}, date: '2025-06-01'});
        for (let i = 0; i < 9; i++) await publish(app, S.S9, i, {issue: {volume: 1, number: 1, year: 2025}, date: dayStr(2025, 6, 1 + i)});
        S.A.published = 11;
        save();
        log('seed state', J(Object.fromEntries(Object.entries(S).map(([k, v]) => [k, v.path]))));
    });
    const A = S.A, Z = S.Z, B = S.B, S1 = S.S1, S9 = S.S9;
    if (!A) { log('no state: run the seed phase first'); return; }
    const mgr = (C) => `${C.tag}mgr`;

    const {page, close} = await launch(app);
    const dialogs = [];
    page.on('dialog', async (d) => { dialogs.push({type: d.type(), message: d.message(), url: page.url(), at: Date.now()}); await d.accept().catch(() => {}); });
    const asUser = async (u) => { await signIn(page, u); await idle(page); };
    const visitor = async () => { await signOut(page).catch(() => {}); };
    try {
        // ============================================================ deftheme: A on the Default Theme with highlights and announcements
        if (on('deftheme')) await sect('deftheme', async () => {
            await asUser(mgr(A));
            await openWebsite(page, app, A.path, 'setup', 'Highlights');
            await page.locator('.highlightsListPanel').waitFor({timeout: T});
            const pic = await drawPicture(page, outFile('hl-1600x600.png'));
            const h1 = await addHighlight(page, {title: 'K2 Highlight Picture', description: 'A highlight whose picture holds text at its edges.', url: 'https://example.org/one', label: 'Open One', image: pic, alt: 'K2 picture'});
            const h2 = await addHighlight(page, {title: 'K2 Highlight Plain', description: 'A highlight with a small picture.', url: 'https://example.org/two', label: 'Open Two', image: path.join(FIX, 'profile-image-400.png'), alt: 'K2 small'});
            await snap(page, 'dt-01-highlights-list-manager', {h1, h2});
            await visitor();
            const h = await home(page, app, A.path, 'dt-02-home-default-theme-visitor');
            const dflt = await page.evaluate(() => ({
                highlights: [...document.querySelectorAll('.highlights .swiper-slide, .pkp_highlights .swiper-slide, [class*="highlight"] .swiper-slide')].map((e) => e.innerText.replace(/\s+/g, ' ').trim().slice(0, 80)),
                announcements: [...document.querySelectorAll('.cmp_announcements article, .obj_announcement_summary')].map((e) => (e.querySelector('h2,h3,h4') || e).innerText.trim()),
            }));
            fact('deftheme', {h1, h2, ...dflt, homeMainStart: flat(h.s.text.main, 600)});
        });

        // ============================================================ hlform: what "Add Highlight" says about the picture (A18's last sentence); "Cancel"
        if (on('hlform')) await sect('hlform', async () => {
            await asUser(mgr(A));
            await openWebsite(page, app, A.path, 'setup', 'Highlights');
            await page.locator('.highlightsListPanel').getByRole('button', {name: 'Add Highlight', exact: true}).click();
            const dlg = page.locator('[role="dialog"]:visible').last();
            await dlg.locator('.pkpFormPage__footer').waitFor({timeout: T});
            await idle(page); await sleep(500);
            const s = await snap(page, 'hf-01-add-highlight-window');
            const image = await dlg.locator('.pkpFormField').filter({hasText: /Image/}).first().innerText().catch(() => null);
            await dlg.getByRole('button', {name: 'Cancel', exact: true}).click().catch(() => {});
            fact('hlform', {image: flat(image, 400), dialog: flat(s.text.dialog, 1200)});
        });

        // ============================================================ switch: choose Eidos on every scratch journal (the "Theme" list, "Save")
        if (on('switch')) await sect('switch', async () => {
            for (const key of ['A', 'Z', 'S1', 'S9', 'B']) {
                const C = S[key];
                await asUser(mgr(C));
                if (!C.eidosSeeded) {
                    await openWebsite(page, app, C.path, 'plugins');
                    const row = page.locator('tr.gridRow').filter({hasText: /Eidos/}).first();
                    await row.waitFor({timeout: T});
                    await row.locator('input[type=checkbox]').first().check();
                    await idle(page); await sleep(800);
                    await snap(page, `sw-${key}-00-plugins-eidos-ticked`);
                }
                let panel = await openTheme(page, app, C.path);
                const sel = panel.locator('select').first();
                const options = await sel.evaluate((s) => [...s.options].map((o) => ({v: o.value, t: o.text.trim()})));
                await sel.selectOption('eidos');
                await sleep(1000); await idle(page);
                if (key === 'A') {
                    await snap(page, 'sw-A-01-theme-eidos-chosen-unsaved');
                    fact('A-blocks-before-first-save', await readBlocksField(panel));
                }
                const r = await saveTheme(page, panel);
                panel = await openTheme(page, app, C.path);
                const f = await readBlocksField(panel);
                if (key === 'A') {
                    await snap(page, 'sw-A-02-theme-after-save-reload');
                    await loc(page, 'Theme tab (Eidos): the "Homepage Blocks" field', blocksField(panel));
                    await loc(page, 'Theme tab (Eidos): the "Search" box of "Homepage Blocks"', blocksField(panel).locator('input[value="homepage-blocks.search"]'));
                    await loc(page, 'Theme tab (Eidos): "Increase position of Search"', blocksField(panel).getByRole('button', {name: 'Increase position of Search'}));
                    fact('A-theme-form-after-save', await readThemeForm(panel));
                }
                fact(`switch-${key}`, {options, save: r, blocks: f});
            }
            S.switched = true; save();
        });

        // ============================================================ defaults13: A's home on Eidos's defaults (Rules 13, 14; A14)
        if (on('defaults13')) await sect('defaults13', async () => {
            await visitor();
            const h = await home(page, app, A.path, 'd13-01-home-eidos-defaults-visitor');
            fact('d13-home', {order: h.d.order, highlightsShown: !!blockOf(h.d, 'highlights'), homepageChildren: h.d.homepageChildren,
                announcement: blockOf(h.d, 'announcement'), about: blockOf(h.d, 'about') && blockOf(h.d, 'about').text, how: blockOf(h.d, 'how-to-submit'),
                tocHead: blockOf(h.d, 'issue-toc') && flat(blockOf(h.d, 'issue-toc').text, 400), footer: h.d.footer});
            await loc(page, 'Home (Eidos): the "Latest Announcement" block', page.locator('section.homepage-block-announcement'));
            await loc(page, 'Home (Eidos): the "How to Submit" block', page.locator('section.homepage-block-how-to-submit'));
            await loc(page, 'Home (Eidos): the "About the Journal with Homepage Menu" block', page.locator('section.homepage-block-about'));
            await loc(page, 'Home (Eidos): the "Current Issue (Table of Contents)" block', page.locator('section.homepage-block-issue-toc'));
        });

        // ============================================================ blocks: Highlights and Search ticked, Search on top; every box unticked (Rule 14)
        if (on('blocks')) await sect('blocks', async () => {
            const out = {};
            await asUser(mgr(A));
            let panel = await openTheme(page, app, A.path);
            const before = await readBlocksField(panel);
            const f = blocksField(panel);
            await f.locator('input[value="homepage-blocks.highlights"]').check();
            await f.locator('input[value="homepage-blocks.search"]').check();
            await sleep(300);
            out.afterTick = await readBlocksField(panel);
            for (let g = 0; g < 15; g++) {
                const order = await f.locator('input[type=checkbox]').evaluateAll((els) => els.map((e) => e.value));
                if (order[0] === 'homepage-blocks.search') break;
                await f.getByRole('button', {name: 'Increase position of Search', exact: true}).click();
                await sleep(150);
            }
            out.afterMove = await readBlocksField(panel);
            await snap(page, 'bl-01-theme-search-top-unsaved');
            out.save1 = await saveTheme(page, panel);
            out.sameRead = await readBlocksField(panel);
            panel = await openTheme(page, app, A.path);
            out.reloadRead = await readBlocksField(panel);
            await snap(page, 'bl-02-theme-search-top-saved-reload');
            await visitor();
            const h = await home(page, app, A.path, 'bl-03-home-search-top-visitor');
            out.homeOrder = h.d.order;
            // a ticked box moved down below unticked ones: does the home page follow?
            await asUser(mgr(A));
            panel = await openTheme(page, app, A.path);
            for (const v of BLOCK_IDS) { const b = blocksField(panel).locator(`input[value="${v}"]`); if (await b.isChecked()) { await b.click(); await sleep(100); } }
            out.allUnticked = await readBlocksField(panel);
            out.save2 = await saveTheme(page, panel);
            out.storedAfterNone = sql(app, `SELECT setting_value FROM plugin_settings WHERE context_id = ${A.id} AND plugin_name LIKE 'eidos%' AND setting_name = 'homepageBlocks'`);
            panel = await openTheme(page, app, A.path);
            out.reloadNone = await readBlocksField(panel);
            await snap(page, 'bl-04-theme-none-saved-reload');
            await visitor();
            const hn = await home(page, app, A.path, 'bl-05-home-no-blocks-visitor');
            out.none = {order: hn.d.order, homepageChildren: hn.d.homepageChildren, homepageText: hn.d.homepageText, bodyChildren: hn.d.bodyChildren, mainText: flat(hn.s.text.main, 1500)};
            // the tab left with an unsaved change: another tab, then another page
            await asUser(mgr(A));
            panel = await openTheme(page, app, A.path);
            await blocksField(panel).locator('input[value="homepage-blocks.recent-issues"]').check();
            const t0 = Date.now();
            await page.locator('#setup-button').first().click(); await idle(page); await sleep(800);
            out.leaveTab = {dialogs: dialogs.filter((d) => d.at >= t0), url: page.url()};
            await snap(page, 'bl-06-theme-unsaved-then-setup-tab', out.leaveTab);
            await page.locator('#appearance-button').first().click(); await idle(page);
            await page.locator('[role="tabpanel"]#appearance').getByRole('tab', {name: 'Theme', exact: true}).click(); await idle(page); await sleep(500);
            out.backOnTheme = await readBlocksField(page.locator('[role="tabpanel"]#theme').first());
            const t1 = Date.now();
            await page.goto(app.url(`/index.php/${A.path}/en/management/settings/context`)); await idle(page);
            out.leavePage = {dialogs: dialogs.filter((d) => d.at >= t1), url: page.url()};
            panel = await openTheme(page, app, A.path);
            out.afterLeave = await readBlocksField(panel);
            await snap(page, 'bl-07-theme-after-leaving-unsaved');
            const brief = (x) => x && x.options ? x.options.map((o) => `${o.checked ? '[x]' : '[ ]'} ${o.label}`) : x;
            fact('blocks', {before: brief(before), afterTick: brief(out.afterTick), afterMove: brief(out.afterMove), save1: out.save1, sameRead: brief(out.sameRead), reloadRead: brief(out.reloadRead), homeOrder: out.homeOrder,
                save2: out.save2, storedAfterNone: out.storedAfterNone, reloadNone: brief(out.reloadNone), none: out.none, leaveTab: out.leaveTab, backOnTheme: brief(out.backOnTheme), leavePage: out.leavePage, afterLeave: brief(out.afterLeave)});
        });

        // ============================================================ all: every block ticked in the list's own order; each block read (Rules 15–21)
        if (on('all')) await sect('all', async () => {
            await asUser(mgr(A));
            let panel = await openTheme(page, app, A.path);
            const set = await setBlocks(page, panel, BLOCK_IDS);
            const sv = await saveTheme(page, panel);
            panel = await openTheme(page, app, A.path);
            const reread = await readBlocksField(panel);
            await snap(page, 'al-00-theme-all-ticked-reload');
            fact('all-set', {save: sv, set: set && set.options.map((o) => `${o.checked ? '[x]' : '[ ]'} ${o.label}`), reread: reread && reread.options.map((o) => `${o.checked ? '[x]' : '[ ]'} ${o.label}`)});
            // three permission levels: the manager (signed in), a reader, a visitor
            const hm = await home(page, app, A.path, 'al-01-home-all-manager');
            await asUser(`${A.tag}rdr`);
            const hr = await home(page, app, A.path, 'al-02-home-all-reader');
            await visitor();
            const h = await home(page, app, A.path, 'al-03-home-all-visitor');
            fact('all-levels', {manager: hm.d.order, reader: hr.d.order, visitor: h.d.order,
                diffText: {mgrHeader: hm.d.header, rdrHeader: hr.d.header, visHeader: h.d.header}, sameMain: hm.d.homepageText === h.d.homepageText && hr.d.homepageText === h.d.homepageText});
            const d = h.d;
            for (const slug of ['announcement', 'highlights', 'issue-summary', 'latest-articles', 'latest-articles-by-category', 'search', 'categories', 'recent-issues', 'how-to-submit', 'about', 'issue-toc']) {
                const b = blockOf(d, slug);
                fact(`block-${slug}`, b ? {text: flat(b.text, 1800), headings: b.headings, links: b.links.slice(0, 30), buttons: b.buttons, inputs: b.inputs, imgs: b.imgs, svgs: b.svgs, height: b.height} : null);
            }
            await loc(page, 'Home (Eidos): the "Search" block\'s box', page.locator('#homepage-block-search-input'));
            await loc(page, 'Home (Eidos): "Latest Publications" items', page.locator('.homepage-block-latest-articles-list-item'));
            await loc(page, 'Home (Eidos): the highlights slider', page.locator('section.homepage-block-highlights .swiper'));
            await loc(page, 'Home (Eidos): "Recent Issues" slides', page.locator('section.homepage-block-recent-issues .swiper-slide'));
            await loc(page, 'Home (Eidos): "View Latest Issue"', page.locator('section.homepage-block-issue-summary').getByRole('link', {name: 'View Latest Issue'}));

            // the announcement: newest? "Read More"?
            const annLinks = (blockOf(d, 'announcement') || {links: []}).links;
            // the latest articles: count, order, per-item
            const latest = await page.locator('.homepage-block-latest-articles-list-item').evaluateAll((els) => els.map((e) => ({text: e.innerText.replace(/\s+/g, ' ').trim().slice(0, 300),
                links: [...e.querySelectorAll('a')].map((a) => `${a.innerText.replace(/\s+/g, ' ').trim()} -> ${a.getAttribute('href')}`)})));
            fact('latest-items', {count: latest.length, items: latest});
            const byCat = await page.locator('.homepage-block-latest-articles-by-category-list-item').evaluateAll((els) => els.map((e) => ({text: e.innerText.replace(/\s+/g, ' ').trim().slice(0, 500),
                articles: e.querySelectorAll('.homepage-block-latest-articles-by-category-article').length,
                links: [...e.querySelectorAll('a')].map((a) => `${a.innerText.replace(/\s+/g, ' ').trim()} [${a.getAttribute('aria-label') || ''}] -> ${a.getAttribute('href')}`)})));
            fact('bycat-items', byCat);
            const cats = await page.locator('.homepage-block-categories-list-item').evaluateAll((els) => els.map((e) => ({text: e.innerText.replace(/\s+/g, ' ').trim().slice(0, 300),
                links: [...e.querySelectorAll('a')].map((a) => `${a.innerText.replace(/\s+/g, ' ').trim()} -> ${a.getAttribute('href')}`)})));
            const catCls = await page.locator('section.homepage-block-categories').getAttribute('class').catch(() => null);
            fact('categories-items', {cls: catCls, items: cats});
            const recent = await page.evaluate(() => {
                const b = document.querySelector('section.homepage-block-recent-issues'); if (!b) return null;
                return {slides: [...b.querySelectorAll('.swiper-slide')].map((s) => ({h: (s.querySelector('h3') || {}).textContent?.trim(), href: (s.querySelector('a') || {}).getAttribute?.('href'), img: !!s.querySelector('img'), placeholder: !s.querySelector('img') ? (s.querySelector('a') || s).innerHTML.slice(0, 120) : null})),
                    prev: (b.querySelector('.swiper-button-prev') || {}).getAttribute?.('aria-label'), next: (b.querySelector('.swiper-button-next') || {}).getAttribute?.('aria-label'),
                    bullets: [...b.querySelectorAll('.swiper-pagination-bullet')].map((x) => x.getAttribute('aria-label'))};
            });
            fact('recent-A', recent);
            // the issue summary: cover, vol/no, year, title, description, buttons and their targets; the fade
            const sum = await page.evaluate(() => {
                const b = document.querySelector('section.homepage-block-issue-summary'); if (!b) return null;
                const dsc = b.querySelector('.issue-summary-description');
                const after = dsc ? getComputedStyle(dsc, '::after') : null;
                const r = dsc ? dsc.getBoundingClientRect() : null;
                return {vol: (b.querySelector('.issue-summary-vol') || {}).innerText, year: (b.querySelector('.issue-summary-year') || {}).innerText, title: (b.querySelector('.issue-summary-title') || {}).innerText,
                    cover: (b.querySelector('img') || {}).src || null, desc: dsc ? dsc.innerText : null, descBox: r ? [Math.round(r.width), Math.round(r.height)] : null,
                    after: after ? {content: after.content, position: after.position, top: after.top, bottom: after.bottom, height: after.height, background: after.backgroundImage.slice(0, 200)} : null,
                    buttons: [...b.querySelectorAll('a')].map((a) => `${a.innerText.trim()} -> ${a.getAttribute('href')}`)};
            });
            fact('issue-summary', sum);
            for (const [w, hgt] of [[1280, 900], [390, 844], [1440, 900]]) {
                await page.setViewportSize({width: w, height: hgt}); await sleep(500);
                const blk = page.locator('section.homepage-block-issue-summary');
                if (await blk.count()) await blk.screenshot({path: outFile(`al-issue-summary-${w}.png`)}).catch(() => {});
                const hl = page.locator('section.homepage-block-highlights');
                if (await hl.count()) await hl.screenshot({path: outFile(`al-highlights-${w}.png`)}).catch(() => {});
                const hr2 = await page.evaluate(() => {
                    const b = document.querySelector('section.homepage-block-highlights'); if (!b) return null;
                    const cs = (e) => (e ? getComputedStyle(e) : null);
                    const slides = [...b.querySelectorAll('.swiper-slide')].map((s) => {
                        const img = s.querySelector('img'); const r = img && img.getBoundingClientRect(); const c = cs(img);
                        let shownW = null, shownH = null;
                        if (img && img.naturalWidth) { const sc = Math.max(r.width / img.naturalWidth, r.height / img.naturalHeight); shownW = +(r.width / (img.naturalWidth * sc)).toFixed(3); shownH = +(r.height / (img.naturalHeight * sc)).toFixed(3); }
                        return {cls: s.className, active: s.classList.contains('swiper-slide-active'), title: (s.querySelector('.swiper-slide-title') || {}).innerText, desc: (s.querySelector('.swiper-slide-desc') || {}).innerText,
                            button: s.querySelector('.swiper-slide-button') ? `${s.querySelector('.swiper-slide-button').innerText.trim()} -> ${s.querySelector('.swiper-slide-button').getAttribute('href')}` : null,
                            img: img ? {natural: [img.naturalWidth, img.naturalHeight], box: [Math.round(r.width), Math.round(r.height), Math.round(r.top)], objectFit: c.objectFit, aspect: c.aspectRatio, visibleFraction: [shownW, shownH]} : null};
                    });
                    const btn = (sel) => { const e = b.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return {aria: e.getAttribute('aria-label'), color: cs(e).color, disabled: e.classList.contains('swiper-button-disabled'), box: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]}; };
                    const img0 = b.querySelector('.swiper-slide-active img') || b.querySelector('img'); const ir = img0 ? img0.getBoundingClientRect() : null;
                    return {blockBg: cs(b).backgroundColor, blockColor: cs(b).color, slides, prev: btn('.swiper-button-prev'), next: btn('.swiper-button-next'), imgBox: ir ? [Math.round(ir.left), Math.round(ir.top), Math.round(ir.width), Math.round(ir.height)] : null,
                        bullets: [...b.querySelectorAll('.swiper-pagination-bullet')].map((x) => { const r = x.getBoundingClientRect(); return {aria: x.getAttribute('aria-label'), bg: cs(x).backgroundColor, opacity: cs(x).opacity, active: x.classList.contains('swiper-pagination-bullet-active'), box: [Math.round(r.left), Math.round(r.top)]}; })};
                });
                fact(`highlights-${w}`, hr2);
                const sm = await page.evaluate(() => { const d = document.querySelector('section.homepage-block-issue-summary .issue-summary-description'); if (!d) return null; const r = d.getBoundingClientRect(); const a = getComputedStyle(d, '::after'); return {box: [Math.round(r.width), Math.round(r.height)], afterTop: a.top, afterHeight: a.height, afterBg: a.backgroundImage.slice(0, 160), lineHeight: getComputedStyle(d).lineHeight}; });
                fact(`issue-summary-${w}`, sm);
            }
            await page.setViewportSize({width: 1280, height: 900});
            // the highlights slider: press "Next slide", then "Previous slide"
            const hl = page.locator('section.homepage-block-highlights');
            if (await hl.count()) {
                await hl.scrollIntoViewIfNeeded();
                const nextB = hl.locator('.swiper-button-next');
                await nextB.click().catch((e) => log('next click', flat(e.message, 120)));
                await sleep(800);
                const afterNext = await hl.locator('.swiper-slide-active .swiper-slide-title').innerText().catch(() => null);
                await hl.screenshot({path: outFile('al-highlights-after-next.png')}).catch(() => {});
                await hl.locator('.swiper-button-prev').click().catch((e) => log('prev click', flat(e.message, 120)));
                await sleep(800);
                const afterPrev = await hl.locator('.swiper-slide-active .swiper-slide-title').innerText().catch(() => null);
                fact('highlights-press', {afterNext, afterPrev});
                await snap(page, 'al-04-home-highlights-pressed');
            }
            // "Recent Issues": next, then the first slide's link
            const ri = page.locator('section.homepage-block-recent-issues');
            if (await ri.count()) {
                await ri.locator('.swiper-slide a').first().click();
                await idle(page);
                await snap(page, 'al-05-recent-issue-opened');
                fact('recent-press', {url: page.url(), title: await page.title()});
            }
            // "View Latest Issue" and "View All Issues"
            for (const name of ['View Latest Issue', 'View All Issues']) {
                await page.goto(app.url(`/index.php/${A.path}/en`)); await idle(page);
                const l = page.locator('section.homepage-block-issue-summary').getByRole('link', {name, exact: true});
                if (!(await l.count())) { fact(`press-${name}`, 'absent'); continue; }
                await l.click(); await idle(page);
                const s = await snap(page, `al-06-pressed-${name.replace(/\W+/g, '-').toLowerCase()}`);
                fact(`press-${name}`, {url: page.url(), title: s.title});
            }
            // the "back issues" link of "Latest Publications"
            await page.goto(app.url(`/index.php/${A.path}/en`)); await idle(page);
            const back = page.locator('section.homepage-block-latest-articles').getByRole('link', {name: 'back issues'});
            if (await back.count()) { await back.click(); await idle(page); const s = await snap(page, 'al-07-back-issues-opened'); fact('press-back-issues', {url: page.url(), title: s.title}); }
            // a category card's "View Category" in "Browse by Category"
            await page.goto(app.url(`/index.php/${A.path}/en`)); await idle(page);
            const vc = page.locator('section.homepage-block-categories').getByRole('link', {name: 'View Category'}).first();
            if (await vc.count()) { await vc.click(); await idle(page); const s = await snap(page, 'al-08-view-category-opened'); fact('press-view-category', {url: page.url(), title: s.title}); }
            // the search box: a word, Enter
            await page.goto(app.url(`/index.php/${A.path}/en`)); await idle(page);
            const box = page.locator('#homepage-block-search-input');
            if (await box.count()) {
                await box.fill('Bravo'); await box.press('Enter'); await idle(page);
                const s = await snap(page, 'al-09-search-typed-enter');
                fact('press-search', {url: page.url(), title: s.title, value: await page.locator('input[name="query"], input[type="search"]').first().inputValue().catch(() => null), main: flat(s.text.main, 600)});
            }
            // the current issue's table of contents: block vs the issue page
            await page.goto(app.url(`/index.php/${A.path}/en`)); await idle(page);
            const tocBlock = await page.locator('section.homepage-block-issue-toc').innerText().catch(() => null);
            await page.goto(app.url(`/index.php/${A.path}/en/issue/current`)); await idle(page);
            const s2 = await snap(page, 'al-10-issue-current-page');
            const issueToc = await page.locator('.issue-toc, [class*="issue-toc"]').first().innerText().catch(() => null);
            fact('toc-compare', {block: flat(tocBlock, 2500), issuePage: flat(issueToc, 2500), issueMain: flat(s2.text.main, 2500), blockEndsWithViewAll: /View All Issues\s*$/.test(tocBlock || '')});
            fact('announcement-links', annLinks);
        });

        // ============================================================ toc: "Issue Table of Contents" on galleys, then covers; the block follows?
        if (on('toc')) await sect('toc', async () => {
            const out = {};
            for (const choice of [/galleys|Show galleys|galley/i, /cover/i, /Don't show|Do not show|none/i]) {
                await asUser(mgr(A));
                const panel = await openTheme(page, app, A.path);
                const field = panel.locator('.pkpFormField').filter({hasText: 'Issue Table of Contents'}).first();
                const radios = await field.locator('input[type=radio]').evaluateAll((els) => els.map((e) => ({v: e.value, label: e.closest('label') ? e.closest('label').innerText.trim() : null, checked: e.checked})));
                const target = radios.find((r) => choice.test(`${r.v} ${r.label}`));
                if (!target) { out[String(choice)] = {radios}; continue; }
                await field.locator(`input[value="${target.v}"]`).check();
                const sv = await saveTheme(page, panel);
                await visitor();
                const h = await home(page, app, A.path, `tc-${target.v}-home-visitor`);
                const blk = await page.evaluate(() => { const b = document.querySelector('section.homepage-block-issue-toc'); if (!b) return null; return {imgs: b.querySelectorAll('img').length, galleyLinks: [...b.querySelectorAll('a')].map((a) => a.innerText.trim()).filter((x) => /PDF/.test(x)), text: b.innerText.replace(/\s+/g, ' ').slice(0, 600)}; });
                await page.goto(app.url(`/index.php/${A.path}/en/issue/current`)); await idle(page);
                const ip = await page.evaluate(() => ({imgs: document.querySelectorAll('main img, .page-container img').length, galleyLinks: [...document.querySelectorAll('a')].map((a) => a.innerText.trim()).filter((x) => /^PDF/.test(x)).length}));
                await snap(page, `tc-${target.v}-issue-page`);
                out[target.v] = {radios, save: sv, block: blk, issuePage: ip};
            }
            fact('toc', out);
        });

        // ============================================================ texts: the block texts' defaults, then other texts (Settings bullet 9)
        if (on('texts')) await sect('texts', async () => {
            await asUser(mgr(A));
            let panel = await openTheme(page, app, A.path);
            const form0 = await readThemeForm(panel);
            const want = {
                'How to Submit - Title': 'Write for {$journalName}',
                'How to Submit - Text': 'Send your work to {$journalName} today.',
                'How to Submit - Button': 'Start Here',
                'Latest Publications - Title': 'Newest Work',
                'Latest Publications - Description': 'All new; older ones in <a href="{$url}">the archive</a>.',
                'Search Block - Title': 'Look Up',
                'Search Block - Description': 'Over {$count} items to search.',
                'Browse By Category - Title': 'Our Topics',
                'Browse By Category - Description': 'Topics list; archive at {$url}.',
            };
            const typed = {};
            for (const [lab, val] of Object.entries(want)) {
                const box = panel.locator('.pkpFormField').filter({has: page.locator('label', {hasText: lab})}).locator('input, textarea').first();
                if (!(await box.count())) { typed[lab] = 'absent'; continue; }
                typed[lab] = {before: await box.inputValue()};
                await box.fill(val);
            }
            await snap(page, 'tx-01-theme-texts-typed');
            const sv = await saveTheme(page, panel);
            panel = await openTheme(page, app, A.path);
            const form1 = await readThemeForm(panel);
            await visitor();
            const h = await home(page, app, A.path, 'tx-02-home-texts-visitor');
            const pick = (slug) => { const b = blockOf(h.d, slug); return b ? {head: b.headings.filter((x) => !x.srOnly).map((x) => x.text).slice(0, 2), text: flat(b.text, 300), links: b.links.slice(0, 3)} : null; };
            fact('texts', {form0, typed, save: sv, form1, how: pick('how-to-submit'), latest: pick('latest-articles'), byCat: pick('latest-articles-by-category'), search: pick('search'), cats: pick('categories')});
            // back to the defaults' wording? The texts stay; later phases read what they need.
        });

        // ============================================================ howto: the button
        if (on('howto')) await sect('howto', async () => {
            await visitor();
            await page.goto(app.url(`/index.php/${A.path}/en`)); await idle(page);
            const blk = page.locator('section.homepage-block-how-to-submit');
            const btn = blk.getByRole('link').first();
            const label = await btn.innerText().catch(() => null);
            await loc(page, 'Home (Eidos): the "How to Submit" block\'s button', btn);
            await btn.click(); await idle(page);
            const s = await snap(page, 'ht-01-how-to-submit-pressed');
            fact('howto-press', {label, url: page.url(), title: s.title, h1: await page.locator('h1').first().innerText().catch(() => null)});
        });

        // ============================================================ about: summary, then "Additional Content", the homepage menu, the homepage image beside the text
        if (on('about')) await sect('about', async () => {
            const out = {};
            const aboutRead = async (name) => {
                await visitor();
                const h = await home(page, app, A.path, name);
                const b = blockOf(h.d, 'about');
                const geo = await page.evaluate(() => {
                    const b = document.querySelector('section.homepage-block-about'); if (!b) return null;
                    const img = b.querySelector('img'); const c = b.querySelector('.homepage-block-about-content');
                    const r = (e) => { if (!e) return null; const x = e.getBoundingClientRect(); return [Math.round(x.left), Math.round(x.top), Math.round(x.width), Math.round(x.height)]; };
                    return {cls: b.className, img: img ? {src: img.getAttribute('src'), alt: img.getAttribute('alt'), box: r(img)} : null, content: r(c), menu: [...b.querySelectorAll('nav a, ul a')].map((a) => `${a.innerText.trim()} -> ${a.getAttribute('href')}`)};
                });
                return {order: h.d.order, about: b ? flat(b.text, 600) : null, geo, footer: flat(h.d.footer, 500), headerImgs: await page.locator('header img').evaluateAll((els) => els.map((e) => e.getAttribute('src'))).catch(() => [])};
            };
            out.summary = await aboutRead('ab-01-home-summary-visitor');
            // "Additional Content" (Appearance › Advanced)
            await asUser(mgr(A));
            await openWebsite(page, app, A.path, 'appearance', 'Advanced');
            const adv = page.locator('[role="tabpanel"]#appearance form').filter({hasText: 'Additional Content'}).first();
            const fld = adv.locator('.pkpFormField').filter({hasText: 'Additional Content'}).first();
            await richType(page, fld, 'K2 Additional Content text.');
            await snap(page, 'ab-02-advanced-additional-typed');
            out.advSave = await saveVueForm(page, adv);
            out.additional = await aboutRead('ab-03-home-additional-visitor');
            // About unticked while "Additional Content" is set: nothing else shows it (Rule 14)
            await asUser(mgr(A));
            let panel = await openTheme(page, app, A.path);
            const ab = blocksField(panel).locator('input[value="homepage-blocks.about"]');
            await ab.uncheck(); out.untickSave = await saveTheme(page, panel);
            await visitor();
            const hu = await home(page, app, A.path, 'ab-04-home-about-unticked-visitor');
            out.aboutUnticked = {order: hu.d.order, shows: /K2 Additional Content/.test(hu.s.text.main || '') || /K2 Additional Content/.test(hu.d.footer || ''), summaryInFooter: /K2 Journal Summary/.test(hu.d.footer || '')};
            await asUser(mgr(A));
            panel = await openTheme(page, app, A.path);
            await blocksField(panel).locator('input[value="homepage-blocks.about"]').check(); out.retickSave = await saveTheme(page, panel);
            // a menu in the "homepage" area (Setup › Navigation › "Add Menu")
            if (!A.menuDone) try {
                await nav.openNav(page, app, A.path, 'en');
                await page.getByRole('link', {name: 'Add Menu', exact: true}).click();
                await nav.waitMenuWindow(page);
                const w = nav.menuWindow(page);
                out.areas = await w.locator('select[name="areaName"]').evaluate((s) => [...s.options].map((o) => `${o.value}=${o.text.trim()}`)).catch(() => null);
                await w.locator('input[name^="title"]').first().fill('K2 Homepage Menu');
                await w.locator('select[name="areaName"]').selectOption('homepage');
                const p0 = await nav.panels(page);
                const first = (p0.unassigned.items || [])[0];
                out.menuItem = first ? first.title : null;
                if (first) out.assigned = await nav.assignTop(page, first.title);
                await snap(page, 'ab-05-add-menu-homepage-area');
                out.menuSave = await nav.saveMenu(page);
                A.menuDone = true; save();
            } catch (e) { out.menuError = flat(e.message, 300); }
            out.menu = await aboutRead('ab-06-home-menu-visitor');
            // the homepage image and a page footer (Appearance › Setup), then "Don't show…"
            await asUser(mgr(A));
            await openWebsite(page, app, A.path, 'appearance', 'Setup');
            const setupForm = page.locator('[role="tabpanel"]#appearance form').filter({hasText: 'Page Footer'}).first();
            const imgField = setupForm.locator('.pkpFormField').filter({hasText: /Homepage Image/i}).first();
            const up = page.waitForResponse((r) => /temporaryFiles/.test(r.url()) && r.request().method() === 'POST', {timeout: T}).catch(() => null);
            await imgField.waitFor({timeout: T}).catch(() => {});
            out.fileInputs = await page.locator('input[type=file]').evaluateAll((els) => els.map((e) => e.id));
            await page.locator('input[type=file][id*="homepageImage"]').first().setInputFiles(path.join(FIX, 'figure.png'));
            out.imgUpload = (await up)?.status() ?? null;
            await idle(page); await sleep(800);
            await imgField.locator('input.pkpFormField--uploadImage__altTextInput, input[type=text]').first().fill('K2 homepage image').catch(() => {});
            const footerField = setupForm.locator('.pkpFormField').filter({hasText: 'Page Footer'}).first();
            await richType(page, footerField, 'K2 Page Footer text.');
            await snap(page, 'ab-07-appearance-setup-typed');
            out.setupSave = await saveVueForm(page, setupForm);
            out.withImageAbove = await aboutRead('ab-08-home-image-above-visitor');
            await asUser(mgr(A));
            panel = await openTheme(page, app, A.path);
            const pos = panel.locator('.pkpFormField').filter({hasText: 'Homepage Image Position'}).first();
            out.positions = await pos.locator('input[type=radio]').evaluateAll((els) => els.map((e) => `${e.value}=${e.closest('label') ? e.closest('label').innerText.trim() : ''}`));
            await pos.getByRole('radio', {name: /Don.t show/}).check();
            out.posSave = await saveTheme(page, panel);
            out.imageNone = await aboutRead('ab-09-home-image-none-visitor');
            for (const [w, h] of [[390, 844], [1440, 900]]) {
                await page.setViewportSize({width: w, height: h}); await sleep(400);
                await page.locator('section.homepage-block-about').screenshot({path: outFile(`ab-about-none-${w}.png`)}).catch(() => {});
            }
            await page.setViewportSize({width: 1280, height: 900});
            await page.locator('section.homepage-block-about').screenshot({path: outFile('ab-about-none-1280.png')}).catch(() => {});
            fact('about', out);
        });

        // ============================================================ ann: "Display on Homepage" 3, then empty, then announcements off (Rule 21, A15)
        if (on('ann')) await sect('ann', async () => {
            const out = {};
            const annRead = async (name) => {
                await visitor();
                const h = await home(page, app, A.path, name);
                const b = blockOf(h.d, 'announcement');
                return b ? {text: flat(b.text, 500), headings: b.headings, links: b.links} : null;
            };
            out.three = await annRead('an-01-home-display-3-visitor');
            const setAnn = async (enable, num, name) => {
                await asUser(mgr(A));
                await openWebsite(page, app, A.path, 'setup', 'Announcements');
                const form = page.locator('[role="tabpanel"]#setup form').filter({hasText: 'Enable announcements'}).first();
                const box = form.getByRole('checkbox').first();
                if ((await box.isChecked()) !== enable) await box.click();
                await sleep(300);
                const numBox = form.locator('input[name="numAnnouncementsHomepage"], input[type=number]').first();
                if (enable && (await numBox.count())) await numBox.fill(num);
                await snap(page, `${name}-form`);
                return saveVueForm(page, form);
            };
            out.saveEmpty = await setAnn(true, '', 'an-02');
            out.empty = await annRead('an-03-home-display-empty-visitor');
            out.saveZero = await setAnn(true, '0', 'an-04');
            out.zero = await annRead('an-05-home-display-0-visitor');
            out.saveOne = await setAnn(true, '1', 'an-06');
            out.one = await annRead('an-07-home-display-1-visitor');
            out.saveOff = await setAnn(false, '', 'an-08');
            out.off = await annRead('an-09-home-announcements-off-visitor');
            // "Read More" pressed (announcements back on with 3)
            out.saveBack = await setAnn(true, '3', 'an-10');
            await visitor();
            await page.goto(app.url(`/index.php/${A.path}/en`)); await idle(page);
            const rm = page.locator('section.homepage-block-announcement a').filter({hasText: /Read More/i}).first();
            if (await rm.count()) { await rm.click(); await idle(page); const s = await snap(page, 'an-11-read-more-opened'); out.readMore = {url: page.url(), title: s.title}; }
            fact('ann', out);
        });

        // ============================================================ a9: the raw keys (narrow menu button, a sub-category's parent link, the empty announcements page)
        if (on('a9')) await sect('a9', async () => {
            const out = {};
            await visitor();
            await page.setViewportSize({width: 390, height: 844});
            await page.goto(app.url(`/index.php/${A.path}/en`)); await idle(page);
            await snap(page, 'a9-01-home-390-visitor');
            out.home390 = await rawKeys(page);
            out.menuButton = await page.locator('header button').evaluateAll((els) => els.filter((e) => e.getClientRects().length).map((e) => ({text: e.innerText.trim(), aria: e.getAttribute('aria-label')}))).catch(() => null);
            await page.setViewportSize({width: 1280, height: 900});
            await page.goto(app.url(`/index.php/${A.path}/en/catalog/category/catsub`)); await idle(page);
            await snap(page, 'a9-02-subcategory-page-visitor');
            out.sub = await rawKeys(page);
            out.subParentLinks = await page.locator('a[href*="catone"]').evaluateAll((els) => els.map((a) => ({text: a.innerText.trim(), aria: a.getAttribute('aria-label'), href: a.getAttribute('href')})));
            await page.goto(app.url(`/index.php/${Z.path}/en/announcement`)); await idle(page);
            await snap(page, 'a9-03-announcements-none-visitor');
            out.annNone = await rawKeys(page);
            fact('a9', out);
        });

        // ============================================================ counts: the "Search" sentence at 0, 1, 9, 11, 25 published; Z's empty blocks (Rules 14, 17, 19)
        if (on('counts')) await sect('counts', async () => {
            const out = {};
            const searchOf = (d) => { const b = blockOf(d, 'search'); return b ? flat(b.text, 200) : null; };
            // Z: every block ticked on a journal with nothing
            await asUser(mgr(Z));
            let panel = await openTheme(page, app, Z.path);
            await setBlocks(page, panel, BLOCK_IDS);
            out.zSave = await saveTheme(page, panel);
            await visitor();
            const hz = await home(page, app, Z.path, 'ct-01-Z-all-blocks-visitor');
            out.Z = {order: hz.d.order, blocks: hz.d.blocks.map((b) => ({cls: b.cls, height: b.height, text: flat(b.text, 200)})), search: searchOf(hz.d), homepageChildren: hz.d.homepageChildren};
            for (const w of [1280]) await page.locator('.page-homepage').screenshot({path: outFile(`ct-Z-home-${w}.png`)}).catch(() => {});
            for (const [key, C] of [['S1', S1], ['S9', S9]]) {
                await asUser(mgr(C));
                panel = await openTheme(page, app, C.path);
                await setBlocks(page, panel, ['homepage-blocks.search', 'homepage-blocks.issue-summary', 'homepage-blocks.issue-toc']);
                out[`${key}Save`] = await saveTheme(page, panel);
                await visitor();
                const h = await home(page, app, C.path, `ct-02-${key}-visitor`);
                out[key] = {search: searchOf(h.d), order: h.d.order, summary: blockOf(h.d, 'issue-summary') ? flat(blockOf(h.d, 'issue-summary').text, 300) : null};
            }
            await visitor();
            const h11 = await home(page, app, A.path, 'ct-03-A-11-visitor');
            out.A11 = searchOf(h11.d);
            // fourteen more on A: 25
            if ((A.published || 11) < 25) {
                for (let i = 11; i < 25; i++) await publish(app, A, i, {issue: {volume: 1, number: 2, year: 2025}, date: dayStr(2025, 7, i - 10), galley: false});
                A.published = 25; save();
            }
            const h25 = await home(page, app, A.path, 'ct-04-A-25-visitor');
            out.A25 = searchOf(h25.d);
            out.A25latest = await page.locator('.homepage-block-latest-articles-list-item').count();
            fact('counts', out);
        });

        // ============================================================ cont: "Latest Publications" with articles published without an issue
        // (the workflow's "Publish" › "Don't Assign To An Issue" › "Confirm" › "Publish"), ten of them: what the block lists
        if (on('cont')) await sect('cont', async () => {
            const out = {published: []};
            const {PublicationScreen} = require(path.join(app.suiteDir, 'pages', 'PublicationMetadataPages.js'));
            const N = Number(process.env.CONT_N || 10);
            A.cont = A.cont || [];
            await asUser(mgr(A));
            {
                const panel = await openTheme(page, app, A.path);
                const f = await readBlocksField(panel);
                if (!f.options.find((o) => o.value === 'homepage-blocks.latest-articles').checked) {
                    await blocksField(panel).locator('input[value="homepage-blocks.latest-articles"]').check();
                    out.tickLatest = await saveTheme(page, panel);
                }
            }
            for (let i = A.cont.length; i < N; i++) {
                const r = await app.api.createSubmission({tag: `${A.tag}c${i}`, context: A.path, submitter: `${A.tag}au`, title: `K2 Issueless ${WORDS[i]} ${i}`,
                    submitted: true, section: i % 2 ? 'REV' : 'ART', galleys: [{label: 'PDF', file: 'article.pdf'}]});
                const pub = new PublicationScreen(page, A.path);
                try {
                    await pub.gotoWorkflow(r.submissionId);
                    await pub.openEntry('Title & Abstract');
                    await pub.publish();
                    A.cont.push(r.submissionId); save();
                    out.published.push(r.submissionId);
                    if (i === 0) await snap(page, 'co-01-workflow-published-issueless');
                } catch (e) { out[`err${i}`] = flat(e.message, 300); await snap(page, `co-err-${i}`); break; }
                await sleep(1100); // a second apart: the publication dates order the list
            }
            await visitor();
            const h = await home(page, app, A.path, 'co-02-home-issueless-visitor');
            out.order = h.d.order;
            out.latest = await page.locator('.homepage-block-latest-articles-list-item').evaluateAll((els) => els.map((e) => ({text: e.innerText.replace(/\s+/g, ' ').trim().slice(0, 240),
                links: [...e.querySelectorAll('a')].map((a) => `${a.innerText.replace(/\s+/g, ' ').trim()} -> ${a.getAttribute('href')}`)})));
            const b = blockOf(h.d, 'latest-articles');
            out.block = b ? {headings: b.headings, links: b.links.slice(0, 4), text: flat(b.text, 400)} : null;
            out.search = blockOf(h.d, 'search') ? flat(blockOf(h.d, 'search').text, 200) : null;
            if (b) {
                await page.locator('section.homepage-block-latest-articles').screenshot({path: outFile('co-latest-1280.png')}).catch(() => {});
                await loc(page, 'Home (Eidos): a "Latest Publications" item\'s download button', page.locator('.homepage-block-latest-articles-list-item').first().getByRole('link', {name: /PDF|Download/}));
                const back = page.locator('section.homepage-block-latest-articles').getByRole('link', {name: /back issues|archive/});
                if (await back.count()) { await back.first().click(); await idle(page); const s = await snap(page, 'co-03-back-issues-pressed'); out.back = {url: page.url(), title: s.title}; }
            }
            fact('cont', out);
        });

        // ============================================================ contorder: two issueless articles, the earlier-submitted one published last:
        // which tops "Latest Publications" (publication date or submission date)?
        if (on('contorder')) await sect('contorder', async () => {
            const out = {};
            const {PublicationScreen} = require(path.join(app.suiteDir, 'pages', 'PublicationMetadataPages.js'));
            await asUser(mgr(A));
            const early = await app.api.createSubmission({tag: `${A.tag}oe`, context: A.path, submitter: `${A.tag}au`, title: 'K2 Order Submitted First', submitted: true, dateSubmitted: '2020-01-01', galleys: [{label: 'PDF', file: 'article.pdf'}]})
                .catch(() => app.api.createSubmission({tag: `${A.tag}oe2`, context: A.path, submitter: `${A.tag}au`, title: 'K2 Order Submitted First', submitted: true, galleys: [{label: 'PDF', file: 'article.pdf'}]}));
            await sleep(1500);
            const late = await app.api.createSubmission({tag: `${A.tag}ol`, context: A.path, submitter: `${A.tag}au`, title: 'K2 Order Submitted Second', submitted: true, galleys: [{label: 'PDF', file: 'article.pdf'}]});
            for (const id of [late.submissionId, early.submissionId]) {
                const pub = new PublicationScreen(page, A.path);
                await pub.gotoWorkflow(id); await pub.openEntry('Title & Abstract'); await pub.publish();
                await sleep(1500);
            }
            out.dates = sql(app, `SELECT s.submission_id, s.date_submitted, p.date_published FROM submissions s JOIN publications p ON p.publication_id = s.current_publication_id WHERE s.submission_id IN (${early.submissionId}, ${late.submissionId})`);
            await visitor();
            await home(page, app, A.path, 'cor-01-home-order-visitor');
            out.latest = await page.locator('.homepage-block-latest-articles-list-item h3').allInnerTexts();
            fact('contorder', out);
        });

        // ============================================================ longdesc: "Current Issue (Summary)" with a long description (the other end of A17's axis)
        if (on('longdesc')) await sect('longdesc', async () => {
            const cur = (A.issues || []).find((i) => String(i.number) === '2');
            await asUser(mgr(A));
            {
                const panel = await openTheme(page, app, A.path);
                const box = blocksField(panel).locator('input[value="homepage-blocks.issue-summary"]');
                if (!(await box.isChecked())) { await box.check(); await saveTheme(page, panel); }
            }
            const long = Array.from({length: 14}, (_, k) => `<p>Paragraph ${k + 1} of a long issue description, with <strong>bold</strong> words in it.</p>`).join('');
            sql(app, `UPDATE issue_settings SET setting_value = '${long}' WHERE issue_id = ${cur.id} AND locale = 'en' AND setting_name = 'description'`);
            await visitor();
            await home(page, app, A.path, 'ld-01-home-long-description-visitor');
            const d = await page.evaluate(() => { const e = document.querySelector('section.homepage-block-issue-summary .issue-summary-description'); if (!e) return null; const r = e.getBoundingClientRect(); return {box: [Math.round(r.width), Math.round(r.height)], scrollH: e.scrollHeight, html: e.innerHTML.slice(0, 200), strong: e.querySelectorAll('strong').length}; });
            await page.locator('section.homepage-block-issue-summary').screenshot({path: outFile('ld-issue-summary-1280.png')}).catch(() => {});
            sql(app, `UPDATE issue_settings SET setting_value = '<p>A one-line issue description.</p>' WHERE issue_id = ${cur.id} AND locale = 'en' AND setting_name = 'description'`);
            fact('longdesc', d);
        });

        // ============================================================ catlist: B, ten top-level categories and eleven issues (Rule 20)
        if (on('catlist')) await sect('catlist', async () => {
            await asUser(mgr(B));
            const panel = await openTheme(page, app, B.path);
            await setBlocks(page, panel, ['homepage-blocks.categories', 'homepage-blocks.recent-issues', 'homepage-blocks.latest-articles-by-category', 'homepage-blocks.issue-summary']);
            const sv = await saveTheme(page, panel);
            await visitor();
            const h = await home(page, app, B.path, 'cl-01-B-home-visitor');
            const cats = blockOf(h.d, 'categories');
            const ri = await page.evaluate(() => {
                const b = document.querySelector('section.homepage-block-recent-issues'); if (!b) return null;
                return {heading: (b.querySelector('h2') || {}).innerText, slides: [...b.querySelectorAll('.swiper-slide')].map((s) => ({h: (s.querySelector('h3') || {}).textContent?.trim(), img: !!s.querySelector('img'), href: (s.querySelector('a') || {}).getAttribute?.('href')})),
                    prev: (b.querySelector('.swiper-button-prev') || {}).getAttribute?.('aria-label'), next: (b.querySelector('.swiper-button-next') || {}).getAttribute?.('aria-label'),
                    bullets: b.querySelectorAll('.swiper-pagination-bullet').length};
            });
            const ri2 = page.locator('section.homepage-block-recent-issues');
            let afterNext = null;
            if (await ri2.count()) {
                await ri2.scrollIntoViewIfNeeded();
                await ri2.screenshot({path: outFile('cl-recent-issues-1280.png')}).catch(() => {});
                await ri2.getByRole('button', {name: 'Next slide'}).click().catch((e) => { afterNext = `click: ${flat(e.message, 120)}`; });
                await sleep(700);
                afterNext = afterNext || await ri2.locator('.swiper-slide-active h3').textContent().catch(() => null);
            }
            fact('catlist', {save: sv, order: h.d.order, catsCls: cats ? cats.cls : null, catsText: cats ? flat(cats.text, 900) : null, catsLinks: cats ? cats.links.length : null,
                byCat: blockOf(h.d, 'latest-articles-by-category') ? flat(blockOf(h.d, 'latest-articles-by-category').text, 1200) : null, recent: ri, afterNext});
        });

        // ============================================================ settings: the other screens' fields on a new journal (Settings bullets 15, 16, 21)
        if (on('settings')) await sect('settings', async () => {
            const out = {};
            await asUser(mgr(Z));
            await openWebsite(page, app, Z.path, 'appearance', 'Setup');
            let s = await snap(page, 'st-01-Z-appearance-setup');
            out.setup = await page.locator('[role="tabpanel"]#appearance form').first().evaluate((f) => {
                const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
                return [...f.querySelectorAll('.pkpFormField')].map((x) => ({label: t(x.querySelector('legend, label'))?.slice(0, 60), checked: [...x.querySelectorAll('input[type=checkbox]:checked')].map((i) => i.value), boxes: x.querySelectorAll('input[type=checkbox]').length,
                    rich: x.querySelector('textarea') ? (x.querySelector('textarea').value || '').slice(0, 100) : undefined, img: !!x.querySelector('img')}));
            }).catch((e) => e.message);
            out.pageFooterMce = await page.evaluate(() => window.tinymce ? window.tinymce.get().map((e) => `${e.id}=${e.getContent().slice(0, 80)}`) : null);
            await openWebsite(page, app, Z.path, 'appearance', 'Advanced');
            s = await snap(page, 'st-02-Z-appearance-advanced');
            out.advancedMce = await page.evaluate(() => window.tinymce ? window.tinymce.get().map((e) => `${e.id}=${e.getContent().slice(0, 80)}`) : null);
            await openWebsite(page, app, Z.path, 'setup', 'Announcements');
            s = await snap(page, 'st-03-Z-setup-announcements');
            out.ann = flat(s.text.main, 600);
            await page.goto(app.url(`/index.php/${Z.path}/en/management/settings/context`)); await idle(page);
            const mb = page.locator('#masthead-button'); if (await mb.count()) { await mb.first().click(); await idle(page); }
            await sleep(600);
            s = await snap(page, 'st-04-Z-journal-masthead');
            out.mastheadMce = await page.evaluate(() => window.tinymce ? window.tinymce.get().map((e) => `${e.id}=${e.getContent().slice(0, 80)}`) : null);
            // a new journal (S1, announcements never set) for "off, empty"
            await asUser(mgr(S1));
            await openWebsite(page, app, S1.path, 'setup', 'Announcements');
            s = await snap(page, 'st-05-S1-setup-announcements-new-journal');
            out.annNew = flat(s.text.main, 600);
            out.annNewBox = await page.locator('[role="tabpanel"]#setup form').filter({hasText: 'Enable announcements'}).first().getByRole('checkbox').first().isChecked().catch(() => null);
            // the footer of Z (no summary, no page footer) and of S1
            await visitor();
            const hz = await home(page, app, Z.path, 'st-06-Z-home-visitor');
            out.zFooter = hz.d.footer;
            fact('settings', out);
        });
    } finally {
        await close();
    }
    log('dialogs seen:', J(dialogs));
});
