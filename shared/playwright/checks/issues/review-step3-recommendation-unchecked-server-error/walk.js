// U28 A19 / OMP5 issue walk: a reviewer's step 3 sends a "Recommendation" value its list never
// offers (a journal) or a recommendation at all (a press), put into the page from the browser
// console; "Submit Review" and "Save for Later" fail on the server with nothing on screen, and on a
// press the failed submit leaves the review half submitted. Issue report:
// docs/issues/U28-A19-OMP5-review-recommendation-not-offered-server-error.md. On PKP's default
// test dataset (a dataset fleet, harness.md "Dataset fleets"), journal or press `publicknowledge`.
// The kit builds nothing. A preprint server has no review: not walked. Helpers: ./lib.js.
//
// MODE=walk (default), as `jjanssen`:
//   OJS submission 12: 1 open the review; 2 accept, continue to step 3; 3 type a text; 4 add "abc"
//     to the list and choose it; 5 "Submit Review", "OK"; 6 reload, add 99999, "Save for Later",
//     reload; 7 (control) add 99999, "Submit Review", "OK".
//   OMP submission 17: 1-3 as above; 4 add a field `reviewerRecommendationId` = 99999; 5 "Save for
//     Later"; 6 reload, add it again, "Submit Review", "OK", reload, read "4. Completion", the
//     editor `dbarnes` reads the reviewer's row; 7 back on step 3, a plain "Submit Review", "OK".
// MODE=nb, the neighbour alone (with a fix in and out), as `phudson` on the same submission, every
//   step recorded, none throwing: OJS "Revisions Required" chosen and "Save for Later" (kept after a
//   reload), then "Accept Submission" and "Submit Review" (submitted with it); OMP a text, "Save for
//   Later", then "Submit Review" (submitted).
// MODE=abc, a press only, as `phudson`: steps 1-3, "abc" at "Save for Later", and after a reload
//   at "Submit Review", "OK"; a reload.
// MODE=unknown, for a journal on 3.5 (where step 5's "abc" submits the review), as `phudson`: steps
//   1-3, then 99999 at "Save for Later", and after a reload at "Submit Review", "OK"; a reload, the
//   "4. Completion" tab, and the editor `dbarnes` reads Paul Hudson's row.
//
// Reset first:  npm run fleet-prep -- --feature <feature> --dataset <n> --reset
// Run (main):   PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js ojs,omp shared/playwright/checks/issues/review-step3-recommendation-unchecked-server-error/walk.js
// Run (3.5):    PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 in front, with the 3.5 fleet's feature.
// Facts: .reports/<feature>/<id>/a19-facts-<mode>[-<run>]-<app>.json
const {forEachApp, launch, signIn, screen, shot, record, idle, serverLog} = require('../../../probe');
const L = require('./lib.js');

const MODE = process.env.MODE || 'walk';
const CASES = {
    ojs: {id: 12, reviewer: 'jjanssen', name: 'Julie Janssen', nb: 'phudson'},
    omp: {id: 17, reviewer: 'jjanssen', name: 'Julie Janssen', nb: 'phudson'},
};
const TEXT = 'u28hk30d review text';

