// U13 drift sweep SW1202, part `cite` (PART=cite through sw1202.js): what the kept check K3 does not reach of
// "How to Cite" (docs/specs/U13-article-landing-page-and-reading.md, Rule 15, Rule 16's "Publisher Location"
// bullet, Rule 15c's continuous-publication downloads). OJS and OPS; OMP has nothing to drive here (K3's omp
// phases are its control).
//
// Per app one scratch context C (tag prefix u13sw1202c), "Citation Style Language" seeded on, acronym "KSC",
// users mgr (manager), au (author, the submitter), rd (reader). Submissions (submitter au):
//   P  published at seed time (OJS into the published issue Vol. 1 No. 1 (2026)), a PDF galley
//   U  in Production, never published (its preview is read as the manager)
//   H  in Production; the phase `place` publishes (posts) it on screen after "London, U.K." is saved
//   N  (OJS) published with no issue (continuous publication)
//
// PHASES (default all, in this order; state in outFile('ct-state'), so a phase can be re-run alone):
//   seed    the context and submissions above
//   place   manager: "Publisher Location" "London, U.K." › OK; visitor: P's citation in every format, BibTeX, RIS;
//           manager: U's preview in every format; manager publishes H on screen; visitor: H in every format,
//           BibTeX, RIS; manager: "Paris, France" › OK; visitor: H again, P again; manager: U's preview again
//   abbrev  manager: Settings › Journal (Server) › Masthead, the abbreviation box "KSC Abbr." › Save (read after a
//           reload); visitor: P's "ACS", "AMA", "IEEE", "Vancouver", "APA"; manager: U's preview the same; U published
//           on screen, read as the visitor; then the Masthead name changed, P's and U's "APA" read again
//   ris     (OJS) visitor, then the reader: N's "Endnote/Zotero/Mendeley (RIS)" and "BibTeX" downloads
//
// Run twice, each run seeding its own context (the state file carries PROBE_RUN):
//   bin/app-lock.sh shared ojs,ops -- env PART=cite PROBE_RUN=r1 PROBE_FEATURE=U13 PROBE_AGENT=ccsw1202 \
//       node bin/probe.js ojs shared/playwright/checks/U13/SW1202/sw1202.js      (and `ops`; then r2)
// Outputs (.reports/U13/ccsw1202/): ct-facts-<run>-<app>.json, ct-* snapshots and shots. No assertions.
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, idle, tag, outFile, settled} = require('../../../probe');

