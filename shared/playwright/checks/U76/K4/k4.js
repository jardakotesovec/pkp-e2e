// U76 claim check, chunk K4 — Eidos's article page: the top, "Download",
// "Cite", "Share", the metadata blocks, the tabs "Article", "Metadata",
// "Metrics", "Peer Review", "Comments": spec lines 327–422 (Rules 28–37),
// Settings bullets 10–11, 19–20 and 24, register A25–A34.
// docs/process/briefs/claim-check.md; brief .reports/U76/brief-cc-K4.md.
//
// One process, all three apps; OJS does the drive, OMP and OPS get the
// read-only control (`control`): a published work's page on
// `publicknowledge`, signed out (no Eidos tabs, no Eidos sidebar).
//
//   PROBE_RUN=r1 PROBE_NOTES_FEATURE=U76 PROBE_FEATURE=U76 PROBE_AGENT=ccK4 node bin/probe.js all shared/playwright/checks/U76/K4/k4.js
//   PROBE_RUN=r2 …                                  (the second run: new scratch journals, its own files)
//   PHASES=seed,deftheme,… re-runs named phases on the run's saved state.
//
// Other parts it needs: the OJS page objects PublishSchedulePages.js (the
// second version, made on screen), the OJS fixtures article.pdf,
// article.html, article.xml and profile-image-400.png, and the kit.
// State between phases: outFile('scratch.json') (`scratch-<run>-ojs.json` in
// .reports/U76/ccK4/), written by `seed` (and `versions`), read by every
// later phase. No other script.
//
// Phases (OJS, in order): seed, deftheme, switch, top, download, cite, share,
//   mblocks, tabs, article, metatabs, peer, comments, versions, paid,
//   plugins, shareoff, presses, leave; (all apps) control.
// No assertions: every screen is recorded with screen()/shot(); the console
// lines and the fact-* records carry what the report cites.
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, outFile, sql, drainJobs} =
    require('../../../probe');

