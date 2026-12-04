// PR review of pkp/pkp-lib#12679 (pkp/citationStyleLanguage#172, pkp/ojs#6093):
// the "How to Cite" block's "More Citation Formats" after a format is chosen
// from the keyboard. Signed out, on PKP's default test dataset (dataset 7),
// context `publicknowledge`, the published item of each app.
//
//   precondition: `rvaca` ticks "Citation Style Language" (Settings › Website
//      › Plugins)
//   keyboard: focus "More Citation Formats", Enter; focus "Chicago", Enter;
//      where focus lands, the list, the citation, the button's accessible name
//   mouse: the same with clicks (the control)
//   reopen: which entry is marked current, and its weight
//   link: the "Chicago" link's own address opened in a tab of its own
//   failed fetch: "Harvard" chosen while its fetch is refused
//   reload: the button's name on a fresh page
//
// Reset first:  npm run fleet-prep -- --feature sync-csl172 --dataset 7 --reset
// Run:          PROBE_FEATURE=sync-csl172 PROBE_AGENT=pr PROBE_RUN=<head|base> node bin/probe.js all shared/playwright/checks/sync/citationStyleLanguage-172/walk.js
//   with plugins/generic/citationStyleLanguage at the PR head (6846fc3) or its
//   base (f849f00) in every app, then `npm run mount`; PROBE_RUN=fix with the
//   head plus `node bin/try-fix.js apply <dir>/fix.diff ojs omp` and
//   `… apply <dir>/fix-ops.diff ops` (the same plus OPS's own template).
// Facts: .reports/sync-csl172/pr/facts-<run>-<app>.json
const {forEachApp, launch, signIn, signOut, record, idle} = require('../../../probe');
const {CitationStyleSettings} = require('../../../pages/ArticleLandingPages');

const T = 20_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim());

const ITEM = {
    ojs: 'article/view/17',
    ops: 'preprint/view/2',
    omp: 'catalog/book/5',
};

async function open(page, app) {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message || String(e)));
    await page.goto(app.url(`/index.php/${app.contextPath}/${ITEM[app.name]}`));
    await idle(page);
    const output = page.locator('#citationOutput');
    await output.waitFor({state: 'visible', timeout: T});
    const button = page.locator('button[aria-controls="cslCitationFormats"]');
    const list = page.locator('#cslCitationFormats');
    await button.scrollIntoViewIfNeeded();
    return {output, button, list, errors};
}

async function state(page, {output, button, list}) {
    return {
        focus: await page.evaluate(() => {
            const el = document.activeElement;
            if (!el || el === document.body) return 'body';
            return `${el.tagName.toLowerCase()}${el.getAttribute('aria-controls') ? `[aria-controls=${el.getAttribute('aria-controls')}]` : ''} "${(el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40)}"`;
        }),
        scrollY: await page.evaluate(() => window.scrollY),
        ariaExpanded: await button.getAttribute('aria-expanded'),
        listVisible: await list.isVisible(),
        buttonAriaLabel: await button.getAttribute('aria-label'),
        buttonText: flat(await button.innerText()),
        buttonAx: flat(await button.ariaSnapshot()),
        buttonDescription: await button.evaluate((el) => {
            const id = el.getAttribute('aria-describedby');
            const d = id && document.getElementById(id);
            return d ? d.textContent : null;
        }),
        byVisibleName: await page.getByRole('button', {name: 'More Citation Formats'}).count(),
        current: (await list.locator('a[aria-current="true"]').allTextContents()).map(flat),
        citation: flat(await output.innerText()).slice(0, 120),
    };
}

function link(list, name) {
    return list.locator('a[data-load-citation]').filter({hasText: new RegExp(`^\\s*${name}\\s*$`)});
}

