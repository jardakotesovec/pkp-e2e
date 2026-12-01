// Issue report docs/issues/U41-A31-api-contributor-edit-without-type-empties-contributor.md (U41 A31): on `main`,
// a program that edits a contributor through the REST API without naming "contributorType": an organization is
// emptied and the edit answers 500, after which the submission's workflow does not open; an anonymous contributor
// is emptied with 200; a person's edit is refused with 400 on the email (pkp-lib#11972's check reads the stored
// type while the request's email has already been nulled). Rewritten 2026-12-01 for that change (the person part
// was the whole walk before).
//
// On a dataset fleet freshly reset to PKP's default test dataset, as `dbarnes` on `publicknowledge`:
//   steps (default)
//     S0  `api_key_secret` set in the fleet's config; Profile > "API Key" > "Create API Key"; the key.
//     O1  submission A (lib.js CASES: OJS 7, OMP 1, OPS 1), "Contributors", "Add Contributor": "Organization or
//         group" "ir1201c Research Group", email, "Canada", homepage URL, "Bio Statement", institution
//         "ir1201c Institute", role "Author", "Save".
//     O2  GET of the list, the organization's id; GET of it.
//     O3  PUT {email: new, affiliations as read} (no contributorType); stored row; GET again.
//     O4  the workflow reloaded, "Contributors".
//     OC  control (recovery): PUT {contributorType: ORGANIZATION, organizationName}; the workflow again.
//     A5  submission B (lib.js CONTROLS: OJS 6, OMP 2, OPS 4): "Add Contributor": "Anonymous", email, "Canada",
//         role "Author", "Save".
//     A6  PUT {country: "DE"} (no contributorType); stored row.
//     A7  reload, "Contributors", "Edit" on the Anonymous row.
//     AC  control: a second Anonymous added the same way, PUT {contributorType: ANONYMOUS, country: "DE"}.
//     P8  B's person (Dana Phillips, Alvin Finkel, Diaga Diouf): GET, PUT {givenName "<given> Test", affiliations
//         as read} (no contributorType); stored row.
//     P9  reload, "Contributors", "Edit" on the person.
//     PC  control: the same PUT with contributorType as read.
//     (3.5 has no contributor types: O and A are skipped at "Add Contributor"; P8 is the same request.)
//   neighbour (runs alone; what the fix must leave alone):
//     N1  on CASES: screens: "Edit", given name changed, "Save" (the form's own edit); reload, "Edit".
//     N2  on CONTROLS: PUT {contributorType: "ORGANIZATION", organizationName} (a type change must still clear
//         the person's names), then GET.
//     N3  on CASES (main only): PUT {contributorType: null, email} (a type sent empty must stay refused with 400
//         and change nothing; the fix fills in only a type left out), then the stored rows.
//   published (runs alone): lib.js PUBLISHED (OJS 17, OMP 5, OPS 2): the public page (U1); a program adds an
//         organization to the published version (POST with its type, name, email, country and the Author role,
//         U2); the public page (U3); PUT {email} without the type (U4); the public page (U5).
// Each outcome is read in the answer, in the stored rows and on the screens.
//
// Reset first:  npm run fleet-prep -- --feature <feature> --dataset <n> --reset
// Run:          PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js <app|all> shared/playwright/checks/issues/api-contributor-edit-without-type-empties-contributor/walk.js [steps|neighbour|published]
// Fix trial:    PROBE_RUN=fix (steps), nb-in / nb-out (neighbour), with fix.diff applied or not.
const {forEachApp, launch, signIn, record, serverLog, screen, shot} = require('../../../probe');
const K = require('./lib.js');

const mode = process.argv[2] || 'steps';
/** What step 1 types into the form. */
const FILL = {preferredPublicName: 'h29e Public Name', url: 'https://example.org/h29e', biography: 'h29e biography'};

