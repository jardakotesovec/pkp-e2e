// PR review check — pkp/pkp-lib#9906 round 3, the `main` port (pkp/omp#2637 with pkp/pkp-lib#13975): the
// author dashboard handler. omp#2637 swaps AuthorDashboardHandler's `use` of ContributorsListPanel from
// PKP\components\listPanels to APP\components\listPanels, a class OMP does not have; PHP then cannot check
// getContributorsListPanel()'s return type against the parent's when the class loads. Both routes it serves are
// asked for as the book's author: the old author dashboard URL (a redirect to the new dashboard on `main`) and
// readSubmissionEmail, which the author's workflow uses to open an email from the editor (ui-library
// WorkflowListingEmails.vue). Then the same through the author's workflow screen, when the book has such an email.
// Read-only. PKP's dataset fleet, OMP book 4 (author bbeaty); OJS/OPS ask the same of their own handler.
//
//   npm run fleet-prep -- --feature r9906 --dataset --apps omp
//   PROBE_FEATURE=r9906 PROBE_AGENT=<base|head> node bin/probe.js all shared/playwright/checks/sync/pkp-lib-9906/author-dashboard.js
//
// Facts go to facts-author-<app>.json; no assertions.
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, idle, shot, outDir} = require('../../../probe');

const CTX = 'publicknowledge';
const PICK = {omp: {sid: 4, author: 'bbeaty'}, ojs: {sid: 2, author: 'ccorino'}, ops: {sid: 1, author: 'ccorino'}};

forEachApp(async (app) => {
    const pick = PICK[app.name];
    const facts = {app: app.name, line: app.line || 'main'};
    const fact = (k, v) => {
        facts[k] = v;
        console.log(`[fact] ${app.name} ${k}: ${JSON.stringify(v).slice(0, 1500)}`);
    };
    const {page, close} = await launch(app);
    try {
        await signIn(page, pick.author, {contextPath: CTX});
        const get = async (p) => page.evaluate(async (url) => {
            const r = await fetch(url, {credentials: 'same-origin', redirect: 'manual'});
            return {status: r.status, type: r.type, body: (await r.text()).replace(/\s+/g, ' ').slice(0, 300)};
        }, app.url(`/index.php/${CTX}/${p}`));
        fact('readSubmissionEmail (no such email)', await get(`authorDashboard/readSubmissionEmail?submissionId=${pick.sid}&submissionEmailId=999999`));
        fact('authorDashboard/submission (fetch, no redirect followed)', await get(`authorDashboard/submission/${pick.sid}`));
        const nav = await page.goto(app.url(`/index.php/${CTX}/authorDashboard/submission/${pick.sid}`)).catch(() => null);
        await idle(page);
        fact('authorDashboard/submission (navigated)', {status: nav?.status(), finalUrl: page.url().replace(app.url(''), '')});
        // the author's workflow, its email list, the first email opened
        await page.goto(app.url(`/index.php/${CTX}/dashboard/mySubmissions?workflowSubmissionId=${pick.sid}`));
        await idle(page);
        await page.waitForTimeout(2000);
        const dlg = page.locator('[role="dialog"]:visible').first();
        const emailLinks = dlg.locator('button, a').filter({hasText: /.+/}).locator('xpath=ancestor-or-self::*[contains(@class,"WorkflowListingEmails") or ancestor::*[contains(@class,"Listing")]]');
        const listText = (await dlg.innerText().catch(() => '')).replace(/\s+/g, ' ');
        fact('author workflow text', listText.slice(0, 600));
        const resp = [];
        page.on('response', (r) => { if (/readSubmissionEmail/.test(r.url())) resp.push(r.status()); });
        const candidates = dlg.getByRole('button').filter({hasText: /decision|Editor|Your submission|Revisions|Accepted/i});
        const n = await candidates.count().catch(() => 0);
        if (n) {
            await candidates.first().click({timeout: 10_000}).catch(() => {});
            await page.waitForTimeout(3000);
            await shot(page, `author-email-${app.name}`).catch(() => {});
            fact('email opened from the workflow', {clicked: (await candidates.first().innerText().catch(() => '')).trim().slice(0, 80), readSubmissionEmail: resp,
                modal: (await page.locator('[role="dialog"]:visible').last().innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 300)});
        } else fact('email opened from the workflow', {notDone: 'no email button found', emailLinks: await emailLinks.count().catch(() => 0)});
    } finally {
        fs.writeFileSync(path.join(outDir(), `facts-author-${app.name}.json`), JSON.stringify(facts, null, 2));
        await close();
    }
});
