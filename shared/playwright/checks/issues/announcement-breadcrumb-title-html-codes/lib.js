// Helpers for walk.js (U12 A24: an announcement's breadcrumb shows its title's
// "&", "<", ">" and quotes as HTML codes). Requiring this file runs nothing.
// enableAnnouncements, openAnnouncementsFromMenu and addAnnouncement are copied
// from ../sitemap-lists-expired-announcements/lib.js, so this folder stands alone.
const {idle} = require('../../../probe');

const T = 30_000;
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u).replace(/^https?:\/\/[^/]+/, '');

/**
 * Settings › Website › Setup › "Announcements": tick "Enable announcements"
 * and press "Save". Returns whether the box was ticked before, and "Saved".
 */
async function enableAnnouncements(app, page) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/management/settings/website`));
    await idle(page).catch(() => {});
    const setupTab = page.locator('#setup-button').first();
    await setupTab.waitFor({state: 'visible', timeout: T});
    if ((await setupTab.getAttribute('aria-selected')) !== 'true') await setupTab.click();
    await page.locator('#setup').first().getByRole('tab', {name: 'Announcements', exact: true}).click();
    const panel = page.locator('#setup').first().locator('[role="tabpanel"]:visible').first();
    const box = panel.getByRole('checkbox', {name: 'Enable announcements', exact: true});
    await box.waitFor({state: 'visible', timeout: T});
    const before = await box.isChecked();
    await box.check();
    await panel.getByRole('button', {name: 'Save', exact: true}).click();
    const saved = await panel.locator('[role="status"]').filter({hasText: 'Saved'}).first()
        .waitFor({state: 'visible', timeout: T}).then(() => true, () => false);
    return {tickedBefore: before, saved};
}

/**
 * Press the side menu's "Announcements" (the page is reloaded first, since
 * the menu is drawn when the page loads). Falls back to the address when
 * no such entry is found, and says so.
 */
async function openAnnouncementsFromMenu(app, page) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial`));
    await idle(page).catch(() => {});
    const nav = page.getByRole('navigation', {name: 'Site Navigation'});
    const entry = nav.locator('[aria-label="Announcements"], a, [role="button"]')
        .filter({hasText: /^\s*Announcements\s*$/}).first();
    let via = 'side menu';
    if (await entry.isVisible().catch(() => false)) {
        await entry.click();
        await page.waitForURL(/\/management\/settings\/announcements/, {timeout: T, waitUntil: 'commit'});
    } else {
        via = 'address (no side menu entry found)';
        await page.goto(app.url(`/index.php/${app.contextPath}/en/management/settings/announcements`));
    }
    await idle(page).catch(() => {});
    await page.locator('main .listPanel').first().waitFor({state: 'visible', timeout: T});
    return {via, url: rel(page.url())};
}

/**
 * On the Announcements page: "Add Announcement", the title, "Save".
 * Returns the save's answer and the row's number, read from its "View" address.
 */
async function addAnnouncement(page, {title}) {
    const list = page.locator('main .listPanel').first();
    await list.getByRole('button', {name: 'Add Announcement', exact: true}).click();
    const dialog = page.getByRole('dialog', {name: 'Add Announcement'});
    const save = dialog.getByRole('button', {name: 'Save', exact: true});
    await save.waitFor({state: 'visible', timeout: T});
    await dialog.locator('input[name="title-en"]').fill(title);
    const [r] = await Promise.all([
        page.waitForResponse((x) => /\/api\/v1\/announcements(\/\d+)?$/.test(x.url()) && x.request().method() === 'POST', {timeout: T}).catch(() => null),
        save.click(),
    ]);
    const out = {title, status: r ? r.status() : null};
    if (r && r.status() >= 400) out.answer = flat(await r.text().catch(() => null), 400);
    await dialog.waitFor({state: 'detached', timeout: T}).catch(() => {});
    const row = list.locator('.listPanel__item').filter({has: page.locator('.listPanel__itemTitle', {hasText: title})});
    const href = await row.getByRole('link', {name: 'View', exact: true}).getAttribute('href', {timeout: T}).catch(() => null);
    const m = (href || '').match(/\/announcement\/view\/(\d+)/);
    out.id = m ? Number(m[1]) : null;
    out.rows = await list.locator('.listPanel__itemTitle').allInnerTexts().then((a) => a.map((s) => flat(s)));
    return out;
}

