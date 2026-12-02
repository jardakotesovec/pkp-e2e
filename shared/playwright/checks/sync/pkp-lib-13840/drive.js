// PR review check — pkp/pkp-lib#13840, "[Body text editor] References & Citations improvements":
// ui-library#1068 + pkp-lib#13929 + ojs#6145 (citation styles, own reference list, selected citation form,
// the stored shape {doc, citationStyle}). Drives OJS "Body Text" on a scratch journal:
//
//   PROBE_FEATURE=U48 PROBE_AGENT=pr13840 node bin/probe.js ojs shared/playwright/checks/sync/pkp-lib-13840/drive.js
//   LEGS=open,cite,…   runs only the named legs (state kept in state-ojs.json; delete it for a fresh seed)
//
// Legs (each on its own submission unless said):
//   open      arrival: the style select, its options, the list's groups, "Cite" greyed or not
//   cite      cursor in the text, "Cite" on Beta (mouse) and on Alpha (keyboard: focus + Enter); the labels, the groups,
//             undo; Save: the POST body's shape; reload: the style and the labels back, nothing unsaved
//   style     the select to APA, Chicago, then MLA: every citation's text and the list; the unstructured reference cited
//   custom    a citation selected: the "Selected Element" form; a custom text saved; the style switched (it stays);
//             emptied (generated again); a reference dropped onto the custom citation is outside the drive (needs drag)
//   typing    text typed right after a newly inserted citation (the PR names it lost)
//   delref    a cited reference deleted on "References", then Body Text reopened: the citation's text, the list
//   export    "Export" › HTML: the HTML posted for the galley, the citations' text in it
//   oldshape  a body text saved in the old shape (the bare document, as main stores it), then the page opened
//             (OLDSHAPE_FILE=1: the stored file overwritten on disk beforehand; OLDSHAPE_NOSAVE=1: no save)
//   sections  A17: a side section opened with one press; a word selected; a citation clicked
//   dropcustom  a reference dragged onto a custom citation (the ids become its text)
//   dragend   references dropped just past the first paragraph's text, at the second's box edge, onto a citation
//   dragpos   the cursor at the start, a reference dropped just past the second paragraph's text (item 5: runs on `main`
//             too, PROBE_AGENT=pr13840main, for the before-evidence)
//   dragways  item 5 against the tool: page.mouse, locator.dragTo() and synthetic DragEvents for the same drop
//   dragundo  unfinished (the undo removes the whole typed text); kept for a later round
// No assertions: facts per leg go to result files; the reader judges.
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, screen, shot, record, idle, tag, outDir, apiAs, sql} = require('../../../probe');

const T = 30_000;
const ONLY = (process.env.LEGS || '').split(',').map((s) => s.trim()).filter(Boolean);
const want = (leg) => !ONLY.length || ONLY.includes(leg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 3000) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const log = (...a) => console.log('[13840]', ...a);
const statePath = (app) => path.join(outDir(), `state-${app.name}.json`);

const REFS = [
    'Alpha, A. (2020). First reference title. Journal of Tests, 1(1), 1-2.',
    'Beta, B. (2021). Second reference title. Journal of Tests, 2(2), 3-4.',
    'Alpha, A. (2020). Third reference title. Journal of Tests, 3(1), 5-6.',
    'An unstructured reference written as free text only, 1999.',
];
// The structure given by hand (the lookup cannot run on a test install): index → fields.
const STRUCT = {
    0: {title: 'First reference title', authors: [{givenName: 'Ann', familyName: 'Alpha'}], date: '2020-03-04', sourceName: 'Journal of Tests', sourceType: 'journal', type: 'journal-article', volume: '1', issue: '1', firstPage: '1', lastPage: '2'},
    1: {title: 'Second reference title', authors: [{givenName: 'Bob', familyName: 'Beta'}], date: '2021-05-06', sourceName: 'Journal of Tests', sourceType: 'journal', type: 'journal-article', volume: '2', issue: '2', firstPage: '3', lastPage: '4'},
    2: {title: 'Third reference title', authors: [{givenName: 'Ann', familyName: 'Alpha'}], date: '2020-07-08', sourceName: 'Journal of Tests', sourceType: 'journal', type: 'journal-article', volume: '3', issue: '1', firstPage: '5', lastPage: '6'},
};

