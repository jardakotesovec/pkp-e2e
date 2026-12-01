// Helpers of walk.js and neighbour.js here (issue report
// docs/issues/U51-A20-full-issue-asks-fee-of-no-amount.md). Requiring this file runs nothing.
// Every helper presses what a person presses, or reads what the screen shows. Copied from
// ../non-pdf-galley-shown-open-refused/lib.js and the helpers it borrowed, so this folder stands
// on its own.
const {idle, shot} = require('../../../probe');

const T = 30_000;
const CTX = 'publicknowledge';
const ISSUE = 'Vol. 1 No. 2 (2014)';
const SUBSCRIPTION_MODE = 'The journal will require subscriptions to access some or all of its contents.';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => (u == null ? u : String(u).replace(/^https?:\/\/[^/]+/, ''));

/** A one-page PDF for the issue galley. */
const PDF = (name) => ({
    name,
    mimeType: 'application/pdf',
    buffer: Buffer.from(
        '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n' +
            '3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n'
    ),
});

/** Settings › Distribution › "Access": "The journal will require subscriptions…", "Save". */
async function requireSubscriptions(page) {
    const {AccessSettings} = require('../../../pages/SubscriptionsPages.js');
    const access = new AccessSettings(page, CTX);
    await access.goto();
    const radio = access.modeRadio(SUBSCRIPTION_MODE);
    const was = await radio.isChecked();
    await radio.check();
    const r = await access.save();
    return {was, checked: await radio.isChecked(), save: r.status()};
}

/** Settings › Distribution › "Payments": "Enable", USD, "Manual Fee Payment", its instructions, "Save". */
async function setUpPayments(page, app, {instructions}) {
    const {PaymentSettingsTab} = require('../../../pages/PaymentsPages.js');
    const tab = new PaymentSettingsTab(page, app.contextPath);
    await tab.goto();
    const before = {enabled: await tab.enableBox().isChecked()};
    await tab.enableBox().check();
    await tab.currencySelect().waitFor({state: 'visible', timeout: T});
    await tab.currencySelect().selectOption('USD');
    await tab.pluginSelect().selectOption({label: 'Manual Fee Payment'});
    await tab.instructionsBox().fill(instructions);
    const chosen = {currency: await tab.chosenOption(tab.currencySelect()), method: await tab.chosenOption(tab.pluginSelect())};
    const response = await tab.save();
    return {before, chosen, saveStatus: response.status(), saved: flat(await tab.savedStatus().innerText().catch(() => null), 60)};
}

/** The "Payments" page › "Payment Types": each fee box in `fees` ({label: amount}), "Save"; what the form holds after. */
async function setPaymentTypes(page, app, {fees = {}} = {}) {
    const {JournalPaymentsPage} = require('../../../pages/PaymentsPages.js');
    const payments = new JournalPaymentsPage(page, app.contextPath);
    await payments.goto();
    const tab = await payments.showPaymentTypes();
    for (const [label, amount] of Object.entries(fees)) await tab.type(label, String(amount));
    const response = await tab.save();
    await idle(page).catch(() => {});
    const out = {save: response.status()};
    for (const label of ['Purchase Issue', 'Purchase Article', 'Association Membership']) out[label] = await tab.box(label).inputValue();
    return out;
}

/** Issues › "Back Issues" › the issue's "Edit" › "Access": "Subscription", "Save"; read back. */
async function restrictIssue(page) {
    const {IssuesAdmin} = require('../../../pages/IssuesPages.js');
    const issues = new IssuesAdmin(page, CTX);
    await issues.goto('Back Issues');
    let win = await issues.openManagement('Back Issues', ISSUE);
    const form = await win.openAccess();
    const select = form.locator('select#accessStatus');
    const out = {was: flat(await select.locator('option:checked').innerText())};
    await select.selectOption({label: 'Subscription'});
    const saved = page.waitForResponse((r) => /update-access/.test(r.url()) && r.request().method() === 'POST', {timeout: T}).catch(() => null);
    await form.getByRole('button', {name: 'Save', exact: true}).click();
    const r = await saved;
    out.save = r ? r.status() : null;
    await idle(page).catch(() => {});
    await page.waitForTimeout(800);
    await issues.goto('Back Issues');
    win = await issues.openManagement('Back Issues', ISSUE);
    const again = await win.openAccess();
    out.now = flat(await again.locator('select#accessStatus option:checked').innerText());
    await win.close();
    return out;
}

