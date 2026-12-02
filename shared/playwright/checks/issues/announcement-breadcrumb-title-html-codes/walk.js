// Issue report docs/issues/U12-A24-announcement-breadcrumb-title-html-codes.md (U12 A24): on an
// announcement's page the breadcrumb's last item shows the title's "&", "<", ">" and quotes as
// their HTML codes ("Call for papers &amp; reviewers"), while the heading reads the title as typed.
// Takes the report's Steps on PKP's default test dataset, OJS, OMP and OPS:
//   1. rvaca signs in
//   2. Settings › Website › Setup › "Announcements": tick "Enable announcements", "Save"
//   3. side menu "Announcements", "Add Announcement": "Call for papers & reviewers", "Save"
//   4. "Add Announcement": `Deadline <June> "final" & 'firm'`, "Save"
//   5. signed out, the home page, the header's "Announcements"
//   6. the title "Call for papers & reviewers": the breadcrumb and the heading
//   7. back, the title `Deadline <June> "final" & 'firm'`: the same
// WALK=neighbour runs the fix trial's neighbour check alone: steps 1–3 with the title
// `<i>u12r9 markup</i> & co`, then signed out its page (the breadcrumb must hold no <i> element,
// the source escaped once with the fix in) and the Announcements page's own breadcrumb.
// Reset first: npm run fleet-prep -- --feature <feature> --dataset <n> --reset
// Run: PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/announcement-breadcrumb-title-html-codes/walk.js
//      (PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 in front for 3.5; PROBE_RUN=fix|nb-in|nb-out for the fix trial)
const {forEachApp, launch, signIn, signOut, screen, shot, record} = require('../../../probe');
const L = require('./lib');

const AMP = 'Call for papers & reviewers';
const MIXED = `Deadline <June> "final" & 'firm'`;
const MARKUP = '<i>u12r9 markup</i> & co';

forEachApp(async (app) => {
    if (!app.dataset) throw new Error('walk.js runs on a dataset fleet (fleet-prep --dataset n --reset)');
    const nb = process.env.WALK === 'neighbour';
    const facts = {app: app.name, line: app.line || 'main', mode: nb ? 'neighbour' : 'steps'};
    const fact = (k, v) => {
        facts[k] = v;
        console.log(`[fact] ${app.name} ${k}: ${JSON.stringify(v).slice(0, 1500)}`);
        return v;
    };
    const step = async (k, fn) => { try { return fact(k, await fn()); } catch (e) { return fact(k, {error: L.flat(e.message, 400)}); } };
    const snap = async (page, name) => { record(`a24-${nb ? 'nb' : 's'}-${name}`, await screen(page)); await shot(page, `a24-${nb ? 'nb' : 's'}-${name}`).catch(() => {}); };
    const {page, close} = await launch(app);
    const errs = [];
    page.on('pageerror', (e) => errs.push(L.flat(e.message, 200)));
    const fails = [];
    page.on('response', (r) => { if (r.status() >= 500) fails.push(`${r.status()} ${L.rel(r.url())}`); });
    try {
        await signIn(page, 'rvaca', {contextPath: app.contextPath});                         // 1
        await step('2 enable announcements', () => L.enableAnnouncements(app, page));         // 2
        await step('3 open Announcements', () => L.openAnnouncementsFromMenu(app, page));     // 3
        const titles = nb ? [MARKUP] : [AMP, MIXED];
        for (const [i, title] of titles.map((t, j) => [3 + j, t])) {                          // 3, 4
            await step(`${i} add ${JSON.stringify(title)}`, () => L.addAnnouncement(page, {title}));
        }
        await snap(page, '4-manager-list');
        await signOut(page);
        const list = await step('5 public Announcements page', () => L.openPublicAnnouncements(app, page)); // 5
        await snap(page, '5-announcements');
        for (const [i, title] of titles.map((t, j) => [6 + j, t])) {                          // 6, 7
            await step(`${i} view ${JSON.stringify(title)}`, async () => {
                if (i > 6) await L.openPublicAnnouncements(app, page);
                await L.pressTitle(page, title);
                await snap(page, `${i}-view`);
                return L.readView(page);
            });
        }
        if (nb) fact('nb list breadcrumb', list && list.breadcrumb);
        fact('errors', {script: errs, server: fails});
    } finally {
        record(`a24-${nb ? 'nb' : 'steps'}-facts`, facts);
        await close();
    }
});