forEachApp(async (app) => {
    if (!app.dataset) throw new Error('walk.js runs on a dataset fleet (fleet-prep --dataset)');
    const {WorkflowPage} = require('../../../pages/WorkflowPage.js');
    const run = process.env.PROBE_RUN ? `-${process.env.PROBE_RUN}` : '';
    const facts = {app: app.name, line: app.line || 'main', mode, run: process.env.PROBE_RUN || null};
    const fact = (k, v) => {
        facts[k] = v;
        console.log(`[fact] ${app.name} ${k}: ${K.flat(JSON.stringify(v), 1800)}`);
    };
    const log = serverLog(app);
    const from = log.mark();
    const {page, close} = await launch(app);
    const part = async (key, fn) => {
        try {
            await fn();
        } catch (e) {
            fact(`${key} error`, K.flat(e.message, 500));
        }
    };
    const wf = new WorkflowPage(page, app.contextPath, {labels: {publicationGroup: app.name === 'ops' ? 'Preprint' : 'Publication'}});
    // the published mode drives lib.js PUBLISHED alone, so it runs after a steps walk on the same reset too
    const c = mode === 'published' ? null : K.resolve(app);
    const y = mode === 'published' ? null : K.resolve(app, true);
    if (c) {
        fact('contributors', {case: c, control: y});
        fact('stored at start', {case: K.stored(app, c.id), control: K.stored(app, y.id)});
    }
    try {
        fact('S0 api_key_secret', K.setApiKeySecret(app));
        await signIn(page, 'dbarnes');
        let token = null;
        await part('S0', async () => {
            token = await K.createApiKey(page, app);
            fact('S0 API key', token ? `${token.length} characters` : null);
        });
        if (!token) return;

        if (mode === 'steps') {
            const ORG = {type: 'Organization or group', organizationName: 'ir1201c Research Group', email: 'ir1201c-org@example.org', country: 'Canada', url: 'https://example.org/ir1201c', biography: 'ir1201c biography', institution: 'ir1201c Institute'};
            // An organization, on submission A
            const subA = c.sub;
            const pubA = K.latestPub(app, subA);
            let orgId = null;
            await part('O1', async () => {
                await K.openContributors(wf, page, subA);
                const r = await K.addOnScreen(page, ORG);
                fact('O1 Save', r);
                if (r.skipped) return;
                fact('O1 rows', await K.listRows(page));
            });
            await part('O2', async () => {
                const list = K.curl('GET', K.contribUrl(app, subA, pubA), token);
                const items = (list.json && (list.json.items || list.json)) || [];
                const o = Array.isArray(items) ? items.find((x) => x.email === ORG.email) : null;
                orgId = o ? o.id : K.idByEmail(app, pubA, ORG.email);
                if (!orgId) return fact('O2', 'no organization (skipped at O1)');
                const g = K.curl('GET', K.contribUrl(app, subA, pubA, orgId), token);
                fact('O2 GET', {status: g.status, id: orgId, contributorType: g.json && g.json.contributorType, organizationName: g.json && g.json.organizationName, email: g.json && g.json.email, affiliations: g.json && g.json.affiliations});
                fact('O2 stored', K.storedAny(app, orgId));
                const body = {email: 'ir1201c-new@example.org', affiliations: g.json.affiliations};
                fact('O3 body', body);
                const r = K.curl('PUT', K.contribUrl(app, subA, pubA, orgId), token, body);
                fact('O3 PUT', {status: r.status, body: r.status >= 300 ? r.json || r.text : {email: r.json.email, organizationName: r.json.organizationName, country: r.json.country, url: r.json.url, affiliations: (r.json.affiliations || []).map((a) => a.name)}});
                fact('O3 stored', K.storedAny(app, orgId));
                const g2 = K.curl('GET', K.contribUrl(app, subA, pubA, orgId), token);
                fact('O3 GET after', {status: g2.status, body: g2.status >= 300 ? g2.json || g2.text : '(the record)'});
            });
            if (orgId) {
                await part('O4', async () => fact('O4 workflow', await K.openWorkflow(page, wf, subA, 'a31-O4-workflow', run)));
                await part('OC', async () => {
                    const r = K.curl('PUT', K.contribUrl(app, subA, pubA, orgId), token, {contributorType: 'ORGANIZATION', organizationName: {en: ORG.organizationName}});
                    fact('OC PUT', {status: r.status, body: r.status >= 300 ? r.json || r.text : '(the record)'});
                    fact('OC workflow', await K.openWorkflow(page, wf, subA, 'a31-OC-workflow', run));
                });
            }
            // An anonymous contributor, on submission B
            const subB = y.sub;
            const pubB = K.latestPub(app, subB);
            const anon = async (key, email, body) => {
                await K.openContributors(wf, page, subB);
                const r = await K.addOnScreen(page, {type: 'Anonymous', email, country: 'Canada'});
                fact(`${key} Save`, r);
                if (r.skipped) return null;
                const id = K.idByEmail(app, pubB, email);
                fact(`${key} stored before`, K.storedAny(app, id));
                fact(`${key} body`, body);
                const p = K.curl('PUT', K.contribUrl(app, subB, pubB, id), token, body);
                fact(`${key} PUT`, {status: p.status, body: p.status >= 300 ? p.json || p.text : {email: p.json.email, country: p.json.country, contributorType: p.json.contributorType}});
                fact(`${key} stored`, K.storedAny(app, id));
                return id;
            };
            let anonId = null;
            await part('A5', async () => {
                anonId = await anon('A6', 'ir1201c-anon@example.org', {country: 'DE'});
            });
            if (anonId) {
                await part('A7', async () => {
                    await page.reload().catch(() => {});
                    await K.openContributors(wf, page, subB);
                    fact('A7 rows', await K.listRows(page));
                    record(`a31-A7-list${run}`, await screen(page));
                    fact('A7 edit', await K.readRow(page, 'Anonymous'));
                });
                await part('AC', async () => {
                    await page.reload().catch(() => {});
                    await anon('AC', 'ir1201c-anon2@example.org', {contributorType: 'ANONYMOUS', country: 'DE'});
                });
            }
            // A person, on submission B
            await part('P8', async () => {
                const g = K.curl('GET', y.url, token);
                const typed = !!(g.json && 'contributorType' in g.json);
                fact('P8 GET', {status: g.status, contributorType: g.json && g.json.contributorType, givenName: g.json && g.json.givenName, email: g.json && g.json.email, affiliations: g.json && g.json.affiliations});
                fact('P8 stored before', K.stored(app, y.id));
                const body = {givenName: {...g.json.givenName, en: `${y.given} Test`}, affiliations: g.json.affiliations};
                fact('P8 body', body);
                fact('P8 PUT', K.answer(K.curl('PUT', y.url, token, body)));
                fact('P8 stored', K.stored(app, y.id));
                await part('P9', async () => fact('P9 form', await K.readForm(page, wf, y, 'a31-P9', run)));
                if (typed) {
                    await part('PC', async () => {
                        const b2 = {contributorType: g.json.contributorType, givenName: {...g.json.givenName, en: `${y.given} Typed`}, affiliations: g.json.affiliations};
                        fact('PC body', b2);
                        fact('PC PUT', K.answer(K.curl('PUT', y.url, token, b2)));
                        fact('PC stored', K.stored(app, y.id));
                    });
                }
            });
        } else if (mode === 'neighbour') {
            await part('N1', async () => {
                await page.reload();
                await K.openContributors(wf, page, c.sub);
                const dlg = await K.openEdit(page, wf, c);
                await dlg.locator('input[name="givenName-en"]').fill(`${c.given} h29e form`);
                fact('N1 Save', await K.pressSave(page, dlg));
                fact('N1 stored', K.stored(app, c.id));
                fact('N1 form', await K.readForm(page, wf, c, 'a31-N1', run));
            });
            await part('N2', async () => {
                const body = {contributorType: 'ORGANIZATION', organizationName: {en: 'h29e Research Group'}};
                fact('N2 body', body);
                fact('N2 PUT', K.answer(K.curl('PUT', y.url, token, body)));
                const gy = K.curl('GET', y.url, token);
                fact('N2 GET', {status: gy.status, contributorType: gy.json && gy.json.contributorType, organizationName: gy.json && gy.json.organizationName, givenName: gy.json && gy.json.givenName, familyName: gy.json && gy.json.familyName});
                fact('N2 stored', K.stored(app, y.id));
            });
            await part('N3', async () => {
                const before = K.stored(app, c.id);
                if (before.type === '(no column)') return fact('N3', 'skipped: no contributor types on this line');
                const body = {contributorType: null, email: 'h29e-null@example.org'};
                fact('N3 body', body);
                fact('N3 PUT', K.answer(K.curl('PUT', c.url, token, body)));
                const after = K.stored(app, c.id);
                fact('N3 stored', after);
                fact('N3 unchanged', JSON.stringify(before) === JSON.stringify(after));
            });
        } else if (mode === 'published') {
            // A program adds an organization to a published version, then edits it without the type; the
            // item's public page before and after.
            const pc = K.resolve(app, 'published');
            fact('U0 published item', {sub: pc.sub, pub: pc.pub, page: pc.page});
            const pubUrl = app.url(`/index.php/${app.contextPath}/${pc.page}`);
            const NAME = 'ir1201c Published Group';
            const readPage = async (key) => {
                const resp = await page.goto(pubUrl).catch((e) => ({status: () => `error ${K.flat(e.message)}`}));
                await page.waitForLoadState('domcontentloaded').catch(() => {});
                const text = await page.locator('body').innerText().catch(() => '');
                record(`a31-${key}-page${run}`, await screen(page));
                await shot(page, `a31-${key}-page${run}`);
                return {url: pubUrl, status: resp && resp.status(), title: await page.title(), org: text.includes(NAME), family: text.includes(pc.family), start: K.flat(text, 300)};
            };
            await part('U1', async () => fact('U1 public page', await readPage('U1')));
            let id = null;
            await part('U2', async () => {
                const g = K.curl('GET', pc.url, token);
                const roles = ((g.json && g.json.contributorRoles) || []).map((r) => r.id);
                const body = {contributorType: 'ORGANIZATION', organizationName: {en: NAME}, email: 'ir1201c-pub@example.org', country: 'CA', contributorRoles: roles};
                fact('U2 body', body);
                const r = K.curl('POST', K.contribUrl(app, pc.sub, pc.pub), token, body);
                id = r.json && r.json.id;
                fact('U2 POST', {status: r.status, id, body: r.status >= 300 ? r.json || r.text : '(the record)'});
            });
            if (id) {
                await part('U3', async () => fact('U3 public page', await readPage('U3')));
                await part('U4', async () => {
                    const r = K.curl('PUT', K.contribUrl(app, pc.sub, pc.pub, id), token, {email: 'ir1201c-pub-new@example.org'});
                    fact('U4 PUT', {status: r.status, body: r.status >= 300 ? r.json || r.text : '(the record)'});
                    fact('U4 stored', K.storedAny(app, id));
                });
                await part('U5', async () => fact('U5 public page', await readPage('U5')));
            }
        }
    } finally {
        fact('server log', log.since(from).slice(-12).map((l) => K.flat(l, 300)));
        record(`a31-${mode}-facts${run}`, facts);
        await close();
    }
});
