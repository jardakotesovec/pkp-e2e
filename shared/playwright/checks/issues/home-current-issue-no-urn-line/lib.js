// Helpers of walk.js here (issue report docs/issues/U50-A25-home-current-issue-no-urn-line.md); copied from
// checks/issues/issue-doi-link-ampersand-opens-other-address/lib.js. Requiring this file runs nothing. Page objects
// are required inside the functions (probe kit: a suite page object is required inside forEachApp's callback).
const {idle} = require('../../../probe');

const T = 30_000;
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Settings › Distribution › "DOIs" › "Setup": "Issues" ticked under "Items with DOIs", the prefix, and
 * the "DOI Format" (`Default` or `Custom pattern` with the "Submissions" and "Issues" patterns); "Save".
 * Returns the save's status and answer.
 */
async function setIssueDois(page, contextPath, {prefix, format, submissions, issues}) {
    const {DoiSettings} = require('../../../pages/DoisPages.js');
    const dois = new DoiSettings(page, contextPath);
    await dois.goto('Setup');
    if (!(await dois.kindBox('Issues').isChecked())) await dois.kindBox('Issues').check();
    await dois.prefixBox().fill(prefix);
    await dois.formatRadio(format).check();
    if (format === 'Custom pattern') {
        // the pattern boxes sit in a fieldset the accessibility tree names nothing (DoisPages patternGroup() finds none)
        await dois.setup.getByRole('textbox', {name: 'Submissions', exact: true}).fill(submissions);
        await dois.setup.getByRole('textbox', {name: 'Issues', exact: true}).fill(issues);
    }
    const r = await dois.pressSave(dois.setup);
    await idle(page);
    return {status: r.status(), body: flat(await r.text().catch(() => ''), 300)};
}

/**
 * Settings › Website › "Plugins": "URN" ticked; its "Settings": "Issues", the prefix, the suffix choice
 * (`default`, or `pattern` with the "Issues" pattern), "Namespace", "Resolver URL"; "Save".
 * Returns the save's status and whether the window closed.
 */
async function setIssueUrns(page, contextPath, {prefix, suffix, issuePattern, namespace, resolver}) {
    const {UrnPluginSettings} = require('../../../pages/IdentifiersPages.js');
    const urn = new UrnPluginSettings(page, contextPath);
    await urn.openPlugins();
    if (!(await urn.enabledBox().isChecked())) await urn.setEnabled(true);
    await urn.openSettings();
    await urn.setKind('Issues', true);
    await urn.prefixBox().fill(prefix);
    await urn.suffixRadio(suffix).check();
    if (suffix === 'pattern') await urn.form().locator('input[name="urnIssueSuffixPattern"]').fill(issuePattern);
    await urn.namespaceSelect().selectOption(namespace);
    await urn.resolverBox().fill(resolver);
    const answered = page.waitForResponse((r) => r.request().method() === 'POST' && /\/manage\b/.test(r.url()), {timeout: T});
    await urn.form().getByRole('button', {name: 'Save', exact: true}).click();
    const r = await answered;
    await urn.form().waitFor({state: 'detached', timeout: T}).catch(() => null);
    await idle(page);
    return {status: r.status(), windowOpen: (await urn.form().count()) > 0};
}

/**
 * Issues › "Future Issues" › the row's arrow › "Publish Issue"; reads the window (its URN line and both
 * boxes), leaves both boxes as they arrive, "OK".
 */
async function publishIssue(page, contextPath, name) {
    const {IssuesAdmin} = require('../../../pages/IssuesPages.js');
    const issues = new IssuesAdmin(page, contextPath);
    await issues.goto('Future Issues');
    const win = await issues.openPublish(name);
    const out = {
        window: flat(await win.dialog().innerText(), 800),
        mailTicked: await win.mailBox().isChecked(),
        assignUrnTicked: (await win.assignBox().count()) ? await win.assignBox().isChecked() : null,
    };
    await win.ok();
    await sleep(500);
    return out;
}

/** Every identifier line (`.pub_id`) under `scope`: label, printed text, the href as the DOM holds it. */
function readIds(page, scope) {
    return page.evaluate((scope) => {
        const root = document.querySelector(scope);
        if (!root) return null;
        const f = (s) => (s || '').replace(/\s+/g, ' ').trim();
        return [...root.querySelectorAll('.pub_id')].map((d) => {
            const a = d.querySelector('a');
            return {cls: d.className, label: f(d.querySelector('.type')?.innerText), text: f(d.querySelector('.id')?.innerText),
                hrefAttr: a ? a.getAttribute('href') : null};
        });
    }, scope);
}

/** The page's markup as served (the same GET in the visitor's context): every resolver `href`, as written. */
async function rawHrefs(page, url) {
    const r = await page.request.get(url);
    const body = await r.text();
    return {status: r.status(), hrefs: [...body.matchAll(/href="([^"]*(?:doi\.org|nbn-resolving\.de)[^"]*)"/g)].map((m) => m[1])};
}

/**
 * Press each identifier link under `scope` and record the address the browser asks for. The resolvers
 * answer from a stand-in (`stubResolvers`), so nothing leaves the machine.
 */
async function pressIds(page, scope, hits) {
    const out = [];
    const links = page.locator(`${scope} .pub_id a`);
    const n = await links.count();
    for (let i = 0; i < n; i += 1) {
        const at = page.url();
        const before = hits.length;
        const label = flat(await links.nth(i).locator('xpath=ancestor::*[contains(@class,"pub_id")][1]').locator('.type').innerText().catch(() => null));
        await links.nth(i).click().catch(() => {});
        await sleep(1200);
        out.push({label, requested: hits.slice(before)});
        if (page.url() !== at) {
            await page.goto(at);
            await idle(page);
        }
    }
    return out;
}

/** doi.org and nbn-resolving.de answered by a stand-in in `context`; returns the list of addresses asked for. */
async function stubResolvers(context) {
    const hits = [];
    for (const pat of ['https://doi.org/**', 'https://nbn-resolving.de/**']) {
        await context.route(pat, (route) => {
            hits.push(route.request().url());
            route.fulfill({status: 200, contentType: 'text/html', body: '<html><body>resolver stand-in</body></html>'});
        });
    }
    return hits;
}

/**
 * The issue email sent to `to` since `since` on this fleet: its subject, the identifier lines of its
 * table of contents and every resolver href as the HTML holds it. Null when none arrived.
 */
async function issueMail(app, to, since) {
    let msg;
    try {
        msg = await app.fleetMail.find({to, since, subject: 'Just published', timeoutMs: 90_000});
    } catch (e) {
        return {found: false, error: flat(e.message, 200)};
    }
    const full = await app.fleetMail.fullMessage(msg.ID);
    const html = full.HTML || '';
    return {
        found: true,
        subject: full.Subject,
        hrefs: [...html.matchAll(/href="([^"]*(?:doi\.org|nbn-resolving\.de)[^"]*)"/g)].map((m) => m[1]),
        idLines: [...html.matchAll(/<div class="pub_id[^"]*">([\s\S]*?)<\/div>/g)].map((m) => flat(m[1].replace(/<[^>]+>/g, ' '), 200)),
    };
}

module.exports = {T, flat, sleep, setIssueDois, setIssueUrns, publishIssue, readIds, rawHrefs, pressIds, stubResolvers, issueMail};