const T = 20_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ONLY = process.env.PHASES ? process.env.PHASES.split(',') : null;
const on = (p) => !ONLY || ONLY.includes(p);
const log = (...a) => console.log('[k4]', ...a);
const flat = (s, n = 400) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
const J = (o) => JSON.stringify(o);
const q = (s) => String(s).replace(/'/g, "''");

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
const fact = (name, data) => { record(`fact-${name}`, data); log(`FACT ${name}:`, flat(J(data), 3500)); };

// ------------------------------------------------------------------ settings screens
async function openWebsite(page, app, p, top, side, base = 'website') {
    await page.goto(app.url(`/index.php/${p}/en/management/settings/${base}`));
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
async function saveForm(page, form, urlRe) {
    const w = page.waitForResponse((r) => urlRe.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
    await form.getByRole('button', {name: 'Save', exact: true}).click();
    const r = await w;
    const saved = await page.locator('[role="status"]').filter({hasText: /Saved/}).first().waitFor({timeout: 8000}).then(() => true).catch(() => false);
    await idle(page);
    let body = null;
    try { body = r ? flat(r.request().postData(), 8000) : null; } catch (e) { /* */ }
    return {status: r ? r.status() : null, saved, sent: body, errors: await form.locator('.pkpFieldError, .pkpFormField__error').allInnerTexts().catch(() => [])};
}
const saveTheme = (page, panel) => saveForm(page, panel, /\/api\/v1\/contexts\/\d+\/theme/);
/** An options field of the Theme tab, by its legend. */
const optField = (panel, legend) => panel.locator('.pkpFormField--options').filter({has: panel.page().locator('legend', {hasText: legend})}).first();
async function readOpts(field) {
    if (!(await field.count())) return null;
    return field.evaluate((el) => ({
        legend: (el.querySelector('legend') || {}).innerText?.replace(/\s+/g, ' ').trim(),
        description: (el.querySelector('.pkpFormField__description') || {}).innerText?.replace(/\s+/g, ' ').trim(),
        options: [...el.querySelectorAll('label.pkpFormField--options__option')].map((l) => {
            const i = l.querySelector('input');
            return {label: (l.querySelector('.pkpFormField--options__optionLabel') || l).innerText.replace(/\s+/g, ' ').trim(), value: i ? i.value : null, checked: i ? i.checked : null,
                buttons: [...l.querySelectorAll('button')].map((b) => b.innerText.replace(/\s+/g, ' ').trim())};
        }),
    }));
}
/** Tick exactly `values`, in that order (pressing the boxes, then the "Increase position of …" arrows). */
async function setOpts(field, values) {
    const all = await field.locator('input[type=checkbox]').evaluateAll((els) => els.map((e) => e.value));
    for (const v of all) {
        const box = field.locator(`input[value="${v}"]`);
        const want = values.includes(v);
        if ((await box.isChecked()) !== want) { await box.click(); await sleep(120); }
    }
    for (let i = 0; i < values.length; i++) {
        for (let guard = 0; guard < 25; guard++) {
            const order = await field.locator('input[type=checkbox]').evaluateAll((els) => els.map((e) => e.value));
            const at = order.indexOf(values[i]);
            if (at <= i || at < 0) break;
            await field.locator(`label.pkpFormField--options__option:has(input[value="${values[i]}"]) button.orderer__up`).click();
            await sleep(150);
        }
    }
    return readOpts(field);
}

// ------------------------------------------------------------------ the article page, read as data
async function art(page) {
    return page.evaluate(() => {
        const t = (e) => (e ? (e.innerText || '').replace(/\s+/g, ' ').trim() : null);
        const vis = (e) => !!(e && (e.offsetWidth || e.offsetHeight || e.getClientRects().length));
        const blocks = (root) => (root ? [...root.querySelectorAll('.metadata-block')].map((b) => ({
            id: ([...b.classList].find((c) => c.startsWith('metadata-block-id-')) || '').replace('metadata-block-id-', ''),
            heading: t(b.querySelector('.metadata-block-title')), tag: (b.querySelector('.metadata-block-title') || {}).tagName,
            text: (t(b.querySelector('.metadata-block-content')) || '').slice(0, 300),
            links: [...b.querySelectorAll('a')].map((a) => ({text: t(a), href: a.getAttribute('href')})).slice(0, 6),
            imgs: [...b.querySelectorAll('img')].map((i) => i.getAttribute('alt')),
            buttons: [...b.querySelectorAll('button')].map((x) => t(x)),
        })) : null);
        const main = document.querySelector('.page-article');
        const header = document.querySelector('.article-header');
        const side = document.querySelector('.article-sidebar');
        const top = document.querySelector('.article-sidebar-top');
        const hl = document.querySelector('.article-highlighted-metadata');
        const triggers = [...document.querySelectorAll('.article-tabs-list-triggers > *')];
        const panels = [...document.querySelectorAll('.article-tabs-content')];
        const active = panels.find((p) => p.getAttribute('data-state') === 'active' || (!p.hidden && vis(p)));
        const orcid = (a) => (a ? {href: a.getAttribute('href'), aria: a.getAttribute('aria-label'), target: a.getAttribute('target'),
            svg: (a.querySelector('svg') ? a.querySelector('svg').outerHTML.replace(/\s+/g, ' ').slice(0, 160) : null),
            fills: [...a.querySelectorAll('path')].map((p) => p.getAttribute('fill')).join(',')} : null);
        return {
            url: location.href, title: document.title,
            notices: main ? [...main.querySelectorAll(':scope > .notice, .notice')].map((n) => ({text: t(n), links: [...n.querySelectorAll('a')].map((a) => ({text: t(a), href: a.getAttribute('href')}))})) : [],
            h1: t(header && header.querySelector('h1')),
            authors: header ? [...header.querySelectorAll('.article-author')].map((li) => ({text: t(li), orcid: orcid(li.querySelector('a.orcid-link'))})) : [],
            authorsMore: header && header.querySelector('.article-authors-more a') ? {text: t(header.querySelector('.article-authors-more a')), href: header.querySelector('.article-authors-more a').getAttribute('href')} : null,
            download: top ? [...top.querySelectorAll('.article-download-button')].map((d) => ({tag: d.tagName, text: t(d), href: d.getAttribute('href'), cls: d.className})) : null,
            downloadLocked: top ? !!top.querySelector('.article-download-button svg') && (top.querySelector('.article-download-button').innerHTML.includes('lock') || false) : null,
            cite: top ? !!top.querySelector('.article-sidebar-cite-button') : null,
            share: top ? !!top.querySelector('.article-sidebar-share-button') : null,
            topButtons: top ? [...top.querySelectorAll('button, a')].map((b) => t(b) || b.getAttribute('aria-label')).filter(Boolean) : null,
            highlight: blocks(hl),
            sidebar: blocks(side),
            tabs: triggers.map((x) => ({text: t(x), selected: x.getAttribute('aria-selected'), state: x.getAttribute('data-state'), visible: vis(x)})),
            activeTab: active ? {value: active.getAttribute('value') || (active.querySelector('h2') || {}).id, text: (t(active) || '').slice(0, 2500)} : null,
            scrollY: Math.round(window.scrollY),
        };
    });
}
/** The galley-link markup inside an element: icon names and labels. */
async function galleyLinks(page, scope) {
    return page.evaluate((sel) => [...document.querySelectorAll(`${sel} a.galley-link`)].map((a) => ({
        text: (a.innerText || '').replace(/\s+/g, ' ').trim(), href: a.getAttribute('href'),
        icon: (a.querySelector('svg') ? (a.querySelector('svg').getAttribute('class') || '') + ' ' + a.querySelector('svg').outerHTML.slice(0, 120) : null),
        aria: a.getAttribute('aria-label'), cost: a.querySelector('.galley-link-cost') ? a.querySelector('.galley-link-cost').innerText : null,
        srOnly: [...a.querySelectorAll('.sr-only')].map((s) => s.innerText.trim()),
    })), scope);
}
/** Press a link and watch where it leads (a download, a navigation, a popup). */
async function pressAndSee(page, link) {
    const downloads = [];
    const onDl = (d) => downloads.push({url: d.url(), file: d.suggestedFilename()});
    page.on('download', onDl);
    const responses = [];
    const onResp = (r) => { if (r.request().resourceType() === 'document' || /download|view/.test(r.url())) responses.push({url: r.url(), status: r.status(), cd: r.headers()['content-disposition'] || null, ct: r.headers()['content-type'] || null}); };
    page.on('response', onResp);
    const href = await link.getAttribute('href').catch(() => null);
    const before = page.url();
    await link.click();
    await sleep(4000);
    await idle(page).catch(() => {});
    page.off('download', onDl); page.off('response', onResp);
    return {href, before, after: page.url(), downloads, responses: responses.slice(0, 8)};
}
/** Press a tab trigger by its name. */
async function pressTab(page, name) {
    const tab = page.locator('.article-tabs-list-triggers [role="tab"]').filter({hasText: new RegExp(`^\\s*${name}\\b`)}).first();
    await tab.click();
    await sleep(600);
    await idle(page);
    return tab;
}

// ------------------------------------------------------------------ scratch journals
async function makeContext(app, spec) {
    let res;
    try { res = await app.api.createContext({...spec, plugins: {...(spec.plugins || {}), eidostheme: {enabled: true}}}); res.eidosSeeded = true; } catch (e) {
        log('seed with eidostheme refused:', flat(e.message, 400));
        res = await app.api.createContext(spec); res.eidosSeeded = false;
    }
    return res;
}
const ISSUE = {volume: 1, number: 1, year: 2025};
const REFS = [
    'Alpha A. First reference on tides. Journal of Coasts. 2019;1:1-10.',
    'Beta B. Second reference on reefs. Marine Letters. 2020;2:11-20.',
    'Gamma C. Third reference on harbours. Port Studies. 2018;3:21-30.',
    'Delta D. Fourth reference on estuaries. Water Review. 2017;4:31-40.',
    'Epsilon E. Fifth reference on dunes. Sand Science. 2016;5:41-50.',
    'Zeta Z. Sixth reference on lagoons. Lagoon Journal. 2015;6:51-60.',
    'Eta E. Seventh reference on cliffs. Rock Annals. 2014;7:61-70.',
    'Theta T. Eighth reference, the last one: K4 LAST REFERENCE. 2013;8:71-80.',
];
const iso = (d) => d.toISOString().slice(0, 10);
const daysAgo = (n) => iso(new Date(Date.now() - n * 86400000));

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
            await page.goto(app.url(`/index.php/${app.contextPath}/en/${isOJS ? 'issue/current' : app.name === 'omp' ? 'catalog' : 'preprints'}`));
            await idle(page);
            const href = await page.locator(isOJS ? '.obj_article_summary .title a' : app.name === 'omp' ? '.obj_monograph_summary a.title, .obj_monograph_summary a' : '.obj_article_summary .title a').first().getAttribute('href').catch(() => null);
            const out = {listUrl: page.url(), href};
            if (!href) {
                // no published work on the seeded context (OPS): the list page itself
                const s0 = await snap(page, 'ctl-list-pk-visitor');
                out.list = {title: s0.title, eidos: await page.locator('.article-tabs, .article-sidebar-top, .article-highlighted-metadata, header.header-desktop').count(), main: flat(s0.text && s0.text.main, 300)};
            }
            if (href) {
                const r = await page.goto(href);
                await idle(page);
                const s = await snap(page, 'ctl-work-pk-visitor');
                out.page = {status: r ? r.status() : null, url: page.url(), title: s.title,
                    eidos: await page.locator('.article-tabs, .article-sidebar-top, .article-highlighted-metadata, header.header-desktop').count(),
                    tabsLike: await page.getByRole('tab').count(),
                    share: await page.getByText('Share', {exact: true}).count()};
            }
            fact('control', out);
        } finally { await close(); }
    });
    if (!isOJS) return;

    // ================================================================ seed
    if (on('seed')) await sect('seed', async () => {
        for (const k of Object.keys(S)) delete S[k];
        const mk = async (key, prefix, users, extra) => {
            const t = tag(prefix);
            const spec = {tag: t, users: users(t), ...extra, context: {name: `K4 ${key} ${t}`, acronym: `K4${key}`, ...(extra.context || {})}};
            const r = await makeContext(app, spec);
            S[key] = {tag: t, path: r.path, id: r.contextId, eidosSeeded: r.eidosSeeded, issues: r.issues, users: r.users};
            log(`seeded ${key}: ${r.path} id=${r.contextId} eidosSeeded=${r.eidosSeeded}`);
            return r;
        };
        // A: the article journal
        await mk('A', 'u76k4a', (t) => [
            {username: `${t}mgr`, roles: ['manager'], givenName: 'Mona', familyName: 'Manager'},
            {username: `${t}se`, roles: ['sectionEditor'], givenName: 'Sid', familyName: 'Section', sections: ['ART']},
            {username: `${t}rdr`, roles: ['reader'], givenName: 'Rex', familyName: 'Reader'},
            {username: `${t}au`, roles: ['author'], givenName: 'Ada', familyName: 'Author', affiliation: 'K4 Author Institute'},
            {username: `${t}rv1`, roles: ['externalReviewer'], givenName: 'Rita', familyName: 'Open', affiliation: 'K4 Review Institute', orcid: 'https://orcid.org/0000-0002-1694-233X', orcidIsVerified: true},
            {username: `${t}rv2`, roles: ['externalReviewer'], givenName: 'Hugo', familyName: 'Hidden'},
            {username: `${t}rv3`, roles: ['externalReviewer'], givenName: 'Vera', familyName: 'Veiled'},
            {username: `${t}rv4`, roles: ['externalReviewer'], givenName: 'Otto', familyName: 'Second'},
        ], {
            enableDois: true, doiPrefix: '10.1234', enabledDoiTypes: ['publication', 'peerReview'], doiCreationTime: 'publication',
            review: {defaultReviewMode: 'open', defaultReviewPublicVisibility: true, competingInterests: 'Declare any competing interests.'},
            plugins: {citationstylelanguageplugin: {enabled: true}},
            sections: [{title: 'Articles', abbrev: 'ART'}],
            categories: [{path: 'k4cat', title: 'K4 Category'}],
            issues: [{...ISSUE, published: true, datePublished: '2025-01-05'}],
        });
        // P: subscriptions with an article fee (the padlock)
        await mk('P', 'u76k4p', (t) => [{username: `${t}mgr`, roles: ['manager']}, {username: `${t}au`, roles: ['author'], givenName: 'Pia', familyName: 'Paid'}, {username: `${t}rdr`, roles: ['reader']}], {
            publishingMode: 'subscription',
            payments: {enabled: true, currency: 'CAD', paymentPluginName: 'ManualPayment', manualInstructions: 'K4 pay by cheque.', purchaseArticleFee: 5, purchaseIssueFee: 7},
            plugins: {citationstylelanguageplugin: {enabled: true}},
            issues: [{...ISSUE, published: true, accessStatus: 'subscription'}],
        });
        // N: no citation plugin; URN and Crossmark on
        await mk('N', 'u76k4n', (t) => [{username: `${t}mgr`, roles: ['manager']}, {username: `${t}au`, roles: ['author'], givenName: 'Nia', familyName: 'Plain'}], {
            doiPrefix: '10.1234',
            plugins: {urnpubidplugin: {enabled: true, settings: {urnPrefix: 'urn:nbn:de:0000-', urnResolver: 'https://nbn-resolving.de/', urnNamespace: 'urn:nbn:de', urnCheckNo: false, urnSuffix: 'default', enablePublicationURN: true, enableIssueURN: false, enableRepresentationURN: false}},
                crossrefplugin: {enabled: true, settings: {depositorName: 'K4 Depositor', depositorEmail: 'k4dep@mail.test', crossmark: true}}},
            registrationAgency: 'crossrefplugin', publisherInstitution: 'K4 Publisher', onlineIssn: '0378-5955', context: {country: 'CA'},
            issues: [{...ISSUE, published: true}],
        });
        save();

        const A = S.A, P = S.P, N = S.N;
        const sub = async (C, key, title, extra) => {
            const r = await app.api.createSubmission({tag: `${C.tag}${key}`, context: C.path, submitter: `${C.tag}au`, title, submitted: true, published: true, issue: ISSUE, ...extra});
            C.arts = C.arts || {};
            C.arts[key] = {id: r.submissionId, pub: r.publicationId, galleys: r.galleys, rounds: r.reviewRounds, ras: r.reviewAssignments, contributors: r.contributors, comments: r.userComments};
            log(`  ${C.path} ${key}: ${r.submissionId}/${r.publicationId}`);
            save();
            return r;
        };
        // a1: the full article (three authors, every part of the "Article" tab, views and downloads)
        await sub(A, 'full', 'K4 Full Article', {
            section: 'ART', abstract: '<p>K4 abstract text.</p>',
            author: {orcid: 'https://orcid.org/0000-0002-1825-0097', orcidIsVerified: true},
            contributors: [{givenName: 'Bea', familyName: 'Second', email: 'bea.k4@mail.test'}, {givenName: 'Cal', familyName: 'Third', email: 'cal.k4@mail.test'}],
            plainLanguageSummary: 'K4 plain language summary text.', keywords: ['tides', 'reefs'], categories: ['k4cat'],
            coverImage: {file: 'profile-image-400.png', altText: 'K4 cover alt'}, articleNumber: 'e4242',
            citationsRaw: REFS, galleys: [{label: 'PDF', file: 'article.pdf'}], datePublished: '2025-01-06',
            usage: [{daysAgo: 40, abstractViews: 7, fileViews: [3]}, {daysAgo: 10, abstractViews: 5, fileViews: [2]}],
            userComments: [{user: `${A.tag}rdr`, text: 'K4 comment from a year ago.', approved: true}],
        });
        // the later comments are dated rows of their own (SQL below)
        // a2: two galleys, no views
        await sub(A, 'two', 'K4 Two Galleys', {section: 'ART', galleys: [{label: 'PDF', file: 'article.pdf'}, {label: 'HTML', file: 'article.html'}], datePublished: '2025-01-07'});
        // a3: a PDF and a supplementary galley
        await sub(A, 'supp', 'K4 Supplementary', {section: 'ART', galleys: [{label: 'PDF', file: 'article.pdf'}, {label: 'Data', file: 'article.pdf', genre: 'Data Set'}], datePublished: '2025-01-08'});
        // a4: a PDF and the public JATS XML
        await sub(A, 'jats', 'K4 JATS Article', {section: 'ART', galleys: [{label: 'PDF', file: 'article.pdf'}], jats: {file: 'article.xml', makePublic: true}, datePublished: '2025-01-09'});
        // a5: two review rounds, each with an open and an anonymous review
        const rvs = (n, a, b) => [
            {username: `${A.tag}rv1`, status: 'completed', recommendation: a, comments: `K4 open review round ${n}.`, dateCompleted: n === 1 ? '2025-01-10' : '2025-03-01'},
            {username: `${A.tag}${n === 1 ? 'rv2' : 'rv3'}`, status: 'completed', recommendation: b, comments: `K4 anonymous review round ${n}.`, dateCompleted: n === 1 ? '2025-01-12' : '2025-03-03'},
        ];
        await sub(A, 'rev', 'K4 Reviewed Article', {section: 'ART', galleys: [{label: 'PDF', file: 'article.pdf'}], datePublished: '2025-04-01',
            participants: [{username: `${A.tag}se`, role: 'sectionEditor'}],
            decisions: ['sendExternalReview'],
            reviewRounds: [{reviewers: rvs(1, 'pendingRevisions', 'resubmitHere')}, {reviewers: [...rvs(2, 'accept', 'accept'), {username: `${A.tag}rv4`, status: 'accepted'}]}]});
        // a6: never reviewed, views but no downloads
        await sub(A, 'none', 'K4 Never Reviewed', {section: 'ART', galleys: [{label: 'PDF', file: 'article.pdf'}], datePublished: '2025-01-10', usage: [{daysAgo: 5, abstractViews: 4}]});
        // a7: no authors (rows removed below)
        await sub(A, 'noauth', 'K4 No Authors', {section: 'ART', galleys: [{label: 'PDF', file: 'article.pdf'}], datePublished: '2025-01-11'});
        // a8: the versions article (the second version made on screen in `versions`)
        await sub(A, 'ver', 'K4 Versions Article', {section: 'ART', galleys: [{label: 'PDF', file: 'article.pdf'}], datePublished: '2025-01-12', participants: [{username: `${A.tag}se`, role: 'sectionEditor'}]});
        // a9: a version that is not the version of record (stage set below)
        await sub(A, 'ao', 'K4 Author Original', {section: 'ART', galleys: [{label: 'PDF', file: 'article.pdf'}], datePublished: '2025-01-13'});
        // P: one galley, and two
        await sub(P, 'one', 'K4 Paid One', {galleys: [{label: 'PDF', file: 'article.pdf'}]});
        await sub(P, 'two', 'K4 Paid Two', {galleys: [{label: 'PDF', file: 'article.pdf'}, {label: 'HTML', file: 'article.html'}]});
        // N: one article
        await sub(N, 'one', 'K4 Plain Article', {galleys: [{label: 'PDF', file: 'article.pdf'}], keywords: ['plain']});

        // ---- what no key sets (SQL on the scratch journal's own rows)
        const full = A.arts.full;
        const pid = full.pub;
        const setPub = (p, name, val, locale = 'en') => {
            sql(app, `DELETE FROM publication_settings WHERE publication_id = ${p} AND setting_name = '${name}' AND locale = '${locale}'`);
            sql(app, `INSERT INTO publication_settings (publication_id, locale, setting_name, setting_value) VALUES (${p}, '${locale}', '${name}', '${q(val)}')`);
        };
        setPub(pid, 'summaryOfChanges', '<p>K4 amendment notice text.</p>');
        setPub(pid, 'dataAvailability', '<p>K4 data availability text.</p>');
        setPub(pid, 'fundingStatement', '<p>K4 funding statement text.</p>');
        setPub(pid, 'pages', '11-20', '');
        setPub(pid, 'licenseUrl', 'https://creativecommons.org/licenses/by/4.0/', '');
        setPub(pid, 'copyrightHolder', 'K4 Holder');
        const authors = sql(app, `SELECT a.author_id, a.email, a.seq FROM authors a WHERE a.publication_id = ${pid} ORDER BY a.seq, a.author_id`).split('\n').map((l) => l.split('|'));
        full.authors = authors;
        const bea = (authors.find((a) => a[1] === 'bea.k4@mail.test') || [])[0];
        if (bea) {
            sql(app, `DELETE FROM author_settings WHERE author_id = ${bea} AND setting_name IN ('orcid', 'biography')`);
            sql(app, `INSERT INTO author_settings (author_id, locale, setting_name, setting_value) VALUES (${bea}, '', 'orcid', 'https://orcid.org/0000-0001-5109-3700'), (${bea}, 'en', 'biography', '<p>K4 Bea biography.</p>')`);
            const aff = sql(app, `INSERT INTO author_affiliations (author_id, ror) VALUES (${bea}, 'https://ror.org/03yrm5c26') RETURNING author_affiliation_id`).split('\n')[0];
            sql(app, `INSERT INTO author_affiliation_settings (author_affiliation_id, locale, setting_name, setting_value) VALUES (${aff}, 'en', 'name', 'K4 ROR University')`);
            const tr = sql(app, `SELECT r.contributor_role_id FROM contributor_roles r WHERE r.context_id = ${A.id} AND r.contributor_role_identifier = 'TRANSLATOR'`).split('\n')[0];
            if (tr) sql(app, `INSERT INTO credit_contributor_roles (contributor_id, contributor_role_id) VALUES (${bea}, ${tr})`);
            sql(app, `INSERT INTO credit_contributor_roles (contributor_id, credit_role_id, credit_degree) VALUES (${bea}, 1, 'LEAD')`);
            full.bea = bea;
        }
        const fund = sql(app, `INSERT INTO funders (submission_id, ror, seq) VALUES (${full.id}, 'https://ror.org/021nxhr62', 0) RETURNING funder_id`).split('\n')[0];
        sql(app, `INSERT INTO funder_settings (funder_id, locale, setting_name, setting_value) VALUES (${fund}, 'en', 'name', 'K4 Science Fund'), (${fund}, '', 'grants', '[{"grantName":"K4 Grant","grantNumber":"G-4242"}]')`);
        // comments: a year ago (seeded), plus today's, ten days and three days ago (the week axis)
        const cmt = (A.arts.full.comments || [])[0];
        if (cmt) sql(app, `UPDATE user_comments SET created_at = now() - interval '365 days', updated_at = now() - interval '365 days' WHERE user_comment_id = ${cmt.id}`);
        const uid = sql(app, `SELECT user_id FROM users WHERE username = '${A.tag}rdr'`).split('\n')[0];
        for (const [txt, ago] of [['K4 comment from ten days ago.', '10 days'], ['K4 comment from three days ago.', '3 days'], ['K4 comment from today.', '0 days']]) {
            sql(app, `INSERT INTO user_comments (user_id, context_id, publication_id, comment_text, is_approved, created_at, updated_at) VALUES (${uid}, ${A.id}, ${pid}, '${q(txt)}', true, now() - interval '${ago}', now() - interval '${ago}')`);
        }
        full.commentRows = sql(app, `SELECT user_comment_id, is_approved, created_at FROM user_comments WHERE publication_id = ${pid} ORDER BY created_at`).split('\n');
        // no authors on a7
        const na = A.arts.noauth;
        sql(app, `UPDATE publications SET primary_contact_id = NULL WHERE publication_id = ${na.pub}`);
        sql(app, `DELETE FROM authors WHERE publication_id = ${na.pub}`);
        // a9's version stage
        sql(app, `UPDATE publications SET version_stage = 'AO' WHERE publication_id = ${A.arts.ao.pub}`);
        // a5: anonymous reviews, editor confirmation, the author response, the review DOIs
        const rev = A.arts.rev;
        const ras = sql(app, `SELECT ra.review_id, u.username, ra.round, ra.review_round_id, ra.date_completed, ra.review_method, ra.is_review_publicly_visible, ra.doi_id FROM review_assignments ra JOIN users u ON u.user_id = ra.reviewer_id WHERE ra.submission_id = ${rev.id} ORDER BY ra.round, ra.review_id`).split('\n').map((l) => l.split('|'));
        rev.ras = ras;
        for (const [rid, uname] of ras) {
            if (/rv2$|rv3$/.test(uname)) sql(app, `UPDATE review_assignments SET review_method = 1 WHERE review_id = ${rid}`);
            if (!/rv4$/.test(uname)) sql(app, `UPDATE review_assignments SET considered = 3, date_considered = date_completed + interval '1 day' WHERE review_id = ${rid}`);
        }
        const r1 = ras.find((r) => r[2] === '1');
        if (r1) {
            const auId = sql(app, `SELECT user_id FROM users WHERE username = '${A.tag}au'`).split('\n')[0];
            const resp = sql(app, `INSERT INTO review_round_author_responses (review_round_id, user_id, date_confirmed, created_at, updated_at) VALUES (${r1[3]}, ${auId}, '2025-02-02 10:00:00', '2025-02-01 10:00:00', '2025-02-01 10:00:00') RETURNING response_id`).split('\n')[0];
            sql(app, `INSERT INTO review_round_author_response_settings (response_id, locale, setting_name, setting_value) VALUES (${resp}, 'en', 'authorResponse', '<p>K4 author response to round 1.</p>')`);
            const aAuthor = sql(app, `SELECT author_id FROM authors WHERE publication_id = ${rev.pub} ORDER BY seq LIMIT 1`).split('\n')[0];
            sql(app, `INSERT INTO review_round_author_response_authors (response_id, author_id) VALUES (${resp}, ${aAuthor})`);
            rev.responseId = resp;
        }
        for (const [rid, uname, , , , , , doiId] of ras) {
            if (/rv4$/.test(uname) || doiId) continue;
            const d = sql(app, `INSERT INTO dois (context_id, doi, status) VALUES (${A.id}, '10.1234/k4rev.${rid}', 1) RETURNING doi_id`).split('\n')[0];
            sql(app, `UPDATE review_assignments SET doi_id = ${d} WHERE review_id = ${rid}`);
        }
        // delete rv1's round-2 comments ("No review comments available.")
        const rv1r2 = ras.find((r) => /rv1$/.test(r[1]) && r[2] === '2');
        if (rv1r2) { sql(app, `DELETE FROM submission_comments WHERE assoc_id = ${rv1r2[0]} AND comment_type = 1`); rev.noCommentsReview = rv1r2[0]; }
        rev.rasAfter = sql(app, `SELECT ra.review_id, u.username, ra.round, ra.review_method, ra.is_review_publicly_visible, ra.considered, ra.date_completed, ra.reviewer_recommendation_id, d.doi FROM review_assignments ra JOIN users u ON u.user_id = ra.reviewer_id LEFT JOIN dois d ON d.doi_id = ra.doi_id WHERE ra.submission_id = ${rev.id} ORDER BY ra.round, ra.review_id`).split('\n');
        save();
        await drainJobs(app).catch((e) => log('drainJobs', e.message));
        fact('seed', {paths: Object.fromEntries(Object.entries(S).map(([k, v]) => [k, v.path])), arts: Object.fromEntries(Object.entries(A.arts).map(([k, v]) => [k, v.id])),
            authors: full.authors, comments: full.commentRows, ras: rev.rasAfter});
    });
    const A = S.A, P = S.P, N = S.N;
    if (!A) { log('no state: run the seed phase first'); return; }
    const mgr = (C) => `${C.tag}mgr`;
    const AR = A.arts;

    const {page, context, close} = await launch(app);
    const dialogs = [];
    page.on('dialog', async (d) => { dialogs.push({type: d.type(), message: d.message(), url: page.url(), at: Date.now()}); await d.accept().catch(() => {}); });
    // keep the share services' pages off the internet: an external request is answered locally and recorded
    const external = [];
    await context.route((u) => !/^(https?:\/\/(127\.0\.0\.1|localhost)|data:|blob:|about:)/.test(String(u)), (route) => {
        external.push(route.request().url());
        if (route.request().resourceType() !== 'document') return route.abort();
        return route.fulfill({status: 200, contentType: 'text/html', body: '<html><body>external page stub</body></html>'});
    });
    const asUser = async (u) => { await signIn(page, u); await idle(page); };
    const visitor = async () => { await signOut(page).catch(() => {}); };
    const go = async (C, p) => { const r = await page.goto(app.url(`/index.php/${C.path}/en/${p}`)); await idle(page); await sleep(400); return r ? r.status() : null; };
    const article = async (C, key, suffix = '') => go(C, `article/view/${C.arts[key].id}${suffix}`);
    try {
        // ============================================================ deftheme: the Default Theme's article page (A27, A28, A29)
        if (on('deftheme')) await sect('deftheme', async () => {
            await visitor();
            const out = {};
            out.status = await article(A, 'full');
            await snap(page, 'dt-01-full-article-default-visitor');
            out.page = await page.evaluate(() => {
                const t = (e) => (e ? (e.innerText || '').replace(/\s+/g, ' ').trim() : null);
                return {funders: t(document.querySelector('.item.funders')), authors: [...document.querySelectorAll('.item.authors li')].map(t),
                    roles: [...document.querySelectorAll('.item.authors .userGroup, .item.authors .roles')].map(t), stats: !!document.querySelector('#usageStatsChart, .item.downloads_chart, canvas'),
                    labels: [...document.querySelectorAll('.main_entry h2.label, .entry_details h2.label, h2.label')].map(t)};
            });
            await asUser(mgr(A));
            const panel = await openTheme(page, app, A.path);
            await snap(page, 'dt-02-theme-tab-default-mgr');
            out.themeFields = await panel.evaluate((root) => [...root.querySelectorAll('.pkpFormField')].map((f) => (f.querySelector('legend, label') || {}).innerText).filter(Boolean).map((s) => s.replace(/\s+/g, ' ').trim()));
            out.displayStats = await readOpts(panel.locator('.pkpFormField').filter({hasText: 'Usage statistics display options'}).first()).catch(() => null);
            if (!out.displayStats) out.displayStatsRadios = await panel.locator('.pkpFormField').filter({hasText: 'Usage statistics'}).first().innerText().catch(() => null);
            fact('deftheme', out);
            await visitor();
        });

        // ============================================================ switch: choose Eidos on every scratch journal, record the defaults
        if (on('switch')) await sect('switch', async () => {
            for (const key of ['A', 'P', 'N']) {
                const C = S[key];
                await asUser(mgr(C));
                if (!C.eidosSeeded) {
                    await openWebsite(page, app, C.path, 'plugins');
                    const row = page.locator('tr.gridRow').filter({hasText: /Eidos/}).first();
                    await row.locator('input[type=checkbox]').first().check();
                    await idle(page); await sleep(800);
                }
                let panel = await openTheme(page, app, C.path);
                await panel.locator('select').first().selectOption('eidos');
                await sleep(1200); await idle(page);
                const r = await saveTheme(page, panel);
                panel = await openTheme(page, app, C.path);
                const out = {save: {status: r.status, saved: r.saved},
                    highlight: await readOpts(optField(panel, 'Article Highlight Metadata')),
                    sidebar: await readOpts(optField(panel, 'Article Sidebar Metadata')),
                    share: await readOpts(optField(panel, 'Social Share Options'))};
                if (key === 'A' || key === 'N') {
                    await optField(panel, 'Article Highlight Metadata').scrollIntoViewIfNeeded().catch(() => {});
                    await snap(page, `sw-${key}-theme-tab-eidos-mgr`);
                    await loc(page, 'Theme tab (Eidos): "Article Highlight Metadata" field', optField(panel, 'Article Highlight Metadata'));
                    await loc(page, 'Theme tab (Eidos): "Article Sidebar Metadata" field', optField(panel, 'Article Sidebar Metadata'));
                    await loc(page, 'Theme tab (Eidos): "Social Share Options" field', optField(panel, 'Social Share Options'));
                }
                fact(`switch-${key}`, out);
            }
            await visitor();
        });

        // ============================================================ top: Rule 28 (title, authors, iDs, "View author roles and details")
        if (on('top')) await sect('top', async () => {
            await visitor();
            const out = {};
            await article(A, 'full');
            await snap(page, 'tp-01-full-article-visitor');
            out.full = await art(page);
            await loc(page, 'Article page (Eidos): the authors line', page.locator('ul.article-authors'));
            await loc(page, 'Article page (Eidos): an author\'s ORCID link', page.locator('.article-authors a.orcid-link').first());
            await loc(page, 'Article page (Eidos): "View author roles and details"', page.getByRole('link', {name: 'View author roles and details'}));
            const more = page.getByRole('link', {name: 'View author roles and details'});
            if (await more.count()) {
                await more.click();
                await sleep(1500); await idle(page);
                await snap(page, 'tp-02-full-after-view-author-details');
                const a2 = await art(page);
                out.afterMore = {url: a2.url, tabs: a2.tabs, activeTab: a2.activeTab && {value: a2.activeTab.value, text: a2.activeTab.text.slice(0, 200)}, scrollY: a2.scrollY,
                    authorsTop: await page.locator('#authors').evaluate((e) => Math.round(e.getBoundingClientRect().top)).catch(() => null)};
            }
            // the article with no authors
            await article(A, 'noauth');
            await snap(page, 'tp-03-noauth-article-visitor');
            const na = await art(page);
            out.noauth = {authors: na.authors, more: na.authorsMore, activeTab: na.activeTab && na.activeTab.text.slice(0, 300)};
            // an article with authors but no detail of any kind (the "Author Details" axis)
            await article(A, 'two');
            await snap(page, 'tp-04-two-article-visitor');
            const tw = await art(page);
            out.two = {authors: tw.authors, more: tw.authorsMore, activeTab: tw.activeTab && tw.activeTab.text.slice(0, 600)};
            out.twoAuthorRoles = sql(app, `SELECT a.author_id, string_agg(coalesce(r.contributor_role_identifier, 'credit:' || c.credit_role_id), ',') FROM authors a LEFT JOIN credit_contributor_roles c ON c.contributor_id = a.author_id LEFT JOIN contributor_roles r ON r.contributor_role_id = c.contributor_role_id WHERE a.publication_id = ${AR.two.pub} GROUP BY a.author_id`);
            fact('top', out);
        });

        // ============================================================ download: Rule 29's "Download"
        if (on('download')) await sect('download', async () => {
            await visitor();
            const out = {};
            for (const key of ['full', 'two', 'supp', 'jats']) {
                await article(A, key);
                const a = await art(page);
                const btn = page.locator('.article-sidebar-top .article-download-button').first();
                const kind = await btn.evaluate((e) => e.tagName).catch(() => null);
                await snap(page, `dl-${key}-article-visitor`);
                const o = {download: a.download, kind};
                if (kind === 'A') {
                    o.press = await pressAndSee(page, btn);
                    await snap(page, `dl-${key}-after-press`);
                } else if (kind) {
                    await btn.click(); await sleep(700);
                    await snap(page, `dl-${key}-list-open`);
                    o.list = await galleyLinks(page, '.dropdown-content, .article-download-downloads');
                    o.listText = flat(await page.locator('.article-download-downloads').innerText().catch(() => null), 400);
                    const first = page.locator('.article-download-downloads a').first();
                    if (await first.count()) { o.pressFirst = await pressAndSee(page, first); await snap(page, `dl-${key}-after-first`); }
                    if (key === 'two') await loc(page, 'Article page (Eidos): "Download" button (two or more downloads)', page.locator('.article-sidebar-top button.article-download-button'));
                }
                out[key] = o;
            }
            fact('download', out);
        });

        // ============================================================ cite: Rule 29's "Cite" (A with the plugin, N without)
        if (on('cite')) await sect('cite', async () => {
            await visitor();
            await context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
            const out = {};
            await article(A, 'full');
            const cite = page.locator('button.article-sidebar-cite-button');
            out.citeCount = await cite.count();
            await loc(page, 'Article page (Eidos): "Cite"', cite);
            if (out.citeCount) {
                await cite.click(); await sleep(1200); await idle(page);
                const s = await snap(page, 'ct-01-cite-window-visitor');
                out.dialog = flat(s.text && s.text.dialog, 1500);
                const dlg = page.getByRole('dialog').last();
                out.dialogButtons = await dlg.locator('button, a').evaluateAll((els) => els.map((e) => (e.innerText || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim()).filter(Boolean));
                const more = dlg.getByRole('button', {name: /More Citation Formats/});
                if (await more.count()) {
                    await more.first().click(); await sleep(800);
                    const s2 = await snap(page, 'ct-02-cite-more-formats');
                    out.more = flat(s2.text && s2.text.dialog, 1500);
                    out.moreLinks = await dlg.locator('a, button').evaluateAll((els) => els.map((e) => ({t: (e.innerText || '').replace(/\s+/g, ' ').trim(), h: e.getAttribute('href')})).filter((x) => x.t).slice(0, 30));
                }
                const copy = dlg.getByRole('button', {name: /Copy to clipboard/});
                if (await copy.count()) {
                    await copy.first().click(); await sleep(600);
                    out.copyAfter = flat(await dlg.innerText().catch(() => null), 1500);
                    out.clipboard = flat(await page.evaluate(() => navigator.clipboard.readText()).catch((e) => `ERR ${e.message}`), 400);
                    await snap(page, 'ct-03-cite-after-copy');
                }
                await page.keyboard.press('Escape'); await sleep(400);
            }
            // N: the citation plugin not enabled
            await article(N, 'one');
            await snap(page, 'ct-04-N-article-visitor');
            out.N = {cite: await page.locator('button.article-sidebar-cite-button').count(), top: (await art(page)).topButtons};
            fact('cite', out);
        });

        // ============================================================ share: Rule 30 at the default (all eight)
        if (on('share')) await sect('share', async () => {
            await visitor();
            await context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
            const out = {};
            const openShare = async () => {
                await article(A, 'full');
                await page.locator('.article-sidebar-share-button').first().click(); await sleep(700);
            };
            await openShare();
            await snap(page, 'sh-01-share-open-visitor');
            await loc(page, 'Article page (Eidos): "Share"', page.locator('.article-sidebar-share-button'));
            out.items = await page.locator('ul.share-links > li').evaluateAll((els) => els.map((li) => {
                const a = li.querySelector('a'); const c = li.querySelector('.share-link-copy, button');
                return {text: li.innerText.replace(/\s+/g, ' ').trim(), href: a ? a.getAttribute('href') : null, target: a ? a.getAttribute('target') : null, copy: !!c && !a};
            }));
            out.pressed = [];
            for (const it of out.items) {
                if (it.copy) continue;
                await openShare();
                const link = page.locator('ul.share-links a.share-link').filter({hasText: new RegExp(`^\\s*${it.text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`)}).first();
                const before = external.length;
                const popupP = page.context().waitForEvent('page', {timeout: 5000}).catch(() => null);
                await link.click().catch((e) => out.pressed.push({text: it.text, error: flat(e.message, 200)}));
                const popup = await popupP;
                let popupUrl = null;
                if (popup) { await sleep(1200); popupUrl = popup.url(); await popup.close().catch(() => {}); }
                out.pressed.push({text: it.text, popup: !!popup, popupUrl, external: external.slice(before), samePage: page.url()});
            }
            await openShare();
            const copy = page.locator('ul.share-links .share-link-copy').first();
            if (await copy.count()) {
                await copy.click(); await sleep(500);
                out.copyText = flat(await page.locator('ul.share-links').innerText().catch(() => null), 300);
                out.clipboard = await page.evaluate(() => navigator.clipboard.readText()).catch((e) => `ERR ${e.message}`);
                await snap(page, 'sh-02-after-copy');
                await sleep(3000);
                out.copyTextLater = flat(await page.locator('ul.share-links').innerText().catch(() => null), 300);
            }
            fact('share', out);
        });

        // ============================================================ mblocks: Rules 31–32, Settings 10 (sidebar: Keywords, Issue, Metrics; highlight order)
        if (on('mblocks')) await sect('mblocks', async () => {
            const out = {};
            await visitor();
            // the defaults first, on the full article
            await article(A, 'full');
            await snap(page, 'mb-01-full-defaults-visitor');
            out.defaults = await art(page).then((a) => ({highlight: a.highlight, sidebar: a.sidebar}));
            // tick for the sidebar: Keywords, Issue, Metrics (beside the defaults); highlight: DOI, Section, Keywords (Section moved up)
            await asUser(mgr(A));
            let panel = await openTheme(page, app, A.path);
            const sb = optField(panel, 'Article Sidebar Metadata');
            const before = await readOpts(sb);
            const keep = before.options.filter((o) => o.checked).map((o) => o.value);
            const val = (lab) => (before.options.find((o) => o.label.startsWith(lab)) || {}).value;
            out.sidebarSet = await setOpts(sb, [...keep, val('Keywords'), val('Issue'), val('Metrics')].filter(Boolean));
            const hl = optField(panel, 'Article Highlight Metadata');
            const hb = await readOpts(hl);
            const hval = (lab) => (hb.options.find((o) => o.label.startsWith(lab)) || {}).value;
            out.highlightSet = await setOpts(hl, [hval('Section'), hval('DOI'), hval('Keywords')].filter(Boolean));
            out.save = await saveTheme(page, panel);
            panel = await openTheme(page, app, A.path);
            out.reopened = {sidebar: await readOpts(optField(panel, 'Article Sidebar Metadata')), highlight: await readOpts(optField(panel, 'Article Highlight Metadata'))};
            await visitor();
            for (const key of ['full', 'two', 'none', 'ao', 'rev']) {
                await article(A, key);
                await snap(page, `mb-02-${key}-after-tick-visitor`);
                const a = await art(page);
                out[key] = {highlight: a.highlight, sidebar: a.sidebar};
            }
            // the version history list (the "Version" block)
            await article(A, 'full');
            const vh = page.locator('.metadata-version-dropdown-trigger, button').filter({hasText: 'Version history'}).first();
            if (await vh.count()) { await vh.click(); await sleep(600); await snap(page, 'mb-03-version-history-open'); out.versionHistory = flat(await page.locator('.metadata-versions-list').innerText().catch(() => null), 300); }
            out.metricsRows = sql(app, `SELECT submission_id, assoc_type, sum(metric) FROM metrics_submission WHERE context_id = ${A.id} GROUP BY 1, 2 ORDER BY 1, 2`).split('\n');
            fact('mblocks', out);
        });

        // ============================================================ tabs: Rule 33, Settings 19–20 (off, then on; the address; narrow)
        if (on('tabs')) await sect('tabs', async () => {
            const out = {};
            const openReviewSetup = async () => {
                await page.goto(app.url(`/index.php/${A.path}/en/management/settings/workflow`)); await idle(page);
                await page.locator('#review-button').first().click(); await idle(page);
                await page.locator('#reviewSetup-button').first().click(); await idle(page); await sleep(500);
            };
            const readTabs = async (name, key) => { await article(A, key); await snap(page, name); const a = await art(page); return {tabs: a.tabs, sidebar: (a.sidebar || []).map((b) => b.heading)}; };
            // the review setting off (the seed has it on), comments off
            await asUser(mgr(A));
            await openReviewSetup();
            const box = page.getByRole('checkbox', {name: /Make reviewer comments publicly visible/});
            const revPanel = page.locator('form').filter({has: box}).first();
            out.reviewBoxBefore = await box.isChecked().catch(() => null);
            await snap(page, 'tb-00-review-setup-mgr');
            if (out.reviewBoxBefore) { await box.uncheck(); out.saveOff = await saveForm(page, revPanel, /\/api\/v1\/contexts\/\d+/); }
            await visitor();
            out.off = {rev: await readTabs('tb-01-rev-tabs-both-off', 'rev'), none: await readTabs('tb-01-none-tabs-both-off', 'none')};
            // review on (screen), comments still off
            await asUser(mgr(A));
            await openReviewSetup();
            const box2 = page.getByRole('checkbox', {name: /Make reviewer comments publicly visible/});
            await box2.check();
            out.saveOn = await saveForm(page, page.locator('form').filter({has: box2}).first(), /\/api\/v1\/contexts\/\d+/);
            await visitor();
            out.reviewOn = {rev: await readTabs('tb-02-rev-tabs-review-on', 'rev'), none: await readTabs('tb-02-none-tabs-review-on', 'none')};
            // comments on (screen)
            await asUser(mgr(A));
            await page.goto(app.url(`/index.php/${A.path}/en/management/settings/website`)); await idle(page);
            await page.getByRole('tab', {name: 'Content', exact: true}).click(); await idle(page);
            await page.getByRole('tab', {name: 'Comments', exact: true}).click(); await idle(page); await sleep(500);
            const cbox = page.getByRole('checkbox', {name: 'Enable Public Comments', exact: true});
            const cform = page.locator('form').filter({has: cbox}).first();
            out.commentsBox = {label: await cform.innerText().then((x) => flat(x, 400)).catch(() => null), before: await cbox.isChecked().catch(() => null)};
            await snap(page, 'tb-03-comments-setting-mgr');
            await cbox.check();
            out.saveComments = await saveForm(page, cform, /\/api\/v1\/contexts\/\d+/);
            out.bothOnMgr = await readTabs('tb-04-full-tabs-both-on-mgr', 'full');
            await visitor();
            out.bothOn = {full: await readTabs('tb-04-full-tabs-both-on', 'full'), rev: await readTabs('tb-04-rev-tabs-both-on', 'rev'), none: await readTabs('tb-04-none-tabs-both-on', 'none')};
            await asUser(`${A.tag}rdr`);
            out.bothOnReader = await readTabs('tb-04-rev-tabs-both-on-reader', 'rev');
            await visitor();
            // press "Metadata": the address; then open it afresh
            await article(A, 'full');
            await pressTab(page, 'Metadata');
            await snap(page, 'tb-05-full-metadata-pressed');
            out.pressedUrl = page.url();
            out.pressedActive = (await art(page)).activeTab;
            await loc(page, 'Article page (Eidos): a tab ("Metadata")', page.locator('.article-tabs-list-triggers [role="tab"]').filter({hasText: 'Metadata'}));
            const p2 = await context.newPage();
            await p2.goto(out.pressedUrl); await idle(p2); await sleep(800);
            await snap(p2, 'tb-06-metadata-address-fresh');
            out.freshActive = (await art(p2)).activeTab;
            out.freshTabs = (await art(p2)).tabs;
            await p2.close();
            // every tab pressed: its address
            out.addresses = {};
            for (const n of ['Peer Review', 'Comments', 'Metrics', 'Article']) {
                await pressTab(page, n).catch(() => {});
                out.addresses[n] = page.url();
            }
            // narrow window: the "Expand" list
            await page.setViewportSize({width: 390, height: 844});
            await article(A, 'full');
            await snap(page, 'tb-07-full-narrow');
            out.narrow = {tabs: (await art(page)).tabs};
            const exp = page.locator('.article-tabs-popover-trigger');
            out.expand = {count: await exp.count(), visible: await exp.isVisible().catch(() => null), name: await exp.innerText().then((x) => flat(x)).catch(() => null)};
            await loc(page, 'Article page (Eidos): "Expand" (narrow window)', exp);
            if (out.expand.visible) {
                await exp.click(); await sleep(700);
                await snap(page, 'tb-08-full-narrow-expand-open');
                out.expand.list = await page.locator('.article-tabs-popover-item').evaluateAll((els) => els.map((e) => ({text: e.innerText.replace(/\s+/g, ' ').trim(), visible: !!e.getClientRects().length})));
                const it = page.locator('.article-tabs-popover-item').filter({hasText: 'Metadata'}).first();
                if (await it.isVisible().catch(() => false)) { await it.click(); await sleep(800); out.expand.afterPick = {url: page.url(), active: ((await art(page)).activeTab || {}).value}; }
            }
            await page.setViewportSize({width: 1280, height: 900});
            fact('tabs', out);
        });

        // ============================================================ article: Rule 34, A28, A29
        if (on('article')) await sect('article', async () => {
            await visitor();
            const out = {};
            await article(A, 'full');
            await snap(page, 'ar-01-full-article-tab-visitor');
            out.sections = await page.evaluate(() => [...document.querySelectorAll('.article-sections > section')].map((s) => ({cls: s.className, heading: (s.querySelector('h3') || {}).innerText, text: s.innerText.replace(/\s+/g, ' ').trim().slice(0, 600)})));
            out.authorDetails = await page.evaluate(() => [...document.querySelectorAll('.author-detail')].map((d) => ({html: d.innerHTML.replace(/\s+/g, ' ').slice(0, 900), text: d.innerText.replace(/\s+/g, ' ').trim(),
                links: [...d.querySelectorAll('a')].map((a) => ({text: a.innerText.replace(/\s+/g, ' ').trim(), href: a.getAttribute('href')}))})));
            const refs = page.locator('#article-references');
            out.refsBefore = await refs.evaluate((e) => ({h: Math.round(e.getBoundingClientRect().height), open: e.dataset.open, lastVisible: (() => { const r = document.createRange(); return e.innerText.includes('K4 LAST REFERENCE'); })()})).catch(() => null);
            const va = page.getByRole('button', {name: 'View all references'});
            out.viewAll = {count: await va.count(), visible: await va.isVisible().catch(() => null)};
            await loc(page, 'Article page (Eidos): "View all references"', va);
            if (out.viewAll.visible) {
                await va.click(); await sleep(700);
                await snap(page, 'ar-02-full-references-open');
                out.refsAfter = await refs.evaluate((e) => ({h: Math.round(e.getBoundingClientRect().height), open: e.dataset.open})).catch(() => null);
                out.viewAllAfter = await page.locator('#article-references button').allInnerTexts().catch(() => null);
            }
            // "View all references" where the list is cut (a narrow window)
            await page.setViewportSize({width: 390, height: 844});
            await article(A, 'full');
            const va2 = page.getByRole('button', {name: 'View all references'});
            out.narrowRefs = {count: await va2.count(), visible: await va2.isVisible().catch(() => null), before: await refs.evaluate((e) => ({h: Math.round(e.getBoundingClientRect().height), open: e.dataset.open})).catch(() => null)};
            await snap(page, 'ar-03-full-references-narrow');
            if (out.narrowRefs.visible) {
                await va2.click(); await sleep(700);
                await snap(page, 'ar-04-full-references-narrow-open');
                out.narrowRefs.after = await refs.evaluate((e) => ({h: Math.round(e.getBoundingClientRect().height), open: e.dataset.open, buttons: [...e.querySelectorAll('button')].map((b) => ({text: b.innerText.trim(), visible: !!b.getClientRects().length && getComputedStyle(b).display !== 'none'}))})).catch(() => null);
            }
            await page.setViewportSize({width: 1280, height: 900});
            await article(A, 'full');
            out.pageText = flat(await page.locator('.page-article').innerText(), 6000);
            out.funderAnywhere = /K4 Science Fund|G-4242|K4 Grant/.test(out.pageText);
            out.translatorAnywhere = /Translator/.test(out.pageText);
            // every tab's text, for the funder and the role
            out.tabTexts = {};
            for (const n of ['Metadata', 'Metrics', 'Peer Review', 'Comments']) {
                await pressTab(page, n).catch(() => {});
                const a = await art(page);
                out.tabTexts[n] = (a.activeTab || {}).text;
            }
            out.funderInTabs = Object.values(out.tabTexts).some((x) => /K4 Science Fund/.test(x || ''));
            out.htmlHasFunder = await page.evaluate(() => /K4 Science Fund/.test(document.documentElement.outerHTML));
            fact('article', out);
        });

        // ============================================================ metatabs: Rule 35
        if (on('metatabs')) await sect('metatabs', async () => {
            await visitor();
            const out = {};
            for (const key of ['full', 'two']) {
                await article(A, key);
                await pressTab(page, 'Metadata');
                await snap(page, `mt-01-${key}-metadata-tab`);
                out[`${key}Metadata`] = await page.evaluate(() => [...document.querySelectorAll('.article-tab-metadata .metadata-block')].map((b) => ({id: [...b.classList].find((c) => c.startsWith('metadata-block-id-')), heading: (b.querySelector('.metadata-block-title') || {}).innerText, text: (b.querySelector('.metadata-block-content') || {}).innerText?.replace(/\s+/g, ' ').trim().slice(0, 160)})));
                await pressTab(page, 'Metrics');
                await sleep(1500);
                await snap(page, `mt-02-${key}-metrics-tab`);
                out[`${key}Metrics`] = await page.evaluate(() => {
                    const r = document.querySelector('.article-tab-metrics');
                    return r ? {text: r.innerText.replace(/\s+/g, ' ').trim().slice(0, 600), canvas: r.querySelectorAll('canvas').length, svg: r.querySelectorAll('svg').length, html: r.innerHTML.replace(/\s+/g, ' ').slice(0, 600)} : null;
                });
            }
            await loc(page, 'Article page (Eidos): the "Metrics" tab chart', page.locator('.article-tab-metrics canvas, .article-tab-metrics svg').first());
            // the chart's data as the page carries it, and the tab opened by its address
            out.chartConfig = await page.locator('.article-tab-metrics').evaluate((e) => e.innerHTML.length).catch(() => null);
            await article(A, 'full', '?section=metrics');
            await sleep(1500);
            await snap(page, 'mt-03-full-metrics-address');
            out.metricsByAddress = await page.locator('.article-tab-metrics canvas').evaluate((c) => ({w: c.width, h: c.height, style: c.getAttribute('style')})).catch(() => null);
            out.usageRows = sql(app, `SELECT date, assoc_type, sum(metric) FROM metrics_submission WHERE submission_id = ${AR.full.id} GROUP BY 1, 2 ORDER BY 1, 2`).split('\n');
            fact('metatabs', out);
        });

        // ============================================================ peer: Rule 36, A25, A30–A33
        if (on('peer')) await sect('peer', async () => {
            await visitor();
            const out = {};
            const readPeer = () => page.evaluate(() => {
                const t = (e) => (e ? (e.innerText || '').replace(/\s+/g, ' ').trim() : null);
                const r = document.querySelector('.article-tab-peer-review');
                if (!r) return null;
                const vis = (e) => !!(e && e.getClientRects().length);
                return {
                    text: t(r).slice(0, 3000),
                    sortButtons: [...r.querySelectorAll('.article-tab-peer-review-tabs-button')].map((b) => ({text: t(b), selected: b.getAttribute('aria-selected')})),
                    sections: [...r.querySelectorAll('section.peer-reviews')].filter(vis).map((s) => ({aria: s.getAttribute('aria-label'), title: t(s.querySelector('.peer-reviews-title')), titleHtml: (s.querySelector('.peer-reviews-title') || {}).outerHTML?.replace(/\s+/g, ' '), subtitle: t(s.querySelector('.peer-reviews-subtitle')),
                        items: [...s.querySelectorAll('.peer-reviews-item')].map((i) => ({title: t(i.querySelector('.peer-review-trigger-title')), subtitle: t(i.querySelector('.peer-review-trigger-subtitle')), toggle: t(i.querySelector('.peer-review-trigger-toggle')), open: i.getAttribute('data-state'),
                            content: t(i.querySelector('.peer-review-content'))}))})),
                };
            });
            await article(A, 'rev');
            await snap(page, 'pr-01-rev-article-visitor');
            out.sidebar = (await art(page)).sidebar;
            await pressTab(page, 'Peer Review');
            await snap(page, 'pr-02-rev-peer-review-tab');
            out.byRound = await readPeer();
            await loc(page, 'Article page (Eidos): a review row\'s trigger', page.locator('.peer-review-trigger').first());
            await loc(page, 'Article page (Eidos): "Sort by:" "Reviewer"', page.locator('.article-tab-peer-review-tabs-button').filter({hasText: 'Reviewer'}));
            // open every row (round view)
            const trig = page.locator('.article-tab-peer-review [data-state] .peer-review-trigger:visible');
            const n = await trig.count();
            for (let i = 0; i < n; i++) { await trig.nth(i).click().catch(() => {}); await sleep(300); }
            await snap(page, 'pr-03-rev-rows-opened');
            out.opened = await readPeer();
            // close the first
            if (n) { await trig.nth(0).click().catch(() => {}); await sleep(300); out.closedFirst = (await readPeer()).sections[0]?.items[0]; }
            // sort by reviewer
            await page.locator('.article-tab-peer-review-tabs-button').filter({hasText: 'Reviewer'}).first().click();
            await sleep(700);
            await snap(page, 'pr-04-rev-sort-by-reviewer');
            out.byReviewer = await readPeer();
            // the review DOI's registered address
            const ras = (AR.rev.rasAfter || []).map((l) => l.split('|'));
            const open1 = ras.find((r) => /rv1$/.test(r[1]) && r[2] === '1');
            if (open1) {
                const addr = `article/view/${AR.rev.id}?tab=peer-review-record&reviewId=${open1[0]}`;
                out.doiAddr = addr;
                await go(A, addr);
                await snap(page, 'pr-05-review-doi-address');
                const a = await art(page);
                out.doiAddrRead = {url: a.url, tabs: a.tabs, active: a.activeTab && {value: a.activeTab.value, text: a.activeTab.text.slice(0, 200)}, scrollY: a.scrollY};
                // the address Eidos's own tabs write, for comparison
                await go(A, `article/view/${AR.rev.id}?section=peer-review`);
                await snap(page, 'pr-06-section-peer-review-address');
                const b = await art(page);
                out.sectionAddrRead = {active: b.activeTab && b.activeTab.value, scrollY: b.scrollY};
            }
            // the sidebar link "peer review record"
            await article(A, 'rev');
            const rec = page.locator('.metadata-block-id-peer-review a').first();
            out.recordLink = {text: await rec.innerText().catch(() => null), href: await rec.getAttribute('href').catch(() => null)};
            if (await rec.count()) { await rec.click(); await sleep(800); out.recordLink.after = {url: page.url(), active: ((await art(page)).activeTab || {}).value}; }
            // never reviewed
            await article(A, 'none');
            await snap(page, 'pr-07-none-article-visitor');
            out.none = {sidebar: (await art(page)).sidebar, tabs: (await art(page)).tabs};
            const rec2 = page.locator('.metadata-block-id-peer-review a').first();
            out.none.link = {text: await rec2.innerText().catch(() => null), href: await rec2.getAttribute('href').catch(() => null)};
            if (await rec2.count()) { await rec2.click(); await sleep(800); await snap(page, 'pr-08-none-after-record-link'); out.none.after = {url: page.url(), active: (await art(page)).activeTab}; }
            await pressTab(page, 'Peer Review').catch(() => {});
            await snap(page, 'pr-09-none-peer-review-tab');
            out.none.tab = await readPeer();
            out.responseDb = sql(app, `SELECT response_id, created_at, date_confirmed FROM review_round_author_responses WHERE response_id = ${AR.rev.responseId || 0}`);
            out.recs = sql(app, `SELECT rr.reviewer_recommendation_id, rr.type, s.setting_value FROM reviewer_recommendations rr LEFT JOIN reviewer_recommendation_settings s ON s.reviewer_recommendation_id = rr.reviewer_recommendation_id AND s.setting_name = 'title' AND s.locale = 'en' WHERE rr.context_id = ${A.id} ORDER BY 1`).split('\n');
            fact('peer', out);
        });

        // ============================================================ comments: Rule 37, A34
        if (on('comments')) await sect('comments', async () => {
            await visitor();
            const out = {};
            await article(A, 'full');
            await pressTab(page, 'Comments');
            await sleep(1500); await idle(page);
            await snap(page, 'cm-01-full-comments-tab-visitor');
            out.tab = await page.evaluate(() => {
                const r = document.querySelector('.article-tab-comments');
                return r ? {text: r.innerText.replace(/\s+/g, ' ').trim().slice(0, 2500), links: [...r.querySelectorAll('a')].map((a) => ({text: a.innerText.trim(), href: a.getAttribute('href')})),
                    times: [...r.querySelectorAll('time, [datetime]')].map((x) => ({text: x.innerText, dt: x.getAttribute('datetime')}))} : null;
            });
            out.tabName = (await art(page)).tabs;
            out.rows = sql(app, `SELECT user_comment_id, comment_text, created_at FROM user_comments WHERE publication_id = ${AR.full.pub} ORDER BY created_at`).split('\n');
            // sign in from the tab
            const login = page.locator('.article-tab-comments a[href*="login"], .article-tab-comments a').filter({hasText: /log ?in|sign ?in/i}).first();
            out.loginLink = {count: await login.count(), text: await login.innerText().catch(() => null), href: await login.getAttribute('href').catch(() => null)};
            await loc(page, 'Article page (Eidos): the comments tab\'s sign-in link', login);
            if (out.loginLink.count) {
                await login.click(); await page.waitForLoadState('domcontentloaded').catch(() => {}); await idle(page); await sleep(500);
                await snap(page, 'cm-02-login-from-comments');
                out.loginPage = page.url();
                const user = page.getByRole('textbox', {name: /Username|Email/i}).first();
                await user.fill(`${A.tag}rdr`);
                await page.locator('input[type=password]').first().fill(`${A.tag}rdr${A.tag}rdr`);
                await Promise.all([page.waitForLoadState('load').catch(() => {}), page.locator('form button[type=submit], form input[type=submit]').first().click()]);
                await sleep(2000); await idle(page);
                await snap(page, 'cm-03-after-sign-in');
                const a = await art(page).catch(() => null);
                out.afterSignIn = {url: page.url(), active: a && a.activeTab && a.activeTab.value, tabs: a && a.tabs, scrollY: a && a.scrollY};
                out.form = await page.evaluate(() => { const r = document.querySelector('.article-tab-comments'); return r ? {text: r.innerText.replace(/\s+/g, ' ').trim().slice(0, 800), textareas: r.querySelectorAll('textarea, [contenteditable=true]').length, buttons: [...r.querySelectorAll('button')].map((b) => b.innerText.trim()).filter(Boolean)} : null; });
            }
            fact('comments', out);
            await visitor();
        });

        // ============================================================ versions: Rule 28's notices, "Posted" (a9)
        if (on('versions')) await sect('versions', async () => {
            const out = {};
            const V = AR.ver;
            if (!A.v2) {
                const {PublishScreen} = require(path.resolve(__dirname, '../../../../../apps/ojs/playwright/pages/PublishSchedulePages.js'));
                await asUser(mgr(A));
                const pub = new PublishScreen(page, A.path);
                await pub.gotoWorkflow(V.id);
                const dialog = await pub.openCreateVersionDialog();
                out.versionDialog = flat(await dialog.innerText().catch(() => null), 600);
                const newId = await pub.confirmVersionDialog(dialog);
                await idle(page); await sleep(1500);
                await snap(page, 'vs-01-new-version-made');
                A.v2 = newId; save();
                // the editor's own "Preview"
                const pv = await pub.pressPreview().catch((e) => `ERR ${flat(e.message, 200)}`);
                await idle(page); await sleep(600);
                await snap(page, 'vs-02-preview-pressed-mgr');
                out.previewPressed = {url: pv, read: await art(page).then((a) => ({notices: a.notices, h1: a.h1})).catch(() => null)};
            }
            const prevAddr = `article/view/${V.id}/version/${A.v2}`;
            out.preview = {};
            for (const who of ['mgr', 'se', 'au', 'rdr', null]) {
                if (who) await asUser(`${A.tag}${who}`); else await visitor();
                const st = await go(A, prevAddr);
                await snap(page, `vs-03-preview-${who || 'visitor'}`);
                const a = await art(page).catch(() => null);
                out.preview[who || 'visitor'] = {status: st, url: page.url(), notices: a && a.notices, h1: a && a.h1, title: await page.title()};
            }
            // press the notice's link (manager)
            await asUser(mgr(A));
            await go(A, prevAddr);
            const nl = page.locator('.notice a').first();
            if (await nl.count()) { const pr = await pressAndSee(page, nl); out.previewLink = {href: pr.href, after: pr.after}; await snap(page, 'vs-04-preview-link-pressed'); }
            // publish the new version
            if (!A.v2published) {
                const {PublishScreen} = require(path.resolve(__dirname, '../../../../../apps/ojs/playwright/pages/PublishSchedulePages.js'));
                const pub = new PublishScreen(page, A.path);
                await pub.gotoWorkflow(V.id);
                await sleep(1500);
                const confirm = page.getByRole('dialog').filter({hasText: /Are you sure you want to publish this|publish/i});
                const btn = page.getByRole('button', {name: 'Publish', exact: true}).first();
                await btn.click();
                await sleep(1500);
                const dlg = page.getByRole('dialog').last();
                out.publishDialog = flat(await dlg.innerText().catch(() => null), 800);
                const published = page.waitForResponse((r) => /\/publications\/\d+\/publish/.test(r.url()), {timeout: 30_000}).catch(() => null);
                const confirmBtn = dlg.getByRole('button', {name: /^(Publish|Confirm)$/}).last();
                await confirmBtn.click().catch(() => {});
                let r = await published;
                if (!r) { const again = page.getByRole('dialog').last().getByRole('button', {name: 'Publish', exact: true}); if (await again.count()) { const p2 = page.waitForResponse((x) => /\/publications\/\d+\/publish/.test(x.url()), {timeout: 30_000}).catch(() => null); await again.click(); r = await p2; } }
                out.publishStatus = r ? r.status() : null;
                await idle(page); await sleep(800);
                await snap(page, 'vs-05-new-version-published');
                if (r && r.ok()) { A.v2published = true; save(); }
                void confirm;
            }
            out.pubs = sql(app, `SELECT publication_id, status, version_stage, version_major, version_minor, date_published FROM publications WHERE submission_id = ${V.id} ORDER BY publication_id`).split('\n');
            await visitor();
            await go(A, `article/view/${V.id}/version/${V.pub}`);
            await snap(page, 'vs-06-earlier-version-visitor');
            const old = await art(page);
            out.earlier = {notices: old.notices, highlight: old.highlight, sidebar: old.sidebar};
            const ol = page.locator('.notice a').first();
            if (await ol.count()) { const pr = await pressAndSee(page, ol); out.earlierLink = {href: pr.href, after: pr.after}; await snap(page, 'vs-07-earlier-link-pressed'); }
            await article(A, 'ver');
            await snap(page, 'vs-08-current-version-visitor');
            const cur = await art(page);
            out.current = {notices: cur.notices, sidebar: cur.sidebar};
            const vh = page.locator('button').filter({hasText: 'Version history'}).first();
            if (await vh.count()) { await vh.click(); await sleep(600); await snap(page, 'vs-09-version-history'); out.history = await page.locator('.metadata-versions-list a, .metadata-versions-list .metadata-version').evaluateAll((els) => els.map((e) => ({text: e.innerText.trim(), href: e.getAttribute('href')}))); }
            // a9: the version that is not the version of record
            await article(A, 'ao');
            await snap(page, 'vs-10-ao-article-visitor');
            const ao = await art(page);
            out.ao = {highlight: ao.highlight, sidebar: ao.sidebar};
            fact('versions', out);
        });

        // ============================================================ paid: Rule 29's padlock
        if (on('paid')) await sect('paid', async () => {
            await visitor();
            const out = {};
            for (const key of ['one', 'two']) {
                await article(P, key);
                await snap(page, `pd-${key}-article-visitor`);
                const a = await art(page);
                out[key] = {download: a.download, links: await galleyLinks(page, '.article-sidebar-top')};
                const btn = page.locator('.article-sidebar-top button.article-download-button').first();
                if (await btn.count()) { await btn.click(); await sleep(700); out[key].list = await galleyLinks(page, '.article-download-downloads'); await snap(page, `pd-${key}-list-open`); }
                const lock = page.locator('.article-sidebar-top a.galley-link').first();
                if (await lock.count()) { out[key].press = await pressAndSee(page, lock); await snap(page, `pd-${key}-after-press`); }
            }
            out.icons = await page.evaluate(() => null);
            fact('paid', out);
        });

        // ============================================================ plugins: Rule 31 with the URN plugin and Crossmark (N), Settings 24
        if (on('plugins')) await sect('plugins', async () => {
            const out = {};
            await asUser(mgr(N));
            let panel = await openTheme(page, app, N.path);
            const hl = optField(panel, 'Article Highlight Metadata');
            out.before = {highlight: await readOpts(hl), sidebar: await readOpts(optField(panel, 'Article Sidebar Metadata'))};
            await hl.scrollIntoViewIfNeeded().catch(() => {});
            await snap(page, 'pl-01-N-theme-tab-mgr');
            const vals = out.before.highlight.options.filter((o) => /URN|Crossmark|DOI/.test(o.label)).map((o) => o.value);
            out.set = await setOpts(hl, vals);
            out.save = await saveTheme(page, panel);
            out.pubids = sql(app, `SELECT setting_name, setting_value FROM publication_settings WHERE publication_id = ${N.arts.one.pub} AND setting_name LIKE 'pub-id%'`);
            out.doi = sql(app, `SELECT d.doi FROM publications p LEFT JOIN dois d ON d.doi_id = p.doi_id WHERE p.publication_id = ${N.arts.one.pub}`);
            await visitor();
            await article(N, 'one');
            await snap(page, 'pl-02-N-article-visitor');
            const a = await art(page);
            out.article = {highlight: a.highlight, sidebar: a.sidebar};
            fact('plugins', out);
        });

        // ============================================================ shareoff: Rule 30 / Settings 11 (another order, then none)
        if (on('shareoff')) await sect('shareoff', async () => {
            const out = {};
            await asUser(mgr(A));
            let panel = await openTheme(page, app, A.path);
            let f = optField(panel, 'Social Share Options');
            const before = await readOpts(f);
            const vals = before.options.map((o) => o.value);
            // another order: the last two first
            out.reordered = await setOpts(f, [vals[vals.length - 1], vals[0], vals[1]]);
            out.saveReorder = await saveTheme(page, panel);
            await visitor();
            await article(A, 'full');
            await page.locator('.article-sidebar-share-button').first().click(); await sleep(600);
            await snap(page, 'so-01-share-reordered');
            out.listReordered = await page.locator('ul.share-links > li').allInnerTexts().then((x) => x.map((s) => flat(s)));
            // none
            await asUser(mgr(A));
            panel = await openTheme(page, app, A.path);
            f = optField(panel, 'Social Share Options');
            out.none = await setOpts(f, []);
            out.saveNone = await saveTheme(page, panel);
            await snap(page, 'so-02-share-none-saved');
            panel = await openTheme(page, app, A.path);
            out.reopened = await readOpts(optField(panel, 'Social Share Options'));
            await visitor();
            await article(A, 'full');
            await snap(page, 'so-03-article-share-none-visitor');
            const a = await art(page);
            out.article = {share: a.share, top: a.topButtons};
            fact('shareoff', out);
        });

        // ============================================================ presses: "Cite"'s format list, a review's "Cite this peer review" link
        if (on('presses')) await sect('presses', async () => {
            await visitor();
            const out = {};
            await article(A, 'full');
            await page.locator('button.article-sidebar-cite-button').click(); await sleep(1000); await idle(page);
            const dlg = page.getByRole('dialog').last();
            const fmt = dlg.getByRole('combobox', {name: 'More Citation Formats'});
            await loc(page, 'Article page (Eidos): "How to Cite" format list', fmt);
            out.before = flat(await dlg.innerText(), 400);
            if (await fmt.count()) {
                await fmt.selectOption({label: 'MLA'}); await sleep(1500); await idle(page);
                await snap(page, 'ps-01-cite-format-mla');
                out.afterMla = flat(await dlg.innerText(), 400);
            }
            await page.keyboard.press('Escape'); await sleep(300);
            await article(A, 'rev', '?section=peer-review');
            const trig = page.locator('.article-tab-peer-review .peer-review-trigger:visible').first();
            await trig.click(); await sleep(500);
            const doiLink = page.locator('.peer-review-content-doi a').first();
            out.doiLink = {text: await doiLink.innerText().catch(() => null), href: await doiLink.getAttribute('href').catch(() => null), target: await doiLink.getAttribute('target').catch(() => null)};
            await loc(page, 'Article page (Eidos): a review\'s "Cite this peer review" link', doiLink);
            if (await doiLink.count()) {
                const popupP = page.context().waitForEvent('page', {timeout: 6000}).catch(() => null);
                await doiLink.click();
                const popup = await popupP;
                if (popup) {
                    const resp = await popup.waitForEvent('response', {timeout: 8000}).catch(() => null);
                    await popup.waitForLoadState('domcontentloaded').catch(() => {}); await sleep(800);
                    out.doiPopup = {url: popup.url(), status: resp ? resp.status() : null, title: await popup.title().catch(() => null)};
                    await snap(popup, 'ps-02-review-doi-link-popup');
                    await popup.close().catch(() => {});
                } else { out.doiSamePage = page.url(); }
            }
            fact('presses', out);
        });

        // ============================================================ leave: the Theme tab left with a change unsaved
        if (on('leave')) await sect('leave', async () => {
            const out = {};
            await asUser(mgr(A));
            const panel = await openTheme(page, app, A.path);
            const f = optField(panel, 'Article Sidebar Metadata');
            const before = await readOpts(f);
            const first = before.options.find((o) => !o.checked);
            if (first) await f.locator(`input[value="${first.value}"]`).click();
            const d0 = dialogs.length;
            // another side tab, then back
            await page.locator('[role="tabpanel"]#appearance').getByRole('tab', {name: 'Setup', exact: true}).click(); await sleep(800);
            await page.locator('[role="tabpanel"]#appearance').getByRole('tab', {name: 'Theme', exact: true}).click(); await sleep(800);
            out.afterSideTab = (await readOpts(optField(page.locator('[role="tabpanel"]#theme').first(), 'Article Sidebar Metadata'))).options.find((o) => o.value === (first || {}).value);
            // a public page by address
            await page.goto(app.url(`/index.php/${A.path}/en/article/view/${AR.full.id}`)).catch((e) => { out.gotoError = flat(e.message, 200); });
            await idle(page);
            out.dialogs = dialogs.slice(d0);
            await snap(page, 'lv-01-left-theme-tab');
            const p2 = await openTheme(page, app, A.path);
            out.reopened = (await readOpts(optField(p2, 'Article Sidebar Metadata'))).options.find((o) => o.value === (first || {}).value);
            fact('leave', out);
            await visitor();
        });
    } finally {
        fact('dialogs', dialogs);
        fact('external', external.slice(0, 40));
        await close();
    }
});