forEachApp(async (app) => {
    const S = fs.existsSync(statePath(app)) ? JSON.parse(fs.readFileSync(statePath(app), 'utf8')) : {};
    const save = () => fs.writeFileSync(statePath(app), JSON.stringify(S, null, 1));
    const fact = (k, v) => { record('facts', {[k]: v}, {merge: true}); log(k, JSON.stringify(v).slice(0, 3000)); };

    // ------------------------------------------------------------------ seed
    if (!S.seeded) {
        const t = tag('u48pr');
        const p = `${t}j`;
        const r1 = await app.api.createContext({tag: p, context: {name: `U48 PR13840 journal ${p}`, acronym: 'PRCS', contactName: 'PR Contact', contactEmail: `${p}c@mail.test`},
            users: [{username: `${p}mgr`, roles: ['manager'], givenName: 'Mira', familyName: 'Manager'}, {username: `${p}au`, roles: ['author'], givenName: 'Ava', familyName: 'Author'}]});
        S.J = {path: r1.path || p, mgr: `${p}mgr`, au: `${p}au`};
        S.s = {};
        for (const k of ['open', 'cite', 'style', 'custom', 'typing', 'delref', 'export', 'oldshape']) {
            const r = await app.api.createSubmission({tag: `${t}${k}`, context: S.J.path, submitter: S.J.au, title: `PR13840 ${k} ${t}`,
                decisions: ['skipExternalReview', 'sendToProduction'], citationsRaw: REFS});
            S.s[k] = {id: r.submissionId, pub: r.publicationId};
        }
        S.seeded = true;
        save();
        fact('seed', S);
    }
    const J = S.J;
    for (const k of ['sections', 'dropcustom', 'dragend', 'dragpos', 'dragundo', 'dragways']) {
        if (S.s[k]) continue;
        const t = tag('u48pr');
        const r = await app.api.createSubmission({tag: `${t}${k}`, context: J.path, submitter: J.au, title: `PR13840 ${k} ${t}`,
            decisions: ['skipExternalReview', 'sendToProduction'], citationsRaw: REFS});
        S.s[k] = {id: r.submissionId, pub: r.publicationId};
        save();
    }

    const {page, close} = await launch(app);
    const consoleErrors = [];
    page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(flat(m.text(), 300)); });
    page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + flat(e.message, 300)));
    page.on('dialog', (d) => d.dismiss().catch(() => {}));
    const posts = [];
    page.on('request', (r) => {
        if (r.method() !== 'GET' && /\/bodyText/.test(r.url())) posts.push({url: r.url().replace(/^https?:\/\/[^/]+/, ''), body: r.postData()});
    });
    await signIn(page, J.mgr);

    const ctxUrl = (s) => app.url(`/index.php/${J.path}/dashboard/editorial?workflowSubmissionId=${s.id}&workflowMenuKey=publication_${s.pub}_bodyText`);
    const R = () => page.locator('.sciflow-body-text').first();
    const editor = () => page.locator('sciflow-editor [contenteditable]').first();
    const refs = () => R().locator('details[data-sidebar-section="references"]');
    const sel = () => R().locator('details[data-sidebar-section="selected-element"]');
    const styleSelect = () => R().locator('#sciflow-citation-style');

    async function structure(s) {
        // Give references 0–2 their structure through the citations API.
        await page.goto(ctxUrl(s));
        await idle(page);
        const list = await (await apiAs(page, 'GET', `submissions/${s.id}/publications/${s.pub}/citations`)).json();
        const items = (list.items || list).slice().sort((a, b) => a.seq - b.seq);
        const out = [];
        for (const [i, f] of Object.entries(STRUCT)) {
            const c = items[Number(i)];
            const r = await apiAs(page, 'PUT', `submissions/${s.id}/publications/${s.pub}/citations/${c.id}`, f);
            out.push({id: c.id, raw: c.rawCitation, status: r.status(), body: r.status() >= 300 ? flat(await r.text(), 300) : null});
        }
        s.citationIds = items.map((c) => ({id: c.id, raw: c.rawCitation}));
        save();
        return out;
    }

    async function open(s) {
        await page.goto(ctxUrl(s));
        await idle(page);
        await editor().waitFor({state: 'visible', timeout: T});
        await page.waitForFunction(() => {
            const el = document.querySelector('#sciflow-citation-style');
            return el && !el.disabled;
        }, null, {timeout: T}).catch(() => {});
        await sleep(800);
    }

    async function state(name) {
        const st = await page.evaluate(() => {
            const root = document.querySelector('.sciflow-body-text');
            const f = (s) => (s || '').replace(/\s+/g, ' ').trim();
            const ed = document.querySelector('sciflow-editor');
            const editable = ed && (ed.shadowRoot ? ed.shadowRoot.querySelector('[contenteditable]') : null) || document.querySelector('sciflow-editor [contenteditable]');
            const selEl = document.querySelector('#sciflow-citation-style');
            const refsSec = root && root.querySelector('details[data-sidebar-section="references"]');
            const groups = refsSec ? [...refsSec.querySelectorAll('section')].map((g) => ({
                heading: f(g.querySelector('h4') && g.querySelector('h4').innerText),
                items: [...g.querySelectorAll('li')].map((li) => ({
                    text: f(li.innerText),
                    highlighted: li.className.includes('border-primary'),
                    citeDisabled: (() => { const b = li.querySelector('button'); return b ? (b.disabled || b.getAttribute('aria-disabled') === 'true') : null; })(),
                })),
            })) : null;
            const selSec = root && root.querySelector('details[data-sidebar-section="selected-element"]');
            return {
                style: selEl ? {value: selEl.value, disabled: selEl.disabled, options: [...selEl.options].map((o) => o.text)} : null,
                refsOpen: refsSec ? refsSec.open : null,
                refsText: refsSec ? f(refsSec.innerText).slice(0, 2500) : null,
                groups,
                selectedOpen: selSec ? selSec.open : null,
                selectedText: selSec ? f(selSec.innerText).slice(0, 1500) : null,
                editorText: editable ? f(editable.innerText) : null,
                cites: editable ? [...editable.querySelectorAll('cite')].map((c) => ({text: f(c.innerText), mode: c.getAttribute('data-citation-mode') || c.getAttribute('citationmode') || null, attrs: [...c.attributes].map((a) => a.name + '=' + a.value.slice(0, 120))})) : null,
                unsaved: root ? /Unsaved Changes/.test(root.innerText) : null,
            };
        });
        fact(name, st);
        await shot(page, name).catch(() => {});
        return st;
    }

    async function cursorEnd() {
        await editor().click();
        await page.keyboard.press('ControlOrMeta+End');
        await sleep(300);
    }

    const citeBtn = (needle) => refs().locator('li').filter({hasText: needle}).first().getByRole('button', {name: 'Cite'});

    async function saveDoc() {
        const n = posts.length;
        await R().getByRole('button', {name: 'Save', exact: true}).first().click();
        for (let i = 0; i < 60 && posts.length === n; i++) await sleep(250);
        await idle(page);
        await sleep(800);
        const p = posts[posts.length - 1];
        let shape = null;
        try {
            const m = /name="bodyText"\r\n\r\n([\s\S]*?)\r\n--/.exec(p.body || '');
            const j = JSON.parse(m ? m[1] : p.body);
            shape = {keys: Object.keys(j), citationStyle: j.citationStyle, docType: j.doc && j.doc.type, citationNodes: JSON.stringify(j).match(/"type":"citation"[^}]*}/g)};
        } catch (e) { shape = {error: String(e.message), raw: flat(p && p.body, 600)}; }
        return shape;
    }

    async function chooseStyle(value) {
        if (!(await styleSelect().isVisible().catch(() => false))) {
            await R().locator('details[data-sidebar-section="references"] summary').click();
            await sleep(500);
        }
        await styleSelect().selectOption(value);
        await page.waitForFunction(() => { const el = document.querySelector('#sciflow-citation-style'); return el && !el.disabled; }, null, {timeout: T}).catch(() => {});
        await sleep(1000);
    }

    // ------------------------------------------------------------------ open
    if (want('open')) {
        fact('open.structure', await structure(S.s.open));
        await open(S.s.open);
        await state('open.arrival');
        await cursorEnd();
        await state('open.afterClick');
    }

    // ------------------------------------------------------------------ cite
    // Three paragraphs; each citation is placed at the start of a paragraph (never right after a citation).
    const lineStart = async (n) => {
        await editor().click();
        await page.keyboard.press('ControlOrMeta+Home');
        for (let i = 0; i < n; i++) await page.keyboard.press('ArrowDown');
        await page.keyboard.press('Home');
        await sleep(300);
    };
    const paragraphs = async () => {
        await cursorEnd();
        await page.keyboard.type('Para one.');
        await page.keyboard.press('Enter');
        await page.keyboard.type('Para two.');
        await page.keyboard.press('Enter');
        await page.keyboard.type('Para three.');
        await sleep(300);
    };
    if (want('cite')) {
        const s = S.s.cite;
        fact('cite.structure', await structure(s));
        await open(s);
        await paragraphs();
        await lineStart(1);
        await citeBtn('Second reference title').click();
        await sleep(800);
        await state('cite.betaInPara2');
        // Keyboard: the cursor at the start of paragraph 3, then Alpha's Cite focused and Enter pressed.
        await lineStart(2);
        await citeBtn('First reference title').focus();
        await page.keyboard.press('Enter');
        await sleep(800);
        await state('cite.alphaKeyboardPara3');
        // Keyboard, the way a keyboard user gets there: Tab from the editor until Alpha's Cite has the focus.
        await lineStart(0);
        let tabs = 0;
        for (; tabs < 60; tabs++) {
            await page.keyboard.press('Tab');
            const on = await page.evaluate(() => {
                const a = document.activeElement;
                const li = a && a.closest && a.closest('li');
                return a && a.tagName === 'BUTTON' && li ? (li.innerText || '').slice(0, 60) : null;
            });
            if (on && /Third reference title/.test(on)) break;
        }
        fact('cite.tabsToThirdCite', tabs);
        await page.keyboard.press('Enter');
        await sleep(800);
        await state('cite.thirdByTabPara1');
        await lineStart(0);
        await page.keyboard.press('ControlOrMeta+z');
        await sleep(800);
        await state('cite.afterUndo');
        fact('cite.save', await saveDoc());
        await state('cite.afterSave');
        await open(s);
        await state('cite.reloaded');
    }

    // ------------------------------------------------------------------ style
    if (want('style')) {
        const s = S.s.style;
        fact('style.structure', await structure(s));
        await open(s);
        await paragraphs();
        await page.keyboard.press('Enter');
        await page.keyboard.type('Para four.');
        const order = ['Second reference title', 'First reference title', 'Third reference title', 'An unstructured reference'];
        for (let i = 0; i < order.length; i++) {
            await lineStart(i);
            await citeBtn(order[i]).click();
            await sleep(500);
        }
        await state('style.ieee');
        for (const v of ['apa', 'chicago-author-date', 'modern-language-association', 'nlm-citation-sequence', 'associacao-brasileira-de-normas-tecnicas']) {
            await chooseStyle(v);
            await state(`style.${v}`);
        }
        fact('style.save', await saveDoc());
        await open(s);
        await state('style.reloaded');
    }

    // ------------------------------------------------------------------ custom
    if (want('custom')) {
        const s = S.s.custom;
        fact('custom.structure', await structure(s));
        await open(s);
        await paragraphs();
        await lineStart(0);
        await citeBtn('Second reference title').click();
        await sleep(500);
        await lineStart(1);
        await citeBtn('First reference title').click();
        await sleep(800);
        await state('custom.two');
        // Select the first citation with a click on it.
        await editor().locator('cite').first().click();
        await sleep(800);
        await state('custom.selected');
        const field = sel().getByRole('textbox').first();
        const fieldVisible = await field.isVisible().catch(() => false);
        fact('custom.fieldVisible', fieldVisible);
        if (fieldVisible) {
            await field.fill('Beta and colleagues');
            await sel().getByRole('button', {name: 'Save', exact: true}).click();
            await sleep(800);
            await state('custom.saved');
            await chooseStyle('apa');
            await state('custom.apa');
            await editor().locator('cite').first().click();
            await sleep(800);
            await state('custom.reselected');
            const f2 = sel().getByRole('textbox').first();
            await f2.fill('');
            await sel().getByRole('button', {name: 'Save', exact: true}).click().catch(() => {});
            await sleep(800);
            await state('custom.emptied');
            // Custom again, then save the document and reload.
            await editor().locator('cite').first().click();
            await sleep(500);
            await sel().getByRole('textbox').first().fill('Beta et al., see above');
            await sel().getByRole('button', {name: 'Save', exact: true}).click().catch(() => {});
            await sleep(800);
        }
        fact('custom.save', await saveDoc());
        await open(s);
        await state('custom.reloaded');
    }

    // ------------------------------------------------------------------ typing
    if (want('typing')) {
        const s = S.s.typing;
        await open(s);
        await cursorEnd();
        await page.keyboard.type('Before ');
        await citeBtn('Second reference title').click();
        await sleep(500);
        await page.keyboard.type(' after');
        await sleep(800);
        await state('typing.after');
    }

    // ------------------------------------------------------------------ delref
    if (want('delref')) {
        const s = S.s.delref;
        fact('delref.structure', await structure(s));
        await open(s);
        await paragraphs();
        await lineStart(0);
        await citeBtn('First reference title').click();
        await sleep(500);
        await lineStart(1);
        await citeBtn('Second reference title').click();
        await sleep(800);
        fact('delref.save', await saveDoc());
        await state('delref.before');
        const first = s.citationIds[0];
        const del = await apiAs(page, 'DELETE', `submissions/${s.id}/publications/${s.pub}/citations/${first.id}`);
        fact('delref.deleted', {id: first.id, status: del.status()});
        await open(s);
        await state('delref.reopened');
        await editor().locator('cite').first().click().catch(() => {});
        await sleep(800);
        await state('delref.selected');
    }

    // ------------------------------------------------------------------ export
    if (want('export')) {
        const s = S.s.export;
        fact('export.structure', await structure(s));
        await open(s);
        await paragraphs();
        await lineStart(0);
        await citeBtn('Second reference title').click();
        await sleep(500);
        await lineStart(1);
        await citeBtn('First reference title').click();
        await sleep(500);
        await editor().locator('cite').nth(1).click();
        await sleep(500);
        const field = sel().getByRole('textbox').first();
        if (await field.isVisible().catch(() => false)) {
            await field.fill('Alpha (custom)');
            await sel().getByRole('button', {name: 'Save', exact: true}).click().catch(() => {});
            await sleep(800);
        }
        fact('export.save', await saveDoc());
        await state('export.before');
        const n = posts.length;
        await R().getByRole('button', {name: 'Export'}).first().click();
        await page.getByRole('menuitem', {name: /HTML/}).first().click();
        for (let i = 0; i < 80 && posts.length === n; i++) await sleep(250);
        await sleep(1500);
        const p = posts.slice(n);
        fact('export.requests', p.map((x) => ({url: x.url, body: flat(x.body, 2500)})));
        await state('export.after');
    }

    // ------------------------------------------------------------------ oldshape
    if (want('oldshape')) {
        const s = S.s.oldshape;
        await page.goto(ctxUrl(s));
        await idle(page);
        // The old shape: the bare document, as main's editor saved it.
        const bare = JSON.stringify({type: 'doc', content: [{type: 'paragraph', content: [{type: 'text', text: 'Saved before the PR.'}]}]});
        const csrf = await page.evaluate(() => window.pkp.currentUser.csrfToken);
        const base = await page.evaluate(() => window.pkp.context.apiBaseUrl);
        // The POST answers 415 to a probe-made multipart; OLDSHAPE_FILE=1 means the stored file was overwritten on disk instead.
        if (!process.env.OLDSHAPE_FILE) {
        const r = await page.request.fetch(`${base.replace(/\/$/, '')}/submissions/${s.id}/publications/${s.pub}/bodyText`, {
            method: 'POST', headers: {'X-Csrf-Token': csrf}, multipart: {bodyText: bare}, failOnStatusCode: false,
        });
        fact('oldshape.seed', {status: r.status(), body: flat(await r.text(), 300)});
        }
        await page.goto(ctxUrl(s));
        await idle(page);
        await editor().waitFor({state: 'visible', timeout: T}).catch(() => {});
        await sleep(2000);
        await state('oldshape.opened');
        await cursorEnd().catch(() => {});
        await page.keyboard.type('typed after ').catch(() => {});
        await sleep(500);
        await state('oldshape.typed');
        if (!process.env.OLDSHAPE_NOSAVE) fact('oldshape.save', await saveDoc().catch((e) => ({error: String(e.message)})));
        const g = await apiAs(page, 'GET', `submissions/${s.id}/publications/${s.pub}/bodyText`);
        fact('oldshape.stored', flat(await g.text(), 800));
    }


    // ------------------------------------------------------------------ sections (A17)
    if (want('sections')) {
        const s = S.s.sections;
        await open(s);
        await paragraphs();
        await lineStart(0);
        await citeBtn('Second reference title').click();
        await sleep(600);
        const openSecs = () => page.evaluate(() => [...document.querySelectorAll('details[data-sidebar-section]')].filter((d) => d.open).map((d) => d.getAttribute('data-sidebar-section')));
        fact('sections.start', await openSecs());
        await R().locator('details[data-sidebar-section="outline"] summary').click();
        await sleep(600);
        fact('sections.outlinePressedOnce', await openSecs());
        await R().locator('details[data-sidebar-section="references"] summary').click();
        await sleep(600);
        fact('sections.referencesPressedOnce', await openSecs());
        // A word selected with a double click.
        await editor().locator('p').nth(1).dblclick();
        await sleep(600);
        fact('sections.wordSelected', await openSecs());
        await editor().locator('cite').first().click();
        await sleep(600);
        fact('sections.citationClicked', await openSecs());
        await state('sections.citationClicked');
    }

    // ------------------------------------------------------------------ dropcustom
    // A reference dragged onto a custom citation: the issue says the citation turns generated again, the PR says its
    // text becomes the reference ids.
    if (want('dropcustom')) {
        const s = S.s.dropcustom;
        if (!s.citationIds) fact('dropcustom.structure', await structure(s));
        await open(s);
        await paragraphs();
        await lineStart(0);
        await citeBtn('Second reference title').click();
        await sleep(600);
        await editor().locator('cite').first().click();
        await sleep(600);
        await sel().getByRole('textbox').first().fill('Beta custom');
        await sel().getByRole('button', {name: 'Save', exact: true}).click().catch(() => {});
        await sleep(800);
        // Back to References, then drag Alpha onto the custom citation.
        await R().locator('details[data-sidebar-section="references"] summary').click();
        await sleep(600);
        await state('dropcustom.before');
        const item = refs().locator('li').filter({hasText: 'First reference title'}).first();
        const target = editor().locator('cite').first();
        await item.scrollIntoViewIfNeeded();
        const from = await item.boundingBox();
        const to = await target.boundingBox();
        await page.mouse.move(from.x + 20, from.y + from.height / 2);
        await page.mouse.down();
        await page.mouse.move(from.x + 30, from.y + from.height / 2, {steps: 3});
        await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, {steps: 15});
        await page.mouse.up();
        await sleep(1000);
        await state('dropcustom.after');
        const doc = await page.evaluate(() => JSON.stringify(document.querySelector('sciflow-editor').editorView.state.doc.toJSON()).match(/"type":"citation"[^]*?\]\}/g));
        fact('dropcustom.citationNodes', doc);
    }

    // ------------------------------------------------------------------ dragend
    // A reference dragged to just past a paragraph's last character, and to the paragraph box's right edge.
    if (want('dragend')) {
        const s = S.s.dragend;
        await open(s);
        await cursorEnd();
        await page.keyboard.type('First sentence.');
        await page.keyboard.press('Enter');
        await page.keyboard.type('Second line.');
        await sleep(400);
        const drag = async (needle, to) => {
            const item = refs().locator('li').filter({hasText: needle}).first();
            await item.scrollIntoViewIfNeeded();
            const from = await item.boundingBox();
            await page.mouse.move(from.x + 20, from.y + from.height / 2);
            await page.mouse.down();
            await page.mouse.move(from.x + 30, from.y + from.height / 2, {steps: 3});
            await page.mouse.move(to.x, to.y, {steps: 15});
            await page.mouse.up();
            await sleep(800);
        };
        const textEnd = (n) => editor().locator('p').nth(n).evaluate((p) => {
            const r = document.createRange(); r.selectNodeContents(p); const rs = r.getClientRects(); const l = rs[rs.length - 1];
            return {x: l.right + 3, y: l.top + l.height / 2};
        });
        await drag('First reference', await textEnd(0));
        await state('dragend.textEnd');
        const box = await editor().locator('p').nth(1).boundingBox();
        await drag('Second reference', {x: box.x + box.width - 10, y: box.y + box.height / 2});
        await state('dragend.boxEdge');
        const cite = await editor().locator('cite').first().boundingBox().catch(() => null);
        if (cite) { await drag('Third reference', {x: cite.x + cite.width / 2, y: cite.y + cite.height / 2}); await state('dragend.ontoCite'); }
    }

    // ------------------------------------------------------------------ dragpos / dragundo
    // dragpos: the cursor at the text's start, a reference dropped just past the second paragraph's text.
    // dragundo: S2's path: type, "Undo" on the toolbar, then a reference dropped past the first paragraph's text.
    const dragTo = async (needle, to) => {
        const item = refs().locator('li').filter({hasText: needle}).first();
        await item.scrollIntoViewIfNeeded();
        const from = await item.boundingBox();
        await page.mouse.move(from.x + 20, from.y + from.height / 2);
        await page.mouse.down();
        await page.mouse.move(from.x + 30, from.y + from.height / 2, {steps: 3});
        await page.mouse.move(to.x, to.y, {steps: 15});
        await page.mouse.up();
        await sleep(800);
    };
    const endOf = (n) => editor().locator('p').nth(n).evaluate((p) => {
        const r = document.createRange(); r.selectNodeContents(p); const rs = r.getClientRects(); const l = rs[rs.length - 1];
        return {x: l.right + 3, y: l.top + l.height / 2};
    });
    if (want('dragpos')) {
        await open(S.s.dragpos);
        await cursorEnd();
        await page.keyboard.type('First sentence.');
        await page.keyboard.press('Enter');
        await page.keyboard.type('Second line.');
        await page.keyboard.press('ControlOrMeta+Home');
        await sleep(300);
        await dragTo('First reference', await endOf(1));
        await state('dragpos.cursorAtStart');
    }
    if (want('dragundo')) {
        await open(S.s.dragundo);
        await cursorEnd();
        await page.keyboard.type('First sentence.');
        await page.keyboard.type('Z');
        await R().locator('sciflow-formatbar').getByRole('button', {name: 'Undo'}).click().catch((e) => fact('dragundo.undoErr', String(e.message).slice(0, 200)));
        await sleep(500);
        await state('dragundo.afterUndo');
        await dragTo('First reference', await endOf(0));
        await state('dragundo.dropped');
        await editor().click();
        await sleep(300);
        await dragTo('Second reference', await endOf(0));
        await state('dragundo.droppedAfterClick');
    }

    // ------------------------------------------------------------------ dragways
    // Item 5 against the tool: the same drop (just past "First sentence.", the cursor after "Second line.") made three
    // ways: page.mouse (as dragend), locator.dragTo() with a target position, and synthetic DragEvents sharing one
    // DataTransfer (dragstart on the list item, dragover and drop on the editor's element at the point).
    if (want('dragways')) {
        const s = S.s.dragways;
        const setup = async () => {
            await open(s);
            await cursorEnd();
            await page.keyboard.type('First sentence.');
            await page.keyboard.press('Enter');
            await page.keyboard.type('Second line.');
            await sleep(300);
        };
        const item = () => refs().locator('li').filter({hasText: 'First reference'}).first();
        // mouse
        await setup();
        await dragTo('First reference', await endOf(0));
        await state('dragways.mouse');
        // dragTo
        await setup();
        const pt = await endOf(0);
        const eb = await editor().boundingBox();
        await item().dragTo(editor(), {targetPosition: {x: pt.x - eb.x, y: pt.y - eb.y}}).catch((e) => fact('dragways.dragToErr', String(e.message).slice(0, 300)));
        await sleep(800);
        await state('dragways.dragTo');
        // synthetic
        await setup();
        const p2 = await endOf(0);
        const out = await item().evaluate((li, at) => {
            const dt = new DataTransfer();
            li.dispatchEvent(new DragEvent('dragstart', {bubbles: true, cancelable: true, dataTransfer: dt}));
            const host = document.querySelector('sciflow-editor');
            const root = host.shadowRoot || document;
            const target = root.elementFromPoint ? root.elementFromPoint(at.x, at.y) : document.elementFromPoint(at.x, at.y);
            const opts = {bubbles: true, cancelable: true, composed: true, clientX: at.x, clientY: at.y, dataTransfer: dt};
            target.dispatchEvent(new DragEvent('dragenter', opts));
            target.dispatchEvent(new DragEvent('dragover', opts));
            const dropped = !target.dispatchEvent(new DragEvent('drop', opts));
            li.dispatchEvent(new DragEvent('dragend', {bubbles: true, dataTransfer: dt}));
            return {types: [...dt.types], target: target.tagName + '.' + (target.className || ''), dropHandled: dropped};
        }, p2);
        fact('dragways.syntheticEvents', out);
        await sleep(800);
        await state('dragways.synthetic');
    }

    fact('consoleErrors', consoleErrors.slice(0, 40));
    await close();
});