forEachApp(async (app) => {
    const {page, close} = await launch(app);
    const facts = {run: process.env.PROBE_RUN || '', item: ITEM[app.name]};
    try {
        await signIn(page, 'rvaca');
        const settings = new CitationStyleSettings(page, app.contextPath);
        await settings.openPlugins();
        if (!(await settings.enabledBox().isChecked())) await settings.setEnabled(true);
        await signOut(page);

        // Keyboard.
        let b = await open(page, app);
        facts.load = await state(page, b);
        await b.button.focus();
        await page.keyboard.press('Enter');
        await sleep(300);
        facts.kbOpen = await state(page, b);
        await link(b.list, 'Chicago').focus();
        let answered = page.waitForResponse((r) => /citationstylelanguage\/get\/chicago/.test(r.url()), {timeout: T});
        await page.keyboard.press('Enter');
        facts.kbStatus = (await answered).status();
        await sleep(800);
        facts.kbChosen = await state(page, b);
        await page.keyboard.press('Tab');
        facts.kbNextTab = (await state(page, b)).focus;
        // Reopen: the marked entry and its weight.
        await b.button.focus();
        await page.keyboard.press('Enter');
        await sleep(300);
        facts.reopen = await state(page, b);
        facts.weights = await b.list.locator('a[data-load-citation]').evaluateAll((as) =>
            as.map((a) => `${a.textContent.trim()}:${getComputedStyle(a).fontWeight}`));
        // Escape closes it?
        await page.keyboard.press('Escape');
        await sleep(300);
        facts.afterEscape = await state(page, b);
        facts.kbErrors = b.errors;

        // Mouse (the control).
        b = await open(page, app);
        await b.button.click();
        await sleep(300);
        answered = page.waitForResponse((r) => /citationstylelanguage\/get\/chicago/.test(r.url()), {timeout: T});
        await link(b.list, 'Chicago').click();
        facts.mouseStatus = (await answered).status();
        await sleep(800);
        facts.mouseChosen = await state(page, b);

        // The link's own address, as "open in new tab" would.
        const href = await link(b.list, 'Chicago').getAttribute('href');
        const tab = await page.context().newPage();
        const resp = await tab.goto(href);
        facts.linkTab = {href, status: resp && resp.status(), contentType: resp && resp.headers()['content-type'], text: flat(await tab.locator('body').innerText()).slice(0, 200)};
        await tab.close();

        // Failed fetch.
        b = await open(page, app);
        await page.route(/citationstylelanguage\/get\/harvard/, (r) => r.abort());
        await b.button.click();
        await sleep(300);
        await link(b.list, 'Harvard').focus();
        await page.keyboard.press('Enter');
        await sleep(1500);
        facts.failed = await state(page, b);
        await page.unroute(/citationstylelanguage\/get\/harvard/);

        // Reload.
        b = await open(page, app);
        facts.reload = await state(page, b);
    } finally {
        record(`facts-${process.env.PROBE_RUN || 'run'}`, facts);
        const s = (k) => (facts[k] ? `focus ${facts[k].focus}; expanded ${facts[k].ariaExpanded}; list ${facts[k].listVisible ? 'shown' : 'hidden'}; name ${facts[k].buttonAx}; description ${JSON.stringify(facts[k].buttonDescription)}; by-visible-name ${facts[k].byVisibleName}; current ${JSON.stringify(facts[k].current)}; citation "${(facts[k].citation || '').slice(0, 60)}"` : '-');
        console.log(`${app.name} ${facts.item} (${facts.run})`);
        for (const k of ['load', 'kbOpen', 'kbChosen', 'reopen', 'afterEscape', 'mouseChosen', 'failed', 'reload']) console.log(`  ${k}: ${s(k)}`);
        console.log(`  kbNextTab: ${facts.kbNextTab}; weights ${JSON.stringify(facts.weights)}; errors ${JSON.stringify(facts.kbErrors)}`);
        console.log(`  linkTab: ${JSON.stringify(facts.linkTab)}`);
        await close();
    }
});
