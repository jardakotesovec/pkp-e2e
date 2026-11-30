// U04 claim check, incidentals chunk I30E (housekeeping 2026-11-30): the incidentals row of 2026-11-30
// for U04 (the "What is ORCID?" page's ORCID iD icon is an image fetched from info.orcid.org). Spec:
// docs/specs/U04-orcid-integration.md Rule 10 ("The What-is-ORCID page"), footnotes f, f-a15; register A15.
// Report: .reports/U04/cc-I30E.md.
//
// Seeds per app and run (tag prefix u04i30e) four scratch contexts, each with a manager and an author whose
// submitted submission names the author as contributor ("Ada Author"):
//   P  ORCID on, Public Sandbox        M  ORCID on, Member Sandbox
//   R  ORCID on, Member Production     X  ORCID on, Member Sandbox, then turned off on screen by its manager
//   O  a fifth context, ORCID never configured (no `orcid` key), manager only
// Phases (all by default, PHASES=pages,emails,signedin,offscreen to narrow):
//   offscreen  X's manager: Settings > Users & Roles > "ORCID", "Enable ORCID functionality" unticked, Save;
//              the tab re-read after a reload; the context's orcid% rows.
//   pages      signed out, a browser whose requests to any host other than the install are logged (and a
//              navigation to one answered by a stub page): `<ctx>/orcid/about` typed on P, M, R, X, O and
//              `publicknowledge` (read-only), the site-level `index/orcid/about`; P again with every outside
//              request refused (net::ERR_INTERNET_DISCONNECTED: a network that cannot reach info.orcid.org);
//              P's `orcid/verify` typed bare and P's "About the Journal" (title control); every link of P's
//              page pressed (outside ones stubbed).
//   emails     P's and M's manager: "Request verification" on the contributor, the queue drained, the
//              author's email read (every link), its "More … about ORCID" link opened signed out.
//   signedin   P's author signed in: P's about page (title, image) with and without outside requests.
//
//   PROBE_RUN=r1 PROBE_FEATURE=U04 PROBE_AGENT=ccI30E PROBE_NOTES_FEATURE=U04 \
//     node bin/probe.js all shared/playwright/checks/U04/I30E/i30e.js      (PROBE_RUN=r2 for the second run)
// No other script or env part is needed; each run seeds afresh. Outputs: .reports/U04/ccI30E/
// <snapshot>-<run>-<app>.json|png and i30e-facts-<run>-<app>.json (outFile('i30e-facts.json')).
// Requires the helpers of checks/issues/orcid-denied-page-raw-placeholder/lib.js (contributor editor).
// No assertions: the script records, the reader judges.
const fs = require('fs');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, outFile, sql, drainJobs, serverLog} =
    require('../../../probe');

const RUN = process.env.PROBE_RUN || 'r1';
const PHASES = (process.env.PHASES || 'offscreen,pages,emails,signedin').split(',');
const on = (p) => PHASES.includes(p);
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 1500) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '');
const isLocal = (u) => /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?(\/|$)/.test(u) || /^(data|blob|about|chrome-error):/.test(u);

