// Issue report docs/issues/U59-A12-api-journal-add-without-required-fields.md (U59 A12): a program adding a
// journal (press, server) through the REST API with a required field left out gets a server error ("Path",
// "Primary locale") or a stored journal with the field missing, instead of a refusal naming the field.
//
// On a dataset fleet freshly reset to PKP's default test dataset, as `admin`, at the site's address:
//   steps (default)
//     S1  `api_key_secret` set in the fleet's config; Profile > "API Key" > "Create API Key"; the key.
//     S2  control: POST index/api/v1/contexts with every required field (urlPath u59hk30cfull).
//     S3  control: the same with "name" {"en": ""} (u59hk30cempty).
//     S4  without urlPath.   S5 without name (u59hk30cnoname).   S6 without contactName, contactEmail
//         (u59hk30cnocontact).   S7 without primaryLocale (u59hk30cnoprimary).   S8 without supportedLocales
//         (u59hk30cnolangs).  Each: the answer, the stored row, the context count, the server log.
//     S9  screens: Administration > "Hosted Journals" (the rows).
//     S10 screens: the u59hk30cnoname row's "Settings wizard"; the same for u59hk30cnolangs, when stored.
//     S11 screens: the u59hk30cnoname row's "Remove" (the question), "OK"; the list after.
//   neighbour (runs alone; what the fix must leave alone):
//     N1  the complete add (u59hk30cnb), 200.
//     N2  an edit of that journal through its own API leaving everything out but "acronym": 200, the rest kept.
//     N3  screens: "Create Journal" with every field filled (u59hk30cwin): the save's answer, the wizard.
//     N4  screens: "Create Journal" with the title in French only: what the window refuses, and what is sent.
//   contact (runs alone, OJS): C1 the complete add (u59hk30cfull), C2 the add without contactName and
//         contactEmail (u59hk30cnocontact); C3 in each, as admin, "Make a Submission" through the wizard to
//         "Submit": the submit's answer, the submission's state, the acknowledgement to admin, the server log.
// The kit builds nothing.
//
// Reset first:  npm run fleet-prep -- --feature <feature> --dataset <n> --reset
// Run:          PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js <app|all> shared/playwright/checks/issues/api-journal-add-without-required-fields/walk.js [steps|neighbour|contact]
// Fix trial:    PROBE_RUN=fix (steps), nb-in / nb-out (neighbour), with fix.diff applied or not.
const {forEachApp, launch, signIn, record, serverLog, screen, shot, idle, sql} = require('../../../probe');
const K = require('./lib.js');

const mode = process.argv[2] || 'steps';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

