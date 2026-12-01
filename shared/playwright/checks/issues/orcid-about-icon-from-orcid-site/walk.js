// Issue report U04 A29: the "What is ORCID?" page loads the iD icon of its sentence "…we
// display the ORCID iD icon … alongside your name…" from ORCID's web site (info.orcid.org),
// and shows a broken image with the words "iD icon" where that site cannot be reached.
// Steps: the report's "Steps to reproduce". Runs on PKP's default test dataset (a dataset
// fleet, reset before each walk); nothing is created.
//
//   MODE=steps (default)  signed out, open {context}/orcid/about and read the section and
//                         the hosts the page contacts; block info.orcid.org (what DevTools'
//                         "Block request domain" does) and reload; sign in as dbarnes and
//                         open it again with the block on (an extra read; the report's
//                         steps end at the reload). Each read records the hosts the page
//                         contacts, with the Referer they were sent, and the icon's box,
//                         also measured without the theme's .orcid_icon rule.
//   MODE=nb               the neighbour for the fix trial: the whole English page and the
//                         French page ({context}/fr_CA/orcid/about), signed out, with
//                         nothing blocked: everything but the icon must read the same with
//                         the fix in and out.
//
//   PROBE_FEATURE=issues-ir1201j PROBE_AGENT=ir1201j [MODE=nb] [PROBE_RUN=…] \
//     node bin/probe.js all shared/playwright/checks/issues/orcid-about-icon-from-orcid-site/walk.js
'use strict';
const {forEachApp, launch, signIn, record, screen, shot, idle} = require('../../../probe');
const {flat, watchOutside, readAboutPage} = require('./lib.js');

const MODE = process.env.MODE || 'steps';

async function openAbout(page, app, watch, locale = '') {
    const res = await page.goto(app.url(`/index.php/${app.contextPath}${locale}/orcid/about`));
    await idle(page).catch(() => {});
    await page.waitForLoadState('load').catch(() => {});
    return {
        status: res ? res.status() : null,
        referrerPolicyHeader: res ? (await res.allHeaders().catch(() => ({})))['referrer-policy'] || null : null,
        url: page.url(),
        page: await readAboutPage(page),
        screen: await screen(page),
        outside: watch.take(),
    };
}

forEachApp(async (app) => {
    const facts = {mode: MODE, line: app.line || 'main', dataset: app.dataset};
    const {page, close} = await launch(app);
    const watch = watchOutside(page, new URL(app.baseURL).origin);
    try {
        if (MODE === 'steps') {
            // Steps 1-2: signed out, ORCID's site reachable.
            facts.reachable = await openAbout(page, app, watch);
            await shot(page, 'a29-steps-1-reachable');

            // Step 3: block info.orcid.org, as DevTools' "Block request domain" does.
            await page.context().route(/^https?:\/\/info\.orcid\.org\//, (route) => route.abort('blockedbyclient'));

            // Step 4: reload.
            facts.blocked = await openAbout(page, app, watch);
            await shot(page, 'a29-steps-4-blocked');

            // Step 5: signed in as dbarnes, the block still on.
            await signIn(page, 'dbarnes');
            watch.take();
            facts.blockedSignedIn = await openAbout(page, app, watch);
            await shot(page, 'a29-steps-5-blocked-dbarnes');
        } else {
            facts.english = await openAbout(page, app, watch);
            await shot(page, 'a29-nb-en');
            facts.french = await openAbout(page, app, watch, '/fr_CA');
            await shot(page, 'a29-nb-fr');
        }
    } catch (e) {
        facts.error = flat(e.stack || e.message, 1200);
    } finally {
        record(`a29-${MODE}`, facts);
        await close();
    }
});