/**
 * Signed out, the home page, then the header's "Announcements" item (the
 * address when the header has none, and says so). Returns the list page's
 * breadcrumb and title links as shown.
 */
async function openPublicAnnouncements(app, page) {
    await page.goto(app.url(`/index.php/${app.contextPath}`));
    await idle(page).catch(() => {});
    const item = page.locator('.pkp_navigation_primary a').filter({hasText: /^\s*Announcements\s*$/}).first();
    let via = 'header';
    if (await item.isVisible().catch(() => false)) {
        await item.click();
        await page.waitForURL(/\/announcement$/, {timeout: T, waitUntil: 'commit'});
    } else {
        via = 'address (no header item found)';
        await page.goto(app.url(`/index.php/${app.contextPath}/announcement`));
    }
    await idle(page).catch(() => {});
    return {via, ...(await readList(page))};
}

/** The public Announcements page as shown: heading, breadcrumb, each summary's title link. */
async function readList(page) {
    return page.evaluate(() => {
        const c = document.querySelector('.page_announcements');
        return {
            url: location.pathname,
            heading: c && c.querySelector('h1') ? c.querySelector('h1').innerText.trim() : null,
            breadcrumb: c ? [...c.querySelectorAll('.cmp_breadcrumbs li')].map((li) => li.innerText.replace(/\s+/g, ' ').trim()) : null,
            titleLinks: c ? [...c.querySelectorAll('article h2 a, article h3 a')].map((a) => ({text: a.innerText.trim(), href: new URL(a.href).pathname})) : [],
        };
    });
}

/** On the Announcements page, press the summary's title link whose text is `title`. */
async function pressTitle(page, title) {
    const link = page.locator('.page_announcements article h2 a, .page_announcements article h3 a').filter({hasText: title}).first();
    await link.click();
    await page.waitForURL(/\/announcement\/view\/\d+/, {timeout: T, waitUntil: 'commit'});
    await idle(page).catch(() => {});
}

/**
 * An announcement's page as shown: the breadcrumb (each item's text, the
 * current item's text, markup and child elements), the heading and the
 * browser title; then the raw page source of the same address, as the
 * server sent it, for the breadcrumb, <h1> and <title>.
 */
async function readView(page) {
    const shown = await page.evaluate(() => {
        const c = document.querySelector('.page_announcement');
        const cur = c && c.querySelector('.cmp_breadcrumbs li.current [aria-current]');
        const h1 = c && c.querySelector('h1');
        return {
            url: location.pathname,
            documentTitle: document.title,
            breadcrumb: c ? [...c.querySelectorAll('.cmp_breadcrumbs li')].map((li) => li.innerText.replace(/\s+/g, ' ').trim()) : null,
            currentText: cur ? cur.innerText : null,
            currentHTML: cur ? cur.innerHTML.trim() : null,
            currentChildElements: cur ? cur.children.length : null,
            headingText: h1 ? h1.innerText.trim() : null,
            headingChildElements: h1 ? h1.children.length : null,
        };
    });
    const raw = await page.request.get(page.url());
    const html = await raw.text();
    const pick = (re) => { const m = html.match(re); return m ? flat(m[0]) : null; };
    return {
        ...shown,
        source: {
            status: raw.status(),
            breadcrumbCurrent: pick(/<span aria-current="page">[\s\S]*?<\/span>/),
            h1: pick(/<h1[^>]*>[\s\S]*?<\/h1>/),
            title: pick(/<title>[\s\S]*?<\/title>/),
        },
    };
}

module.exports = {T, flat, rel, enableAnnouncements, openAnnouncementsFromMenu, addAnnouncement, openPublicAnnouncements, readList, pressTitle, readView};