forEachApp(async (app) => {
    if (!app.dataset) throw new Error('walk.js runs on a dataset fleet (fleet-prep --dataset)');
    const {HostedJournalsPage} = require('../../../pages/HostedJournalsPages.js');
    const run = process.env.PROBE_RUN ? `-${process.env.PROBE_RUN}` : '';
    const facts = {app: app.name, line: app.line || 'main', mode, run: process.env.PROBE_RUN || null};
    const fact = (k, v) => {
        facts[k] = v;
        console.log(`[fact] ${app.name} ${k}: ${K.flat(JSON.stringify(v), 1800)}`);
    };
    const part = async (key, fn) => {
        try {
            await fn();
        } catch (e) {
            fact(`${key} error`, K.flat(e.message, 500));
        }
    };
    const log = serverLog(app);
    const {page, close} = await launch(app);
    const addUrl = app.url('/index.php/index/api/v1/contexts');
    const hosted = new HostedJournalsPage(page, K.LABELS[app.name]);
    /** One add: the answer, what is stored, the count, the log. */
    const add = (key, body, path) => {
        const before = K.countContexts(app);
        const from = log.mark();
        const r = K.curl('POST', addUrl, token, body);
        const lines = log.since(from);
        let exception = null;
        if (r.status >= 500) {
            const raw = require('fs').readFileSync(log.file).subarray(from).toString('utf8');
            exception = (raw.match(/(SQLSTATE\[[^\n]{0,400}|PHP (Fatal|Warning)[^\n]{0,400}|Exception[^\n]{0,400})/) || [null])[0];
        }
        fact(key, {sent: Object.keys(body), answer: K.answer(r), stored: path ? K.stored(app, path) : null,
            contextsBefore: before, contextsAfter: K.countContexts(app), log: lines.slice(0, 6), exception});
        return r;
    };
    let token = null;
    try {
        fact('S1 api_key_secret', K.setApiKeySecret(app));
        await signIn(page, 'admin');
        await part('S1', async () => {
            token = await K.createApiKey(page, app);
            fact('S1 API key', token ? `${token.length} characters` : null);
        });
        if (!token) throw new Error('no API key');
        const full = K.fullBody;

        if (mode === 'steps') {
            add('S2 control, every field', full('u59hk30cfull'), 'u59hk30cfull');
            add('S3 control, name sent empty', {...full('u59hk30cempty'), name: {en: ''}}, 'u59hk30cempty');
            add('S4 urlPath left out', K.without(full('u59hk30cnopath'), 'urlPath'), null);
            add('S5 name left out', K.without(full('u59hk30cnoname'), 'name'), 'u59hk30cnoname');
            add('S6 contact left out', K.without(full('u59hk30cnocontact'), 'contactName', 'contactEmail'), 'u59hk30cnocontact');
            add('S7 primaryLocale left out', K.without(full('u59hk30cnoprimary'), 'primaryLocale'), 'u59hk30cnoprimary');
            add('S8 supportedLocales left out', K.without(full('u59hk30cnolangs'), 'supportedLocales'), 'u59hk30cnolangs');

            await part('S9', async () => {
                await hosted.goto();
                record(`s9-hosted${run}`, await screen(page));
                const rows = {};
                for (const p of await hosted.paths()) if (p.startsWith('u59hk30c')) rows[p] = await hosted.rowName(p);
                fact('S9 rows (path: name)', rows);
            });
            for (const p of ['u59hk30cnoname', 'u59hk30cnolangs']) {
                await part(`S10 ${p}`, async () => {
                    if (!(await hosted.row(p).count())) return fact(`S10 ${p}`, 'no row');
                    const from = log.mark();
                    const w = await hosted.openWizard(p, K.WIZARD[app.name]);
                    await idle(page);
                    const sc = await screen(page);
                    record(`s10-wizard-${p}${run}`, sc);
                    await shot(page, `s10-wizard-${p}${run}`);
                    fact(`S10 ${p} wizard`, {url: page.url(), heading: await w.heading.innerText(), tabs: await w.topTabs.allInnerTexts(), log: log.since(from).slice(0, 4)});
                    await hosted.goto();
                });
            }
            await part('S11', async () => {
                if (!(await hosted.row('u59hk30cnoname').count())) return fact('S11', 'no u59hk30cnoname row');
                const dlg = await hosted.openRemove('u59hk30cnoname');
                // The question is a paragraph on main; 3.5's window holds no paragraph role, so read the window.
                const q = (await dlg.question.count()) ? await dlg.question.innerText() : await dlg.root.innerText();
                record(`s11-remove${run}`, await screen(page));
                fact('S11 question', JSON.stringify(q));
                const res = await hosted.confirmRemove(dlg);
                fact('S11 OK', {status: res.status(), stored: K.stored(app, 'u59hk30cnoname')});
                await hosted.reload();
                fact('S11 rows after', (await hosted.paths()).filter((p) => p.startsWith('u59hk30c')));
            });
        } else if (mode === 'contact') {
            // Does a journal with no principal contact send its mail? Its submission acknowledgement is sent
            // from the principal contact. Control: the same journal added with a contact.
            add('C1 control journal, with a contact', full('u59hk30cfull'), 'u59hk30cfull');
            add('C2 journal without a contact', K.without(full('u59hk30cnocontact'), 'contactName', 'contactEmail'), 'u59hk30cnocontact');
            const submits = [];
            page.on('response', (x) => {
                if (/\/submissions\/\d+\/submit/.test(x.url())) submits.push({url: x.url().replace(/^.*index\.php/, ''), status: x.status()});
            });
            for (const ctx of ['u59hk30cfull', 'u59hk30cnocontact']) {
                await part(`C3 ${ctx}`, async () => {
                    const since = new Date();
                    const from = log.mark();
                    const n = submits.length;
                    const id = await K.beginSubmission(page, app, ctx, {title: `u59hk30c submission in ${ctx}`, section: 'Articles'});
                    const out = await K.completeSubmissionOjs(page, app, ctx);
                    await idle(page);
                    record(`c3-after-submit-${ctx}${run}`, await screen(page));
                    await shot(page, `c3-after-submit-${ctx}${run}`);
                    let mail = null;
                    try {
                        const m = await app.mail.find({to: 'pkpadmin@mailinator.com', since, timeoutMs: 15_000});
                        mail = {subject: m.Subject, from: m.From, to: (m.To || []).map((t) => t.Address)};
                    } catch (e) {
                        mail = `none: ${K.flat(e.message, 200)}`;
                    }
                    fact(`C3 ${ctx}`, {id, out, submitRequests: submits.slice(n), stored: sql(app, `select status || ' ' || coalesce(to_char(date_submitted, 'YYYY-MM-DD'), 'not submitted') || ' progress=' || submission_progress from submissions where submission_id = ${id}`),
                        mailToSubmitter: mail, emailLog: sql(app, `select count(*) from email_log where assoc_id = ${id} and assoc_type = 1048585`), log: log.since(from).filter((l) => !/pkp\.sfu\.ca|eidos/.test(l)).slice(0, 8)});
                });
            }
        } else {
            const r = add('N1 complete add', full('u59hk30cnb', 'u59hk30c Neighbour'), 'u59hk30cnb');
            await part('N2', async () => {
                const id = r.json && r.json.id;
                if (!id) return fact('N2', 'no N1 journal');
                const e = K.curl('PUT', app.url(`/index.php/u59hk30cnb/api/v1/contexts/${id}`), token, {acronym: {en: 'NB'}});
                fact('N2 edit, acronym only', {answer: K.answer(e), acronym: e.json && e.json.acronym, stored: K.stored(app, 'u59hk30cnb')});
            });
            await part('N3', async () => {
                await hosted.goto();
                const win = await hosted.openCreate();
                await win.type(win.title('en'), 'u59hk30c Window');
                await win.type(win.initials('en'), 'WI');
                await win.type(win.contactName, 'Daniel Barnes');
                await win.type(win.contactEmail, 'dbarnes@mailinator.com');
                await win.country.selectOption('CA');
                await win.type(win.path, 'u59hk30cwin');
                await win.setBox(win.languageBox('en'), true);
                await win.primaryChoice('en').check();
                const res = await win.pressSave();
                await page.waitForURL(/\/admin\/wizard\/\d+/, {timeout: 30_000}).catch(() => {});
                await idle(page);
                record(`n3-after-save${run}`, await screen(page));
                fact('N3 window save', {status: res.status(), url: page.url(), stored: K.stored(app, 'u59hk30cwin')});
            });
            await part('N4', async () => {
                await hosted.goto();
                const win = await hosted.openCreate();
                await win.showLanguage('French', 'fr_CA');
                await win.type(win.title('fr_CA'), 'u59hk30c Fenetre');
                await win.type(win.initials('en'), 'FE');
                await win.type(win.contactName, 'Daniel Barnes');
                await win.type(win.contactEmail, 'dbarnes@mailinator.com');
                await win.country.selectOption('CA');
                await win.type(win.path, 'u59hk30cfr');
                await win.setBox(win.languageBox('en'), true);
                await win.setBox(win.languageBox('fr_CA'), true);
                await win.primaryChoice('fr_CA').check();
                const sent = [];
                page.on('response', (x) => {
                    if (x.request().method() === 'POST' && /\/api\/v1\/contexts/.test(x.url())) sent.push(x.status());
                });
                await win.saveButton.click();
                await sleep(3000);
                await idle(page);
                record(`n4-refused${run}`, await screen(page));
                fact('N4 French title only', {sent, errors: await win.errorMap(), url: page.url(), stored: K.stored(app, 'u59hk30cfr')});
            });
        }
    } finally {
        record(`facts-${mode}${run}`, facts);
        await close();
    }
});
