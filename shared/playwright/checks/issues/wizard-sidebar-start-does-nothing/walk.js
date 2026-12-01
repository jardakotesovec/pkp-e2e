// Issue walk for docs/issues/U21-A29-wizard-sidebar-start-does-nothing.md (spec U21, A29).
// On PKP's default test dataset, an author (`ccorino`; OMP `aclark`) presses the side menu's
// "Start A New Submission", begins a submission, and on the open wizard presses "Start A New
// Submission" again; then, as a control, opens My Submissions and presses it there. Each step
// records what the screen shows and never throws on the state the fix brings.
//   MODE=walk (default): the Steps.
//   MODE=nb: the neighbour, alone: `dbarnes` on the dashboard presses another dashboard view in the
//            side menu (switched in place, no reload), then opens "Make a Submission" and presses
//            "Start A New Submission" on the start form itself (stays, no reload). Neither may change
//            with the fix.
//   PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/wizard-sidebar-start-does-nothing/walk.js
//   (on an install freshly loaded from the default dataset; PROBE_RUN=fix|nb-in|nb-out for a trial.)
const {forEachApp, launch, signIn, signOut, screen, shot, record, idle} = require('../../../probe');
const S = require('./lib.js');

const MODE = process.env.MODE || 'walk';
const TITLE = 'ir1201p sidebar';

async function snap(page, name, facts) {
    let s;
    try { s = await screen(page); } catch (e) { s = {url: page.url(), error: String(e.message).slice(0, 300)}; }
    if (facts) s.facts = facts;
    record(name, s);
    await shot(page, name).catch(() => {});
}

async function step(facts, name, fn) {
    try { facts[name] = await fn(); } catch (e) { facts[name] = {error: String(e.stack || e).split('\n').slice(0, 4).join(' | ')}; }
    return facts[name];
}

forEachApp(async (app) => {
    const W = S.WORDS[app.name];
    const F = {app: app.name, line: app.line || 'main', mode: MODE, run: process.env.PROBE_RUN || null};
    const {page, close} = await launch(app);
    try {
        if (MODE === 'walk') {
            // 1. The author signs in.
            await signIn(page, W.author, {contextPath: app.contextPath});
            await idle(page);
            F.s1 = await S.readPage(page);
            await snap(page, 'w1-landing', F.s1);
            // 2. "Start A New Submission" in the side menu.
            await step(F, 's2', async () => ({unfolded: await S.revealEntry(page), ...(await S.pressNav(page, S.startEntry(page)))}));
            await snap(page, 'w2-start-form', F.s2);
            // 3. Fill the start form, "Begin Submission".
            await step(F, 's3', async () => {
                await S.fillStart(page, {title: TITLE, section: W.section});
                return S.pressBegin(page);
            });
            await snap(page, 'w3-wizard', F.s3);
            // 4. On the open wizard, "Start A New Submission" again.
            //    (3.5: the entry sits in the folded "My Submissions as Author" group; unfold it first.)
            await step(F, 's4', async () => ({unfolded: await S.revealEntry(page), ...(await S.pressNav(page, S.startEntry(page)))}));
            await page.waitForTimeout(3000);
            F.s4late = await S.readPage(page);
            await snap(page, 'w4-after-entry-on-wizard', F.s4);
            F.draftsAfter4 = S.draftsOf(app, TITLE);
            // 5. Control: "My Submissions as Author" › "Active submissions" in the side menu (the
            //    group is folded on the wizard), then the entry there.
            await step(F, 's5a', async () => {
                const view = S.nav(page).getByRole('link', {name: /Active submissions/}).first();
                if (!(await view.isVisible())) await S.nav(page).getByText(/^My Submissions/).first().click();
                await view.waitFor({state: 'visible', timeout: 5000});
                return S.pressNav(page, view);
            });
            await step(F, 's5b', async () => ({unfolded: await S.revealEntry(page), ...(await S.pressNav(page, S.startEntry(page)))}));
            await snap(page, 'w5-control-start-form', F.s5b);
            await signOut(page).catch(() => {});
        } else {
            await signIn(page, 'dbarnes', {contextPath: app.contextPath});
            await idle(page);
            F.n0 = await S.readPage(page);
            // n1: another dashboard view in the side menu: switched in place.
            await step(F, 'n1', async () => {
                const links = S.nav(page).getByRole('link', {name: /Active submissions|Assigned to me/});
                const names = await links.allInnerTexts();
                const cur = new URL(page.url()).searchParams.get('currentViewId');
                const pick = cur === 'active' ? /Assigned to me/ : /Active submissions/;
                const r = await S.pressNav(page, S.nav(page).getByRole('link', {name: pick}));
                return {names: names.map((n) => S.flat(n, 60)), from: cur, ...r};
            });
            await snap(page, 'n1-dashboard-view', F.n1);
            // n2: "Start A New Submission", then the same entry on the start form itself.
            await step(F, 'n2a', async () => ({unfolded: await S.revealEntry(page), ...(await S.pressNav(page, S.startEntry(page)))}));
            await step(F, 'n2b', async () => ({unfolded: await S.revealEntry(page), ...(await S.pressNav(page, S.startEntry(page), {wait: 5000}))}));
            await snap(page, 'n2-entry-on-start-form', F.n2b);
            await signOut(page).catch(() => {});
        }
    } finally {
        record(`facts-${MODE}`, F);
        console.log(JSON.stringify(F, null, 1));
        await close();
    }
});