/** Issues › "Back Issues" › the issue's "Edit" › "Issue Galleys" › "Create Issue Galley": a label, a file, "Save". */
async function createIssueGalley(page, {label, file}) {
    const {IssuesAdmin} = require('../../../pages/IssuesPages.js');
    const issues = new IssuesAdmin(page, CTX);
    await issues.goto('Back Issues');
    const win = await issues.openManagement('Back Issues', ISSUE);
    await win.openTab('Issue Galleys');
    const gw = await win.openCreateGalley();
    await gw.labelBox().fill(label);
    const up = await gw.upload(file);
    const saved = await gw.save();
    await idle(page).catch(() => {});
    const labels = (await win.galleyLabels().allInnerTexts()).map((t) => flat(t, 60));
    await shot(page, `issue-galleys-${label}`).catch(() => {});
    await win.close();
    return {upload: up.status(), save: saved.status(), galleys: labels};
}

/** The issue's page as a reader opens it from "Archives". */
async function openIssue(page, app) {
    await page.goto(app.url(`/index.php/${CTX}/issue/archive`));
    await idle(page).catch(() => {});
    await page.getByRole('link', {name: ISSUE}).first().click();
    await page.waitForLoadState('load').catch(() => {});
    await idle(page).catch(() => {});
}

/** Every galley link on the page: where it sits, label, padlock, address. */
async function readLinks(page) {
    return page.locator('a.obj_galley_link, a.obj_galley_link_supplementary').evaluateAll((as) =>
        as.map((a) => {
            const label = [...a.childNodes]
                .filter((n) => !(n.nodeType === 1 && n.classList.contains('pkp_screen_reader')))
                .map((n) => n.textContent)
                .join(' ')
                .replace(/\s+/g, ' ')
                .trim();
            const article = a.closest('.obj_article_summary');
            return {
                where: article ? (article.querySelector('.title')?.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 50) : 'Full Issue',
                label,
                padlock: a.classList.contains('restricted'),
                href: a.getAttribute('href').replace(/^https?:\/\/[^/]+/, ''),
            };
        })
    );
}

/** Press one galley link (by where it sits and its label) and say where the reader landed. */
async function pressLink(page, where, label) {
    const links = await readLinks(page);
    const i = links.findIndex((l) => l.where.startsWith(where) && (l.label === label || l.label.startsWith(`${label} (`)));
    if (i < 0) return {offered: false, links};
    const navs = [];
    const onResponse = (r) => {
        if (r.request().isNavigationRequest() && r.request().frame() === page.mainFrame()) navs.push(`${r.status()} ${rel(r.url())}`);
    };
    page.on('response', onResponse);
    await page.locator('a.obj_galley_link, a.obj_galley_link_supplementary').nth(i).click();
    await page.waitForLoadState('load').catch(() => {});
    await idle(page).catch(() => {});
    await sleep(800);
    page.off('response', onResponse);
    return {offered: true, pressed: links[i], ...(await landed(page)), navigations: navs};
}

/** Where the reader is: address, title, heading, message, the payment table. */
async function landed(page) {
    const main = page.locator('.pkp_structure_main').first();
    const hasMain = (await main.count()) > 0;
    return {
        url: rel(page.url()),
        title: flat(await page.title().catch(() => null), 120),
        heading: hasMain ? flat(await main.locator('h1, h2').first().innerText({timeout: 3000}).catch(() => null), 120) : null,
        message: hasMain ? flat(await main.locator('.pkp_form_error, .cmp_notification, p').first().innerText({timeout: 3000}).catch(() => null), 300) : null,
        paymentTable: hasMain
            ? await main.locator('.page_payment_form table tr').evaluateAll((trs) => trs.map((tr) => tr.innerText.replace(/\s+/g, ' ').trim())).catch(() => [])
            : [],
        paymentLinks: hasMain ? (await main.locator('.page_payment_form a').allInnerTexts().catch(() => [])).map((t) => flat(t, 80)) : [],
        viewer: (await page.locator('iframe, #htmlContainer, .galley_view').count()) > 0,
        text: hasMain ? flat(await main.innerText().catch(() => ''), 500) : flat(await page.locator('body').innerText().catch(() => ''), 300),
    };
}

/** Server errors and page-script errors the browser met, collected on `into`. */
function watchFailures(page, into) {
    page.on('response', (r) => {
        if (r.status() >= 500) into.push(`${r.status()} ${r.request().method()} ${rel(r.url())}`);
    });
    page.on('pageerror', (e) => into.push(`pageerror ${flat(e.message, 200)}`));
}

module.exports = {
    T, CTX, ISSUE, sleep, flat, rel, PDF,
    requireSubscriptions, setUpPayments, setPaymentTypes, restrictIssue, createIssueGalley,
    openIssue, readLinks, pressLink, landed, watchFailures,
};