forEachApp(async (app) => {
    const facts = {app: app.name, run: RUN, line: app.line || 'main'};
    const fact = (k, v) => {
        facts[k] = v;
        fs.writeFileSync(outFile('i30e-facts.json'), JSON.stringify(facts, null, 1));
        console.log(`[u04 i30e ${app.name} ${RUN}] ${k}: ${flat(JSON.stringify(v), 1500)}`);
    };
    const log = serverLog(app);
    const ct = app.contextTables;
    const cu = (ctx, p = '') => app.url(`/index.php/${ctx}${p}`);

    // ------------------------------------------------------------------ seed
    const t = tag('u04i30e');
    const C = {};
    const mk = async (k, orcid) => {
        const path = `${t}${k.toLowerCase()}`;
        await app.api.createContext({
            tag: path,
            context: {name: `U04 I30E ${k} ${t}`},
            ...(orcid ? {orcid} : {}),
            users: [
                {username: `${path}mg`, roles: ['manager'], givenName: 'Mia', familyName: 'Manager'},
                {username: `${path}au`, roles: ['author'], givenName: 'Ada', familyName: 'Author'},
            ],
        });
        const sub = await app.api.createSubmission({tag: `${path}s`, context: path, submitter: `${path}au`, title: `U04 I30E ${k} ${t}`, submitted: true});
        C[k] = {path, mg: `${path}mg`, au: `${path}au`, auEmail: `${path}au@mail.test`, sub: sub.submissionId};
    };
    await mk('P', {enabled: true, apiType: 'publicSandbox'});
    await mk('M', {enabled: true, apiType: 'memberSandbox'});
    await mk('R', {enabled: true, apiType: 'memberProduction'});
    await mk('X', {enabled: true, apiType: 'memberSandbox'});
    await mk('O', null);
    const rows = (path) => sql(app, `select setting_name || '=' || case when setting_name like '%Secret' then '(set)' else coalesce(setting_value,'<null>') end from ${ct.settings} where setting_name like 'orcid%' and ${ct.id} = (select ${ct.id} from ${ct.table} where path = '${path}') order by 1`).split('\n').filter(Boolean);
    fact('seed', {t, C, rows: Object.fromEntries(Object.entries(C).map(([k, v]) => [k, rows(v.path)]))});

    // ------------------------------------------------------------------ outside-host logging
    let BLOCK = false;
    const net = [];
    const watch = async (B, who) => {
        const bc = B.page.context();
        await bc.route('**/*', async (route) => {
            const req = route.request();
            const u = req.url();
            if (isLocal(u)) return route.continue();
            net.push({at: Date.now(), who, ev: 'routed', url: u, type: req.resourceType(), nav: req.isNavigationRequest(), blocked: BLOCK});
            if (BLOCK) return route.abort('internetdisconnected');
            if (req.isNavigationRequest()) return route.fulfill({status: 200, contentType: 'text/html', body: `<html><head><title>stub</title></head><body><h1>Stub for ${u}</h1></body></html>`});
            return route.continue();
        });
        bc.on('response', (r) => { if (!isLocal(r.url())) net.push({at: Date.now(), who, ev: 'response', url: r.url(), status: r.status(), type: r.request().resourceType()}); });
        bc.on('requestfailed', (q) => { if (!isLocal(q.url())) net.push({at: Date.now(), who, ev: 'failed', url: q.url(), error: (q.failure() || {}).errorText, type: q.resourceType()}); });
        B.page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) net.push({at: Date.now(), who, ev: 'console', level: m.type(), text: flat(m.text(), 300)}); });
    };
    const since = (t0) => net.filter((e) => e.at >= t0).map(({at, ...x}) => x);

    const readAbout = (p) => p.evaluate(() => {
        const f = (s) => (s || '').replace(/\s+/g, ' ').trim();
        const pg = document.querySelector('.page_message') || document.body;
        const kids = [...pg.children].map((e) => ({tag: e.tagName.toLowerCase(), cls: e.className || undefined, text: f(e.innerText).slice(0, 900)}));
        const howH = [...pg.querySelectorAll('h3')].find((h) => /How and why/.test(h.innerText));
        let how = '';
        for (let n = howH && howH.nextSibling; n && !(n.tagName === 'H3'); n = n.nextSibling) how += ' ' + (n.innerText !== undefined ? n.innerText : n.textContent);
        return {
            title: document.title,
            h: [...pg.querySelectorAll('h1, h2, h3')].map((h) => `${h.tagName}: ${f(h.innerText)}`),
            kids,
            howAndWhy: f(how),
            pushSentence: /publication metadata will automatically be pushed to your ORCID record/.test(pg.innerText),
            imgs: [...pg.querySelectorAll('img')].map((i) => {
                const b = i.getBoundingClientRect();
                return {src: i.getAttribute('src'), alt: i.alt, w: i.getAttribute('width'), h: i.getAttribute('height'), complete: i.complete, naturalWidth: i.naturalWidth, box: [Math.round(b.width), Math.round(b.height)]};
            }),
            pageImgs: [...document.images].map((i) => ({src: i.currentSrc || i.src, loaded: i.complete && i.naturalWidth > 0})),
            links: [...pg.querySelectorAll('a')].map((a) => ({text: f(a.innerText), href: a.getAttribute('href'), target: a.target || undefined, rel: a.rel || undefined})),
            breadcrumb: f((document.querySelector('.cmp_breadcrumbs') || {}).innerText),
        };
    }).catch((e) => ({err: flat(e.message, 300)}));

    async function visit(p, name, url, {block = false} = {}) {
        BLOCK = block;
        const from = log.mark();
        const t0 = Date.now();
        const resp = await p.goto(url).catch((e) => ({err: flat(e.message, 200)}));
        await idle(p).catch(() => {});
        await sleep(1000);
        const s = await screen(p).catch((e) => ({url: p.url(), screenError: flat(e.message, 300)}));
        const A = await readAbout(p);
        A.status = resp && resp.status ? resp.status() : resp;
        A.url = rel(p.url());
        A.outside = since(t0);
        A.serverLog = log.since(from);
        s.about = A;
        record(name, s);
        await shot(p, name).catch(() => {});
        const icon = p.locator('.page_message .description').filter({has: p.locator('img')}).first();
        if (await icon.count().catch(() => 0)) await icon.screenshot({path: outFile(`${name}-icon.png`)}).catch(() => {});
        BLOCK = false;
        return A;
    }

    const visitor = await launch(app);
    await watch(visitor, 'anon');
    const vp = visitor.page;
    const mgr = await launch(app);
    const mp = mgr.page;
    const DIALOGS = [];
    mp.on('dialog', async (d) => {
        DIALOGS.push({type: d.type(), message: flat(d.message(), 200)});
        if (d.type() === 'beforeunload') await d.accept().catch(() => {}); else await d.dismiss().catch(() => {});
    });

    // ------------------------------------------------------------------ offscreen (X turned off on screen)
    if (on('offscreen')) {
        const X = C.X;
        const O = {};
        try {
            await signIn(mp, X.mg, {contextPath: X.path});
            const openTab = async (name) => {
                await mp.goto(cu(X.path, '/en/management/settings/access'));
                await idle(mp);
                await mp.locator('#orcidSettings-button').click();
                const panel = mp.locator('#orcidSettings');
                await panel.locator('input[name="orcidEnabled"]').waitFor({timeout: T});
                await idle(mp); await sleep(400);
                const s = await screen(mp);
                record(name, s);
                await shot(mp, name).catch(() => {});
                return {enabled: await panel.locator('input[name="orcidEnabled"]').isChecked(), apiTypeVisible: await panel.locator('select[name="orcidApiType"]').isVisible().catch(() => false), text: flat(await panel.innerText(), 600)};
            };
            O.before = await openTab('00-x-orcid-tab-before');
            await loc(mp, 'journal ORCID enable box', mp.locator('#orcidSettings input[name="orcidEnabled"]'));
            await mp.locator('#orcidSettings input[name="orcidEnabled"]').uncheck();
            await sleep(400);
            O.unticked = {apiTypeVisible: await mp.locator('#orcidSettings select[name="orcidApiType"]').isVisible().catch(() => false)};
            const saved = mp.waitForResponse((r) => r.url().includes('/api/v1/contexts/') && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
            await mp.locator('#orcidSettings').getByRole('button', {name: 'Save', exact: true}).click();
            const r = await saved;
            O.save = r ? {status: r.status(), body: flat(r.request().postData(), 600)} : null;
            await idle(mp); await sleep(600);
            O.statusAtOnce = flat(await mp.locator('#orcidSettings [role="status"]').allInnerTexts().then((x) => x.join(' | ')).catch(() => null), 200);
            const s = await screen(mp); record('01-x-orcid-tab-saved-off', s); await shot(mp, '01-x-orcid-tab-saved-off').catch(() => {});
            O.after = await openTab('02-x-orcid-tab-reloaded');
            O.rows = rows(X.path);
            O.dialogs = DIALOGS.slice();
        } catch (e) { O.error = flat(e.stack || e.message, 600); }
        fact('offscreen', O);
    }

    // ------------------------------------------------------------------ pages (signed out)
    if (on('pages')) {
        const Pg = {};
        Pg.P = await visit(vp, '10-about-P-public', cu(C.P.path, '/orcid/about'));
        await loc(vp, 'about page heading', vp.locator('.page_message h2'));
        await loc(vp, 'about page ORCID iD icon', vp.locator('.page_message img[alt="iD icon"]'));
        Pg.Pblocked = await visit(vp, '11-about-P-public-outside-refused', cu(C.P.path, '/orcid/about'), {block: true});
        Pg.M = await visit(vp, '12-about-M-member-sandbox', cu(C.M.path, '/orcid/about'));
        Pg.R = await visit(vp, '13-about-R-member-production', cu(C.R.path, '/orcid/about'));
        Pg.X = await visit(vp, '14-about-X-member-turned-off', cu(C.X.path, '/orcid/about'));
        Pg.O = await visit(vp, '15-about-O-orcid-never-on', cu(C.O.path, '/orcid/about'));
        Pg.pk = await visit(vp, '16-about-publicknowledge', cu(app.contextPath, '/orcid/about'));
        Pg.site = await visit(vp, '17-about-site-level', cu('index', '/orcid/about'));
        Pg.verify = await visit(vp, '18-verify-P-bare', cu(C.P.path, '/orcid/verify'));
        Pg.aboutCtl = await visit(vp, '19-about-the-context-P', cu(C.P.path, '/about'));
        Pg.rows = {X: rows(C.X.path), O: rows(C.O.path)};
        // every link of P's page pressed (outside ones answered by the stub)
        const presses = [];
        await visit(vp, '20-about-P-before-links', cu(C.P.path, '/orcid/about'));
        const links = await vp.locator('.page_message a').evaluateAll((as) => as.map((a) => a.innerText.replace(/\s+/g, ' ').trim()));
        for (let i = 0; i < links.length; i++) {
            await vp.goto(cu(C.P.path, '/orcid/about')); await idle(vp).catch(() => {});
            const a = vp.locator('.page_message a').nth(i);
            const o = {text: links[i], href: await a.getAttribute('href')};
            const pop = vp.context().waitForEvent('page', {timeout: 3000}).catch(() => null);
            const t0 = Date.now();
            await a.click({timeout: 10_000}).catch((e) => { o.clickErr = flat(e.message, 200); });
            const np = await pop;
            await vp.waitForLoadState('load').catch(() => {});
            await sleep(1000);
            o.popup = np ? np.url() : null;
            o.landed = vp.url();
            o.landedTitle = await vp.title().catch(() => null);
            o.outside = since(t0).filter((e) => e.ev !== 'console');
            if (np) await np.close().catch(() => {});
            presses.push(o);
        }
        Pg.presses = presses;
        fact('pages', Pg);
    }

    // ------------------------------------------------------------------ emails
    if (on('emails')) {
        const A2 = require('../../issues/orcid-denied-page-raw-placeholder/lib');
        const E = {};
        for (const k of ['P', 'M']) {
            const c = C[k];
            const o = {};
            try {
                await signIn(mp, c.mg, {contextPath: c.path});
                const since0 = new Date(Date.now() - 2000);
                const modal = await A2.openContributorEditor(mp, {...app, contextPath: c.path}, c.sub, 'Ada Author');
                o.request = await A2.requestVerification(mp, modal);
                const s = await screen(mp); record(`30-request-verification-${k}`, s); await shot(mp, `30-request-verification-${k}`).catch(() => {});
                const d = await drainJobs(app);
                o.drain = {passes: d.passes};
                let found = null;
                for (let i = 0; i < 6 && !found; i++) found = await app.mail.find({to: c.auEmail, since: since0, timeoutMs: 5000}).catch(() => null);
                if (found) {
                    const full = await app.mail.fullMessage(found.ID);
                    const hrefs = [...String(full.HTML || '').matchAll(/<a\b[^>]*href=(["'])([^"']*)\1[^>]*>([\s\S]*?)<\/a>/gi)].map((x) => ({href: x[2].replace(/&amp;/g, '&'), text: x[3].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()}));
                    o.mail = {subject: full.Subject, text: flat(full.Text, 1600), links: hrefs.map((h) => ({text: h.text, href: h.href.slice(0, 200)}))};
                    const about = hrefs.find((h) => /\/orcid\/about/.test(h.href));
                    if (about) {
                        await signOut(vp).catch(() => {});
                        const u = new URL(about.href);
                        o.aboutPage = await visit(vp, `31-email-about-link-${k}`, app.url(`${u.pathname}${u.search}`));
                    }
                } else o.mail = null;
            } catch (e) { o.error = flat(e.stack || e.message, 600); }
            E[k] = o;
        }
        fact('emails', E);
    }

    // ------------------------------------------------------------------ signedin
    if (on('signedin')) {
        const au = await launch(app);
        await watch(au, 'author');
        const S = {};
        try {
            await signIn(au.page, C.P.au, {contextPath: C.P.path});
            S.open = await visit(au.page, '40-about-P-signed-in-author', cu(C.P.path, '/orcid/about'));
            S.blocked = await visit(au.page, '41-about-P-signed-in-author-outside-refused', cu(C.P.path, '/orcid/about'), {block: true});
        } catch (e) { S.error = flat(e.stack || e.message, 600); }
        fact('signedin', S);
    }

    fact('allOutside', net.map(({at, ...x}) => x));
    if (RUN === 'r1' && app.name === 'ojs') note('ccI30E 2026-11-30 · orcid/about: the page body is `.page_message` (h2 "What is ORCID?", three h3); the Public-API "How and why" text is NOT wrapped in a `.description` div (the Member one is), so read the section as the siblings between its h3 and the next h3; the iD icon is `.page_message img[alt="iD icon"]` with an absolute info.orcid.org src. The kit logs no request to an outside host that succeeds: route the context (`bc.route`) to log or refuse them (i30e.js, i30c.js).');
});