const ALL = ['seed', 'place', 'abbrev', 'ris'];
const PHASES = process.env.PHASES ? process.env.PHASES.split(',') : ALL;
const on = (p) => PHASES.includes(p);
const flat = (s, n) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n || 800));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T = 30000;
const log = (...a) => console.log('[ct]', ...a);

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs';
    const isOPS = app.name === 'ops';
    if (!isOJS && !isOPS) { log(`${app.name}: nothing to drive`); return; }
    const sf = outFile('ct-state');
    const sc = fs.existsSync(sf) ? JSON.parse(fs.readFileSync(sf, 'utf8')) : {};
    const save = () => fs.writeFileSync(sf, JSON.stringify(sc, null, 1));
    const fact = (k, v) => { record('ct-facts', {[k]: v}, {merge: true}); log(`[${app.name} ${k}]`, flat(JSON.stringify(v), 2500)); };
    const sect = async (name, fn) => {
        try { await fn(); } catch (e) { log(`[${name} FAILED]`, flat(e.stack || e, 900)); fact(`FAILED ${name}`, flat(e.stack || e, 1500)); }
    };

    // ------------------------------------------------------------------ seed
    if (on('seed') && !sc.J) await sect('seed', async () => {
        const t = tag('u13sw1202c');
        const roleUsers = [['mgr', 'manager', 'Mira', 'Manager'], ['au', 'author', 'Ada', 'Quillfeather'], ['rd', 'reader', 'Rex', 'Reader']];
        const users = roleUsers.map(([k, role, g, f]) => ({username: `${t}${k}`, roles: [role], givenName: g, familyName: f}));
        const spec = {tag: t, context: {name: `SW Cite ${isOPS ? 'Server' : 'Journal'} ${t}`, acronym: 'KSC', country: 'CA',
            contactName: 'SW Contact', contactEmail: `${t}c@mail.test`}, users,
        plugins: {citationstylelanguageplugin: {enabled: true}}};
        if (isOJS) spec.issues = [{volume: 1, number: 1, year: 2026, published: true}];
        const ctx = await app.api.createContext(spec);
        sc.J = ctx.path || t; sc.t = t; sc.u = Object.fromEntries(roleUsers.map(([k]) => [k, `${t}${k}`]));
        const pdf = isOPS ? 'preprint.pdf' : 'article.pdf';
        const issue1 = isOJS ? {issue: {volume: 1, number: 1, year: 2026}} : {};
        const prod = isOJS ? {decisions: ['skipExternalReview', 'sendToProduction'], galleys: [{label: 'PDF', file: pdf}]} : {galleys: [{label: 'PDF', file: pdf}]};
        const subs = {};
        const mk = async (k, title, extra) => {
            try {
                const r = await app.api.createSubmission({tag: `${t}${k}`, context: sc.J, submitter: sc.u.au, title, ...extra});
                subs[k] = {id: r.submissionId, pub: r.publicationId, title};
            } catch (e) { subs[k] = {error: flat(e.message, 600)}; }
        };
        await mk('P', `Plover published before ${t}`, {published: true, galleys: [{label: 'PDF', file: pdf}], ...issue1});
        await mk('U', `Plover unpublished ${t}`, prod);
        await mk('H', `Plover published after ${t}`, prod);
        if (isOJS) await mk('N', `Plover continuous ${t}`, {published: true});
        sc.subs = subs; save();
        fact('seed', sc);
    });
    if (!sc.J) { log('no state; run the seed phase'); return; }
    const J = sc.J; const u = sc.u; const S = sc.subs;

    const {page, close} = await launch(app);
    const jsDialogs = [];
    page.on('dialog', (d) => { jsDialogs.push({at: Date.now(), type: d.type(), message: flat(d.message(), 300)}); d.accept().catch(() => {}); });
    const cslTraffic = [];
    page.on('response', (r) => {
        if (!/citationstylelanguage\/(get|download)/.test(r.url())) return;
        cslTraffic.push({at: Date.now(), url: r.url().replace(/^.*\/index\.php/, ''), status: r.status(), disposition: r.headers()['content-disposition'] || null});
    });
    const trafficSince = (s) => cslTraffic.filter((x) => x.at >= s);
    const snap = async (name, extra) => {
        let s;
        try { s = await screen(page); } catch (e) { s = {url: page.url(), error: flat(e.message, 200)}; }
        if (extra) Object.assign(s, extra);
        record(`ct-${name}`, s);
        await shot(page, `ct-${name}`).catch(() => {});
        return s;
    };
    const as = async (who) => {
        if (!who) { await signOut(page).catch(() => {}); return; }
        await signIn(page, who, {contextPath: J}); await idle(page);
    };
    const itemUrl = (id) => app.url(`/index.php/${J}/${isOPS ? 'preprint' : 'article'}/view/${id}`);
    const wfUrl = (sid, key) => app.url(`/index.php/${J}/dashboard/editorial?workflowSubmissionId=${sid}${key ? `&workflowMenuKey=${key}` : ''}`);

    // ---- the settings window (as K3) ----
    const cslRow = () => page.locator('#pluginGridContainer tr.gridRow[id$="-row-citationstylelanguageplugin"]');
    const form = () => page.locator('#citationStyleLanguageSettingsForm');
    async function openSettings() {
        await page.goto(app.url(`/index.php/${J}/management/settings/website`)); await idle(page);
        await page.locator('#plugins-button').first().click();
        await page.locator('#pluginGridContainer tr.gridRow').first().waitFor({timeout: T});
        await idle(page); await sleep(400);
        const exp = cslRow().locator('a.show_extras').first();
        if (await exp.count()) { await exp.click(); await sleep(500); }
        await page.locator('#pluginGridContainer tr[id$="-row-citationstylelanguageplugin"] + tr').getByRole('link', {name: 'Settings', exact: true}).first().click();
        await form().locator('input[name="publisherLocation"]').waitFor({state: 'visible', timeout: T});
        await settled(page, form().locator('label').first());
        await idle(page); await sleep(400);
    }
    async function saveLocation(value, name) {
        await openSettings();
        await form().locator('input[name="publisherLocation"]').fill(value);
        const t0 = Date.now();
        const w = page.waitForResponse((r) => r.request().method() === 'POST' && /citationstylelanguageplugin|manage/.test(r.url()), {timeout: 15000}).catch(() => null);
        await form().getByRole('button', {name: /^(OK|Save)$/}).click();
        const resp = await w;
        await sleep(1500); await idle(page);
        const s = await snap(name);
        const out = {value, status: resp ? resp.status() : null, stillOpen: await form().isVisible().catch(() => false), notices: s.notices || [], dialogs: jsDialogs.filter((d) => d.at >= t0)};
        await openSettings();
        out.reopened = await form().locator('input[name="publisherLocation"]').inputValue();
        await form().getByRole('link', {name: 'Cancel', exact: true}).or(form().getByRole('button', {name: 'Cancel', exact: true})).first().click().catch(() => {});
        await sleep(800);
        return out;
    }

    // ---- the block ----
    const btn = () => page.locator('[aria-controls="cslCitationFormats"]').first();
    const citation = async () => flat(await page.locator('#citationOutput').innerText().catch(() => null), 1500);
    async function ensureOpen() {
        if ((await btn().getAttribute('aria-expanded')) !== 'true') { await btn().click(); await sleep(400); }
    }
    async function formatsOffered() {
        return page.locator('#cslCitationFormats ul').first().locator('a').evaluateAll((els) => els.map((a) => a.innerText.trim()));
    }
    async function choose(label) {
        await ensureOpen();
        const before = await citation();
        const link = page.locator('#cslCitationFormats ul').first().locator('a').filter({hasText: new RegExp(`^\\s*${label}\\s*$`)}).first();
        const w = page.waitForResponse((r) => /citationstylelanguage\/get/.test(r.url()), {timeout: 15000}).catch(() => null);
        await link.click();
        const resp = await w;
        await sleep(800);
        const after = await citation();
        return {label, status: resp ? resp.status() : null, changed: before !== after, citation: after};
    }
    async function download(label) {
        await ensureOpen();
        const link = page.locator('#cslCitationFormats ul').nth(1).locator('a').filter({hasText: label}).first();
        if (!(await link.count())) return {label, offered: false};
        const before = page.url();
        const t0 = Date.now();
        const dlP = page.waitForEvent('download', {timeout: 15000}).then((d) => ({d}), () => null);
        const navP = page.waitForURL((x) => x.href !== before, {timeout: 15000, waitUntil: 'load'}).then(() => ({nav: true}), () => new Promise(() => {}));
        await link.click();
        const r = await Promise.race([dlP, navP]);
        const out = {label};
        if (r && r.d) {
            out.kind = 'download'; out.filename = r.d.suggestedFilename();
            const p = await r.d.path().catch(() => null);
            if (p) out.text = fs.readFileSync(p, 'utf8').slice(0, 1500);
        } else if (r && r.nav) {
            out.kind = 'navigation'; await idle(page).catch(() => {});
            out.url = page.url().replace(/^.*\/index\.php/, ''); out.body = flat(await page.locator('body').innerText().catch(() => null), 400);
            await snap(`dl-nav-${label.replace(/[^a-z]+/gi, '').slice(0, 10)}-${Date.now() % 100000}`);
        } else out.kind = 'nothing';
        await sleep(500);
        out.traffic = trafficSince(t0);
        if (page.url() !== before) { await page.goto(before); await idle(page); }
        return out;
    }
    const placeIn = (s, re) => !!(s && re.test(s));
    async function readAll(id, name, re) {
        await page.goto(itemUrl(id)); await idle(page); await sleep(300);
        const s = await snap(name);
        const out = {url: page.url().replace(/^.*\/index\.php/, ''), h1: flat(await page.locator('h1').first().innerText().catch(() => null), 200),
            notices: (s.text && s.text.main || '').match(/This is a preview[^.]*\./) ? 'preview' : null,
            primary: await citation(), present: await page.locator('#citationOutput').count()};
        if (!out.present) return out;
        out.offered = await formatsOffered();
        out.formats = {};
        for (const f of out.offered) { const c = await choose(f); out.formats[f] = {place: placeIn(c.citation, re), status: c.status, citation: c.citation}; }
        out.printing = Object.entries(out.formats).filter(([, v]) => v.place).map(([k]) => k);
        out.bib = await download('BibTeX'); out.bib.place = placeIn(out.bib.text, re); out.bib.placeLine = ((out.bib.text || '').match(/[^\n,]*(London|Paris)[^\n,]*/) || [null])[0];
        out.ris = await download('RIS'); out.ris.place = placeIn(out.ris.text, re);
        await snap(`${name}-after`, {read: {printing: out.printing}});
        return out;
    }

    // Publish (post) a submission on screen from its workflow, as the signed-in manager.
    async function publish(sub, k) {
        const out = {};
        await page.goto(wfUrl(sub.id, `publication_${sub.pub}_titleAbstract`)); await idle(page); await sleep(1500);
        if (isOJS) {
            const {PublicationScreen} = require(path.join(app.suiteDir, 'pages', 'PublicationMetadataPages.js'));
            const ps = new PublicationScreen(page, J);
            await ps.publish({backIssueLabel: /Vol\. 1 No\. 1/}).catch((e) => { out[`${k}PublishErr`] = flat(e.message, 300); });
        } else {
            await page.getByRole('button', {name: 'Post', exact: true}).first().click();
            const conf = page.getByRole('dialog').filter({hasText: /Are you sure you want to post this\?/});
            await conf.waitFor({timeout: T});
            const pr = page.waitForResponse((x) => /\/publish/.test(x.url()), {timeout: T}).catch(() => null);
            await conf.getByRole('button', {name: 'Post', exact: true}).last().click();
            out[`${k}Post`] = (await pr)?.status();
            await sleep(1500); await idle(page);
        }
        return out;
    }
    // Settings › Journal (Server) › Masthead: fill the box whose label matches `re`, Save, read after a reload.
    async function masthead(re, value, name) {
        const out = {};
        await page.goto(app.url(`/index.php/${J}/management/settings/context`)); await idle(page);
        await page.locator('#masthead-button').first().click().catch(() => {});
        await idle(page); await sleep(800);
        const box = page.getByRole('textbox', {name: re}).first();
        await loc(page, `Settings › Masthead: the box ${re}`, box);
        out.label = flat(await page.locator('label').filter({hasText: re}).first().innerText().catch(() => null), 120);
        out.before = await box.inputValue().catch(() => null);
        await box.fill(value);
        const w = page.waitForResponse((r) => /\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
        await page.locator('.pkpForm').filter({has: box}).getByRole('button', {name: 'Save', exact: true}).first().click();
        out.status = (await w)?.status();
        await sleep(1200);
        const s = await snap(`${name}-saved`);
        out.saved = /Saved/.test(JSON.stringify(s.aria || ''));
        await page.reload(); await idle(page);
        await page.locator('#masthead-button').first().click().catch(() => {});
        await idle(page); await sleep(800);
        out.afterReload = await page.getByRole('textbox', {name: re}).first().inputValue().catch(() => null);
        await snap(`${name}-reloaded`);
        return out;
    }
    async function readFormats(id, name, list) {
        await page.goto(itemUrl(id)); await idle(page);
        await snap(name);
        const f = {};
        for (const x of list) {
            const c = await choose(x);
            f[x] = {abbr: /KSC Abbr\./.test(c.citation || ''), acronymOnly: /\bKSC\b(?! Abbr)/.test(c.citation || ''), renamed: /SW Renamed/i.test(c.citation || ''), citation: c.citation};
        }
        return f;
    }

    // ------------------------------------------------------------------ place
    if (on('place')) await sect('place', async () => {
        const out = {};
        const L = /London/; const PA = /Paris/;
        await as(u.mgr);
        out.saveLondon = await saveLocation('London, U.K.', 'place-01-save-london');
        await as(null);
        out.P = await readAll(S.P.id, 'place-02-P-visitor', L);
        await as(u.mgr);
        out.Upreview = await readAll(S.U.id, 'place-03-U-preview-manager', L);
        // publish H on screen
        Object.assign(out, await publish(S.H, 'h'));
        await snap('place-04-H-published');
        await as(null);
        out.H = await readAll(S.H.id, 'place-05-H-visitor', L);
        await as(u.mgr);
        out.saveParis = await saveLocation('Paris, France', 'place-06-save-paris');
        await as(null);
        out.Hafter = await readAll(S.H.id, 'place-07-H-visitor-after-paris', /London|Paris/);
        out.Hafter.london = Object.entries(out.Hafter.formats || {}).filter(([, v]) => L.test(v.citation || '')).map(([k]) => k);
        out.Hafter.paris = Object.entries(out.Hafter.formats || {}).filter(([, v]) => PA.test(v.citation || '')).map(([k]) => k);
        out.Pafter = await readAll(S.P.id, 'place-08-P-visitor-after-paris', /London|Paris/);
        await as(u.mgr);
        out.Upreview2 = await readAll(S.U.id, 'place-09-U-preview-after-paris', /London|Paris/);
        out.Upreview2.paris = Object.entries(out.Upreview2.formats || {}).filter(([, v]) => PA.test(v.citation || '')).map(([k]) => k);
        await as(null);
        const brief = (r) => r && {present: r.present, h1: r.h1, notices: r.notices, printing: r.printing, bib: r.bib && {kind: r.bib.kind, place: r.bib.place, line: r.bib.placeLine},
            ris: r.ris && {kind: r.ris.kind, place: r.ris.place}, ieee: r.formats && r.formats.IEEE && r.formats.IEEE.citation, abnt: r.formats && r.formats.ABNT && r.formats.ABNT.citation, london: r.london, paris: r.paris};
        fact('place', {saveLondon: out.saveLondon, saveParis: out.saveParis, hPublishErr: out.hPublishErr, hPost: out.hPost,
            P: brief(out.P), Upreview: brief(out.Upreview), H: brief(out.H), Hafter: brief(out.Hafter), Pafter: brief(out.Pafter), Upreview2: brief(out.Upreview2)});
        record('ct-place-full', out);
    });

    // ------------------------------------------------------------------ abbrev
    // The abbreviation set after P was published, before U is: P (published), U's preview, U once published.
    // Then the context's name changed: P and U again (the name each citation prints).
    if (on('abbrev')) await sect('abbrev', async () => {
        const out = {};
        const F = ['ACS', 'AMA', 'IEEE', 'Vancouver', 'APA'];
        await as(u.mgr);
        out.save = await masthead(/Abbreviation/, 'KSC Abbr.', 'abbrev-01');
        await as(null);
        out.P = await readFormats(S.P.id, 'abbrev-02-P-visitor', F);
        await as(u.mgr);
        out.Upreview = await readFormats(S.U.id, 'abbrev-03-U-preview-manager', F);
        Object.assign(out, await publish(S.U, 'u'));
        await snap('abbrev-04-U-published');
        await as(null);
        out.U = await readFormats(S.U.id, 'abbrev-05-U-visitor', F);
        await as(u.mgr);
        out.rename = await masthead(/^(Journal|Server) (title|name)/i, `SW Renamed ${sc.t}`, 'abbrev-06-name');
        await as(null);
        out.Prenamed = await readFormats(S.P.id, 'abbrev-07-P-after-rename', ['APA']);
        out.Urenamed = await readFormats(S.U.id, 'abbrev-08-U-after-rename', ['APA']);
        fact('abbrev', out);
    });

    // ------------------------------------------------------------------ ris (OJS)
    if (on('ris') && isOJS && S.N && S.N.id) await sect('ris', async () => {
        const out = {};
        for (const who of [null, u.rd]) {
            await as(who);
            await page.goto(itemUrl(S.N.id)); await idle(page);
            await snap(`ris-01-N-${who ? 'reader' : 'visitor'}`);
            const r = await download('RIS');
            const b = await download('BibTeX');
            out[who ? 'reader' : 'visitor'] = {ris: {kind: r.kind, filename: r.filename, first: flat(r.text, 200), traffic: r.traffic, body: r.body},
                bib: {kind: b.kind, filename: b.filename, first: flat(b.text, 120), traffic: b.traffic}};
        }
        await as(null);
        fact('ris', out);
    });
    await close();
});
