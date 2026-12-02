// Issue report U28 A21 (docs/issues/U28-A21-reviewer-link-from-before-upgrade-opens-login.md): a
// one-click review link a journal or press mailed while it ran 3.4 opens the Login page, with no
// message, once the install is upgraded.
//
// The steps start on a 3.4 install of PKP's default dataset (stable-3_4_0), served by the 3.4 code:
// dbarnes turns "One-click Reviewer Access" on and adds Aisla McCrae as a reviewer (OJS submission
// 12, Review; OMP submission 17, Internal Review), and the request email goes out. Then that
// install's database and files are upgraded by the target code's own `php tools/upgrade.php
// upgrade` (on the target line's dataset fleet, whose database is replaced by the 3.4 one first),
// and the email's link is opened signed out; from the page it lands on, amccrae signs in.
//
// Run (each walk resets both fleets first; a walk on `main` under the slot's shared lock):
//   PKP_E2E_LINE=stable-3_4_0 npm run fleet-prep -- --feature issues-u28r9-3_4 --dataset 8 --reset --apps ojs,omp
//   PKP_E2E_DATASET_BRANCH=stable-3_4_0 npm run fleet-prep -- --feature issues-u28r9 --dataset 8 --reset --apps ojs,omp
//   PROBE_FEATURE=issues-u28r9 PROBE_AGENT=u28r9 node bin/probe.js all \
//     shared/playwright/checks/issues/reviewer-link-from-before-upgrade-opens-login/walk.js
// 3.5: the second and third lines with PKP_E2E_LINE=stable-3_5_0, feature issues-u28r9-3_5 and
// PROBE_RUN=r35 (the 3.4 fleet is reset the same way before it).
//
// MODE=nb is the neighbour check of the fix (fix.diff): the same 3.4 request and upgrade, then the
// link opened with its key changed in one character, which must still land on the Login page. Run
// it with PROBE_RUN=nb-in (fix applied) and PROBE_RUN=nb-out (reverted); the fix's own walk is the
// default mode with PROBE_RUN=fix.
//
// Output: .reports/issues-u28r9[-3_5]/u28r9/: facts-<run>-<app>.json, upgrade-<run>-<app>.log,
// the screens <step>-<run>-<app>.json/.png. Keys are masked in every record.
const fs = require('fs');
const {forEachApp, launch, record, note, outFile} = require('../../../probe');
const {datasetFleet, dropDatabase, campaignCredentials, query} = require('../../../dataset');
const L = require('./lib');

const MODE = process.env.MODE || 'steps';
const CASES = {
    ojs: {submissionId: 12, stageId: 3, reviewer: 'amccrae', reviewerName: 'Aisla McCrae'},
    omp: {submissionId: 17, stageId: 2, reviewer: 'amccrae', reviewerName: 'Aisla McCrae'},
};

forEachApp(async (app) => {
    const c = CASES[app.name];
    if (!c) return; // OPS has no review
    if (!app.dataset) throw new Error('this walk drives a dataset fleet (see the header)');
    const fleet = datasetFleet(app.name, app.dataset);
    const from = L.fleet34(app.name);
    const facts = {app: app.name, line: app.line, mode: MODE, case: c, install34: from.baseURL, target: app.baseURL};
    const step = async (key, fn) => {
        try {
            facts[key] = await fn();
        } catch (e) {
            facts[key] = {error: L.flat(e.message, 400)};
            note(`u28r9 (${app.name}, ${MODE}): step ${key} failed: ${L.flat(e.message, 200)}`);
        }
        return facts[key];
    };
    const save = () => record('facts', facts);
    facts.version34 = L.query34(from.db, "SELECT major || '.' || minor || '.' || revision || '.' || build FROM versions WHERE current = 1 AND product_type = 'core'")[0][0];
    const to = `${c.reviewer}@mailinator.com`;
    const host34 = new URL(from.baseURL).host;

    // Steps 1-6, on the 3.4 install: dbarnes turns One-click Reviewer Access on and adds the reviewer
    const b34 = await launch({...app, baseURL: from.baseURL});
    const since = new Date();
    try {
        const page = b34.page;
        await L.signIn34(page, from.baseURL, from.contextPath, 'dbarnes');
        await step('s1-setting-34', () => L.turnOnOneClick34(page, from.baseURL, from.contextPath));
        await step('s2-add-reviewer-34', () => L.addReviewer34(page, from.baseURL, from.contextPath, c.submissionId, c.stageId, c.reviewerName, 's2-add-reviewer-34'));
    } finally {
        await b34.close();
    }
    let mail = null;
    await step('s3-request-email', async () => {
        mail = await L.waitMail(app, to, since, host34, (m) => /key=/.test(m.link || ''));
        return {...mail, link: L.masked(mail.link)};
    });
    facts.accessKeys34 = L.query34(from.db, 'SELECT access_key_id, context, user_id, assoc_id, expiry_date FROM access_keys ORDER BY access_key_id');
    if (!mail || !mail.link) {
        save();
        throw new Error('the 3.4 request email carried no one-click link: see facts');
    }
    const link34 = mail.link;
    facts.s3Mail = {subject: mail.subject, link: L.masked(link34)};

    // Step 7: the upgrade, as the team runs it
    L.takeOver(from, fleet, {dropDatabase, campaignCredentials});
    const up = L.upgrade(fleet);
    fs.writeFileSync(outFile('upgrade.log'), up.output);
    facts.upgrade = {
        exit: up.exit,
        said: L.flat((up.output.match(/^(ERROR: Upgrade failed: .*|Successfully upgraded to version .*)$/m) || [])[1] || up.output.trim().split('\n').pop(), 260),
        i9197: up.output.split('\n').filter((l) => /I9197|access ?key|Not migrated|reviewAssignmentId/i.test(l)).map((l) => L.flat(l, 300)),
    };
    const reviewerId = query(fleet, `SELECT user_id FROM users WHERE username = '${c.reviewer}'`)[0][0];
    facts.invitationsAfterUpgrade = L.invitationRows(fleet, query, reviewerId);
    facts.accessKeysTableAfter = query(fleet, "SELECT count(*) FROM information_schema.tables WHERE table_name = 'access_keys'")[0][0];
    if (up.exit !== 0) {
        save();
        throw new Error(`the upgrade failed (exit ${up.exit}): ${facts.upgrade.said}`);
    }
    // the same install, so the link's address is the upgraded server's
    const link = link34.replace(/^https?:\/\/[^/]+/, app.baseURL);

    if (MODE === 'nb') {
        // Neighbour: the link with its key changed in one character stays refused
        const wrong = link.replace(/(key=)([^&]+)/, (m, k, v) => k + (v[0] === 'a' ? 'b' : 'a') + v.slice(1));
        await step('n1-wrong-key-link', () => L.openSignedOut(app, 'n1-wrong-key-link', wrong));
        facts.invitationsAfterOpen = L.invitationRows(fleet, query, reviewerId);
        save();
        return;
    }

    // What the editor sees after the upgrade (the register entry's "Nobody is told")
    await step('s7-editor-after-upgrade', () => L.editorView(app, 's7-editor-after-upgrade', c.submissionId, c.reviewerName));
    // Steps 8-9: the request email's link, signed out; then signing in from where it lands
    await step('s8-link-signed-out', () => L.openSignedOut(app, 's8-link-signed-out', link, {signInAs: c.reviewer}));
    facts.invitationsAfterOpen = L.invitationRows(fleet, query, reviewerId);
    save();
});