forEachApp(async (app) => {
    const c = CASES[app.name];
    if (!c) { console.log(`[a19 ${app.name}] no review: not walked`); return; }
    const ojs = app.name === 'ojs';
    const o = {app: app.name, line: app.line || 'main', mode: MODE, submission: c.id, field: L.field(app)};
    const {page, close} = await launch(app);
    const pageErrors = [];
    page.on('pageerror', (e) => pageErrors.push(L.flat(e.message, 300)));
    page.on('console', (m) => { if (m.type() === 'error') pageErrors.push(`console: ${L.flat(m.text(), 300)}`); });
    const log = serverLog(app);
    const who = MODE === 'walk' ? c.reviewer : c.nb;
    const step = async (key, fn) => {
        const from = log.mark();
        try { o[key] = await fn(); } catch (e) {
            o[key] = {threw: L.flat(e.message, 400)};
            record(`a19-${MODE}-${key}-threw`, await screen(page).catch(() => ({url: page.url()})));
            await shot(page, `a19-${MODE}-${key}-threw`).catch(() => {});
        }
        if (o[key] && typeof o[key] === 'object') {
            o[key].serverLog = log.since(from).map((l) => L.flat(l, 400)).slice(0, 8);
            o[key].pageErrors = pageErrors.splice(0);
        }
        console.log(`[a19 ${app.name} ${MODE}] ${key}`, JSON.stringify(o[key]).slice(0, 2500));
        return o[key];
    };
    const snap = async (label) => { record(label, await screen(page)); await shot(page, label).catch(() => {}); };
    try {
        await step('open', async () => { await signIn(page, who); return L.openStep3(page, app, c.id, {accept: true}); }); // 1, 2
        if (MODE === 'nb') {
            if (ojs) {
                await step('saveValid', async () => {
                    await L.choose(page, app, 'Revisions Required');
                    return {...(await L.saveForLater(page, app)), stored: L.stored(app, c.id, who)};
                });
                await step('reloaded', async () => L.openStep3(page, app, c.id));
                await step('submitValid', async () => {
                    await L.typeAuthor(page, app, TEXT);
                    await L.choose(page, app, 'Accept Submission');
                    const s = await L.submitReview(page, app);
                    await snap('a19-nb-submitted');
                    return {...s, stored: L.stored(app, c.id, who)};
                });
            } else {
                await step('savePlain', async () => {
                    await L.typeAuthor(page, app, TEXT);
                    return {...(await L.saveForLater(page, app)), stored: L.stored(app, c.id, who)};
                });
                await step('submitPlain', async () => {
                    const s = await L.submitReview(page, app);
                    await snap('a19-nb-submitted');
                    return {...s, stored: L.stored(app, c.id, who)};
                });
            }
        } else if (MODE === 'abc' && !ojs) {
            // a press, a value that is not a number: "abc" at "Save for Later", then at "Submit Review", "OK"
            await step('typed', async () => { await L.typeAuthor(page, app, TEXT); return {}; });
            await step('saveAbc', async () => {
                const put = await L.putValue(page, app, 'abc');
                const s = await L.saveForLater(page, app);
                await snap('a19-a-save-abc');
                return {put, ...s, stored: L.stored(app, c.id, who)};
            });
            await step('submitAbc', async () => {
                const reopened = await L.openStep3(page, app, c.id);
                const put = await L.putValue(page, app, 'abc');
                const s = await L.submitReview(page, app);
                await snap('a19-a-submit-abc');
                return {reopened, put, ...s, stored: L.stored(app, c.id, who)};
            });
            await step('reloadedAfterSubmit', async () => {
                const r = await L.openStep3(page, app, c.id);
                return {openedOn: r.openedOn, tabs: r.tabs, stored: L.stored(app, c.id, who)};
            });
        } else if (MODE === 'unknown') {
            // a journal on 3.5, where step 5's "abc" submits the review: the 99999 steps (6, 7) on their own
            await step('typed', async () => { await L.typeAuthor(page, app, TEXT); return {list: await L.listState(page, app)}; });
            await step('saveUnknown', async () => {
                const put = await L.putValue(page, app, '99999');
                const s = await L.saveForLater(page, app);
                await snap('a19-u-save-99999');
                return {put, ...s, stored: L.stored(app, c.id, who)};
            });
            await step('submitUnknown', async () => {
                const reopened = await L.openStep3(page, app, c.id);
                const put = await L.putValue(page, app, '99999');
                const s = await L.submitReview(page, app);
                await snap('a19-u-submit-99999');
                return {reopened, put, ...s, stored: L.stored(app, c.id, who)};
            });
            await step('reloadedAfterSubmit', async () => {
                const r = await L.openStep3(page, app, c.id);
                const enabled4 = (r.tabs.find((t) => /^4\./.test(t.name)) || {}).disabled === false;
                r.completionTab = enabled4 ? await L.readTab(page, app, 4) : null;
                await snap('a19-u-reloaded-completion');
                return {...r, stored: L.stored(app, c.id, who)};
            });
            await step('editorRow', async () => {
                await signIn(page, 'dbarnes');
                return {row: await L.editorRow(page, app, c.id, 'Paul Hudson')};
            });
        } else if (ojs) {
            await step('typed', async () => { await L.typeAuthor(page, app, TEXT); return {list: await L.listState(page, app)}; }); // 3
            await step('submitAbc', async () => {                                                                                   // 4, 5
                const put = await L.putValue(page, app, 'abc');
                const s = await L.submitReview(page, app);
                await snap('a19-5-submit-abc');
                return {put, ...s, stored: L.stored(app, c.id, who)};
            });
            await step('saveUnknown', async () => {                                                                                 // 6
                const reopened = await L.openStep3(page, app, c.id);
                await L.typeAuthor(page, app, TEXT);
                const put = await L.putValue(page, app, '99999');
                const s = await L.saveForLater(page, app);
                await snap('a19-6-save-99999');
                return {reopened, put, ...s, stored: L.stored(app, c.id, who)};
            });
            await step('reloadedAfterSave', async () => { const r = await L.openStep3(page, app, c.id); await snap('a19-6-reloaded'); return r; });
            await step('submitUnknown', async () => {                                                                               // 7, control
                const put = await L.putValue(page, app, '99999');
                const s = await L.submitReview(page, app);
                await snap('a19-7-submit-99999');
                return {put, ...s, stored: L.stored(app, c.id, who)};
            });
        } else {
            await step('typed', async () => { await L.typeAuthor(page, app, TEXT); return {list: await L.listState(page, app)}; }); // 3
            await step('saveUnknown', async () => {                                                                                 // 4, 5
                const put = await L.putValue(page, app, '99999');
                const s = await L.saveForLater(page, app);
                await snap('a19-5-save-99999');
                return {put, ...s, stored: L.stored(app, c.id, who)};
            });
            await step('submitUnknown', async () => {                                                                               // 6
                const reopened = await L.openStep3(page, app, c.id);
                const put = await L.putValue(page, app, '99999');
                const s = await L.submitReview(page, app);
                await snap('a19-6-submit-99999');
                return {reopened, put, ...s, stored: L.stored(app, c.id, who)};
            });
            await step('reloadedAfterSubmit', async () => {
                const r = await L.openStep3(page, app, c.id);
                const enabled4 = (r.tabs.find((t) => /^4\./.test(t.name)) || {}).disabled === false;
                r.completionTab = enabled4 ? await L.readTab(page, app, 4) : null;
                await snap('a19-6-reloaded-completion');
                return {...r, stored: L.stored(app, c.id, who)};
            });
            await step('editorRow', async () => {
                await signIn(page, 'dbarnes');
                const row = await L.editorRow(page, app, c.id, c.name);
                await snap('a19-6-editor-row');
                return {row};
            });
            await step('recovery', async () => {                                                                                    // 7
                await signIn(page, who);
                if (L.stored(app, c.id, who).completed) return {skipped: 'the review is already completed'};
                await L.openStep3(page, app, c.id);
                const s = await L.submitReview(page, app);
                await snap('a19-7-plain-submit');
                return {...s, stored: L.stored(app, c.id, who)};
            });
        }
    } finally {
        record(`a19-facts-${MODE}`, o);
        await idle(page).catch(() => {});
        await close();
    }
});
