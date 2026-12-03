// U76 K1 helpers: the Website settings tabs, the "Theme" tab's Vue form as
// data, the Plugins grid's "Theme Plugins" rows, and what an Eidos page's
// frame (header, footer, colours, width) shows, read as data.
// Required by k1.js; never run on its own.
const {screen, shot, record, idle} = require('../../../probe');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (t, n = 400) => (t == null ? t : String(t).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => (u ? String(u).replace(/^https?:\/\/[^/]+/, '') : u);

function ctxUrl(app, ctx, p = '', locale = 'en') {
    return app.url(`/index.php/${ctx}${locale ? '/' + locale : ''}${p}`);
}

async function snap(page, name, extra = {}) {
    const s = await screen(page).catch((e) => ({url: page.url(), screenError: flat(e.message, 300)}));
    record(name, {...s, ...extra});
    await shot(page, name).catch(() => {});
    return s;
}

/** Open Settings › Website (of ctx, or the site's Administration › Site Settings when ctx is null) on a top tab and a side tab. */
async function openTab(page, app, ctx, topId, sideId, {reload = true, locale = 'en'} = {}) {
    if (reload) {
        await page.goto(ctx ? ctxUrl(app, ctx, '/management/settings/website', locale) : app.url(`/index.php/index/${locale}/admin/settings`));
        await idle(page);
    }
    const top = page.locator(`#${topId}-button`).first();
    await top.waitFor({timeout: T});
    if ((await top.getAttribute('aria-selected')) !== 'true') { await top.click(); await idle(page); }
    if (sideId) {
        const side = page.locator(`#${sideId}-button`).first();
        await side.waitFor({timeout: T});
        if ((await side.getAttribute('aria-selected')) !== 'true') { await side.click(); await idle(page); }
    }
    await sleep(300);
    return page.locator(`[role="tabpanel"]#${sideId || topId}`).first();
}

const themePanel = (page) => page.locator('[role="tabpanel"]#theme').first();
const fieldByLabel = (panel, re) => panel.locator('.pkpFormField').filter({hasText: re}).first();

/** A Vue form's fields as data: label, description, options with state, inputs and their values, in DOM order. */
async function formFields(panel) {
    return panel.evaluate((root) => {
        const txt = (el) => (el ? el.innerText.replace(/\s+/g, ' ').trim() : null);
        const vis = (el) => !!(el && (el.offsetWidth || el.offsetHeight || el.getClientRects().length));
        return {
            locales: [...root.querySelectorAll('.pkpFormLocales button')].map((b) => ({text: txt(b), pressed: b.getAttribute('aria-pressed')})),
            fields: [...root.querySelectorAll('.pkpFormField')].filter((f) => !f.parentElement.closest('.pkpFormField')).map((f) => ({
                label: txt(f.querySelector('.pkpFormFieldLabel, legend, label')),
                description: txt(f.querySelector('.pkpFormField__description')),
                descriptionLinks: [...f.querySelectorAll('.pkpFormField__description a')].map((a) => ({text: txt(a), href: a.getAttribute('href')})),
                visible: vis(f),
                options: [...f.querySelectorAll('input[type=radio], input[type=checkbox]')].map((i) => ({type: i.type, value: i.value, checked: i.checked, label: txt(i.closest('label')) || (i.labels && i.labels[0] ? txt(i.labels[0]) : null)})),
                orderButtons: [...f.querySelectorAll('button')].filter(vis).map((b) => flat2(b)),
                selects: [...f.querySelectorAll('select')].map((s) => ({value: s.value, options: [...s.options].map((o) => o.label)})),
                texts: [...f.querySelectorAll('input:not([type=radio]):not([type=checkbox]):not([type=hidden]), textarea')].map((i) => ({type: i.type, id: i.id, value: i.value, visible: vis(i)})),
            })),
            buttons: [...root.querySelectorAll('button')].filter(vis).map((b) => ({text: txt(b), aria: b.getAttribute('aria-label'), disabled: b.disabled})).filter((b) => b.text || b.aria),
            status: [...root.querySelectorAll('[role="status"]')].map(txt).filter(Boolean),
        };
        function flat2(b) { return (b.getAttribute('aria-label') || b.innerText || '').replace(/\s+/g, ' ').trim(); }
    }).catch((e) => ({error: String(e.message || e)}));
}

/** Short view: "label = value" per field. */
function brief(ff) {
    if (!ff || !ff.fields) return ff;
    return ff.fields.filter((f) => f.visible).map((f) => {
        const ticked = f.options.filter((o) => o.checked).map((o) => o.label);
        const sel = f.selects.map((s) => s.value);
        const tx = f.texts.filter((t) => t.visible).map((t) => t.value);
        return `${f.label}: ${[...sel, ...ticked, ...tx].join(' | ')}`;
    });
}

/** Press the form's "Save" and wait for the answer and the "Saved" status. */
async function saveForm(page, panel) {
    const resp = page.waitForResponse((r) => /^(PUT|POST)$/.test(r.request().method()) && /\/api\/v1\//.test(r.url()) && !/temporaryFiles/.test(r.url()), {timeout: T}).catch(() => null);
    await panel.getByRole('button', {name: /^(Save|Enregistrer)$/}).last().click();
    const r = await resp;
    const saved = await page.locator('[role="status"]').filter({hasText: /Saved|Enregistré/}).first().waitFor({timeout: 8000}).then(() => true).catch(() => false);
    await idle(page);
    let body = null;
    if (r) body = flat(await r.text().catch(() => ''), 300);
    const fieldErrors = await panel.locator('.pkpFieldError').allInnerTexts().catch(() => []);
    return r ? {status: r.status(), url: rel(r.url()), method: r.request().method(), override: r.request().headers()['x-http-method-override'] || null, sentKeys: sentKeys(r.request().postData()), saved, fieldErrors, body} : {status: null, saved, fieldErrors};
}

function sentKeys(data) {
    if (!data) return null;
    try { return Object.keys(JSON.parse(data)); } catch { return flat(data, 200); }
}

/** The theme select of the Theme tab: its options and value. */
async function themeSelect(panel) {
    const s = panel.locator('select').first();
    return {
        value: await s.inputValue().catch(() => null),
        options: await s.locator('option').allInnerTexts().catch(() => []),
        label: flat(await panel.locator('.pkpFormField').first().locator('label, legend').first().innerText().catch(() => null)),
    };
}

async function chooseTheme(panel, label) {
    const s = panel.locator('select').first();
    await s.selectOption({label});
    await sleep(800);
}

// ---------------------------------------------------------------------------
// The installed-plugins grid (legacy)

const GRID = '.pkp_controllers_grid[id^="component-grid-settings-plugins-settingsplugingrid-"]:visible, .pkp_controllers_grid[id^="component-grid-admin-plugins-adminplugingrid-"]:visible';

async function openPlugins(page, app, ctx) {
    await page.goto(ctx ? ctxUrl(app, ctx, '/management/settings/website') : app.url('/index.php/index/en/admin/settings'));
    await idle(page);
    const tab = page.locator('#plugins-button').first();
    await tab.waitFor({timeout: T});
    await tab.click();
    await idle(page);
    await page.locator(GRID).first().locator('tr.gridRow').first().waitFor({timeout: T}).catch(() => {});
    await sleep(400);
}

/** The "Theme Plugins" category of the visible grid: its rows with their box. */
async function themeRows(page) {
    const g = page.locator(GRID).first();
    if (!(await g.count())) return {found: false};
    return g.evaluate((grid) => {
        const txt = (el) => (el ? el.innerText.replace(/\s+/g, ' ').trim() : null);
        const out = [];
        for (const tb of grid.querySelectorAll('tbody.category_grid_body')) {
            const trs = [...tb.querySelectorAll('tr.gridRow')];
            if (!trs.length || !/Theme Plugins/.test(txt(trs[0]))) continue;
            for (const tr of trs.slice(1)) {
                const box = tr.querySelector('input[type=checkbox]');
                out.push({id: tr.id.replace(/^.*-row-/, ''), name: txt(tr.querySelector('td .label')), text: txt(tr).slice(0, 200), checked: box ? box.checked : null, disabled: box ? box.disabled : null});
            }
        }
        return {found: true, rows: out};
    });
}

const rowLoc = (page, id) => page.locator(GRID).first().locator(`tr.gridRow[id$="-row-${id}"]`).first();

/** Press a row's box, answer any window, return what asked, the notice and the box after. */
async function pressBox(page, id, {answer = 'OK'} = {}) {
    const o = {};
    const row = rowLoc(page, id);
    await row.waitFor({timeout: T});
    const box = row.locator('input[type=checkbox]').first();
    o.before = await box.isChecked();
    o.disabled = await box.isDisabled();
    if (o.disabled) return o;
    const traffic = [];
    const onResp = (r) => { if (/\$\$\$call\$\$\$|\/api\//.test(r.url()) && !/notification/i.test(r.url())) traffic.push(`${r.request().method()} ${rel(r.url()).replace(/\?.*$/, '')} ${r.status()}`); };
    page.on('response', onResp);
    await box.click({noWaitAfter: true});
    await sleep(800);
    const dlg = page.locator('[role="dialog"]:visible').last();
    if (await dlg.count()) {
        o.window = {text: flat(await dlg.innerText().catch(() => ''), 300), buttons: (await dlg.locator('button').allInnerTexts().catch(() => [])).map((b) => flat(b, 30)).filter(Boolean)};
        const b = dlg.getByRole('button', {name: answer, exact: true}).first();
        if (await b.count()) { await b.click(); o.answered = answer; } else o.answered = `no ${answer} button`;
    }
    await idle(page).catch(() => {});
    await sleep(800);
    o.after = await rowLoc(page, id).locator('input[type=checkbox]').first().isChecked().catch(() => null);
    page.off('response', onResp);
    o.traffic = traffic;
    return o;
}

// ---------------------------------------------------------------------------
// An Eidos (or Default) public page read as data

/** Which theme drew the page, and the frame's parts with their boxes. */
async function frame(page) {
    return page.evaluate(() => {
        const txt = (el) => (el ? el.innerText.replace(/\s+/g, ' ').trim() : null);
        const vis = (el) => !!(el && (el.offsetWidth || el.offsetHeight || el.getClientRects().length) && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).display !== 'none');
        const box = (el) => { if (!el || !vis(el)) return null; const r = el.getBoundingClientRect(); return {x: Math.round(r.x + scrollX), y: Math.round(r.y + scrollY), w: Math.round(r.width), h: Math.round(r.height)}; };
        const cs = (el) => (el ? getComputedStyle(el) : null);
        const q = (s, root = document) => root.querySelector(s);
        const qa = (s, root = document) => [...root.querySelectorAll(s)];
        const hd = q('header.header-desktop');
        const hm = q('header.header-mobile');
        const ft = q('footer.footer');
        const part = (s, root = hd) => { const el = root ? q(s, root) : null; return el ? {box: box(el), text: txt(el) ? txt(el).slice(0, 200) : null, visible: vis(el)} : null; };
        const imgs = (root) => (root ? qa('img', root).map((i) => ({cls: i.className, inside: i.parentElement.className, alt: i.hasAttribute('alt') ? i.getAttribute('alt') : '(no alt attribute)', box: box(i), src: (i.getAttribute('src') || '').replace(/^.*\//, '')})) : []);
        const colour = (el) => (el ? {bg: cs(el).backgroundColor, color: cs(el).color} : null);
        const footerKids = ft ? qa('.footer-inner > *, .footer-blocks > *, .footer-block-masthead > *, .footer-btm > *', ft).map((e) => ({cls: String(e.className).slice(0, 60), text: txt(e) ? txt(e).slice(0, 200) : '', box: box(e)})) : null;
        return {
            url: location.href,
            title: document.title,
            lang: document.documentElement.lang,
            bodyClass: document.body.className,
            eidos: !!(hd || q('.header-utility-menu') || q('.system-layout, .system')),
            defaultTheme: !!q('.pkp_structure_head'),
            stylesheets: qa('link[rel=stylesheet]').map((l) => (l.getAttribute('href') || '').replace(/^.*\/(plugins|lib|styles)\//, '$1/').slice(0, 120)),
            viewport: {w: innerWidth, h: innerHeight},
            skipLinks: qa('.skip-links a, .skip-link').map((a) => ({text: txt(a) || a.textContent.trim(), href: a.getAttribute('href'), target: (a.getAttribute('href') || '').startsWith('#') ? !!document.getElementById(a.getAttribute('href').slice(1)) : null, cls: a.className})),
            header: hd ? {
                cls: hd.className.replace(/\s+/g, ' ').trim(),
                box: box(hd),
                colour: colour(hd),
                inner: colour(q('.header-desktop-inner', hd)),
                logo: imgs(q('.header-desktop-context', hd)),
                logoLinkName: (() => { const a = q('.header-desktop-context a', hd); return a ? txt(a) : null; })(),
                name: part('.header-desktop-name'),
                nameColour: colour(q('.header-desktop-name', hd)),
                srName: part('.header-desktop-context .sr-only'),
                tagline: part('.header-desktop-tagline'),
                nav: part('.header-desktop-nav-main'),
                navItems: qa('.header-desktop-nav-main a, .header-desktop-nav-main button', hd).filter(vis).map((a) => ({text: txt(a), tag: a.tagName, href: a.getAttribute('href'), box: box(a), color: cs(a).color})),
                pubids: part('.header-desktop-pubids'),
                pubidItems: qa('.header-desktop-pubid', hd).map((p) => txt(p)),
                utility: part('.header-utility-menu'),
                boxedLine: part('.header-desktop-boxed-line'),
                above: imgs(q('.header-desktop-above', hd)),
                behind: imgs(q('.header-desktop-behind', hd)),
                below: imgs(q('.header-desktop-below', hd)),
                rows: qa('.header-desktop-row', hd).filter(vis).map((r) => ({box: box(r), text: txt(r) ? txt(r).slice(0, 200) : ''})),
                allImgs: imgs(hd),
            } : null,
            mobile: hm ? {visible: vis(hm), box: box(hm), text: txt(hm) ? txt(hm).slice(0, 300) : null, button: (() => { const b = q('.header-mobile-button', hm); return b ? {visible: vis(b), id: b.id || null, srText: b.textContent.replace(/\s+/g, ' ').trim(), aria: b.getAttribute('aria-label'), expanded: b.getAttribute('aria-expanded')} : null; })(), logo: imgs(q('.header-mobile-context', hm)), h1: qa('h1', hm).map((h) => h.textContent.trim())} : null,
            homepageImageElsewhere: qa('img').filter((i) => !(hd && hd.contains(i)) && /homepageImage/.test(i.getAttribute('src') || '')).map((i) => ({inside: (i.closest('section, div[class]') || {}).className, alt: i.getAttribute('alt'), box: box(i)})),
            footer: ft ? {
                box: box(ft),
                inner: box(q('.footer-inner', ft)),
                colour: colour(ft),
                text: txt(ft).slice(0, 1500),
                name: txt(q('.footer-name', ft)),
                description: (() => { const d = q('.footer-description', ft); return d ? {text: txt(d).slice(0, 400), box: box(d), scrollH: d.scrollHeight, clientH: d.clientHeight, attrs: [...d.attributes].map((a) => `${a.name}=${a.value}`).join(' ')} : null; })(),
                reveal: qa('.footer-block-masthead button, [data-reveal] ~ button, .reveal-button, button', ft).filter(vis).map((b) => ({text: txt(b), aria: b.getAttribute('aria-expanded')})),
                metadata: qa('.footer-metadata-item', ft).map((m) => txt(m)),
                policy: qa('.footer-links a', ft).map((a) => ({text: txt(a), href: a.getAttribute('href')})),
                policyMenuHtml: (() => { const n = q('.footer-links', ft); return n ? n.innerHTML.replace(/\s+/g, ' ').trim().slice(0, 300) : null; })(),
                menus: qa('.footer-block-menu', ft).map((n) => ({label: n.getAttribute('aria-label'), links: qa('a', n).map((a) => txt(a) || a.textContent.trim())})),
                sidebar: (() => { const s = q('.footer-sidebar', ft); return s ? {text: txt(s).slice(0, 300), box: box(s)} : null; })(),
                btm: (() => { const b = q('.footer-btm', ft); return b ? {text: txt(b), links: qa('a', b).map((a) => ({text: txt(a) || a.textContent.trim(), href: a.getAttribute('href')}))} : null; })(),
                kids: footerKids,
            } : null,
            defaultFooter: txt(q('.pkp_structure_footer')),
            aboutSystemLinks: qa('a[href*="aboutThisPublishingSystem"]').map((a) => ({text: txt(a), href: a.getAttribute('href')})),
            cssVars: (() => { const b = cs(document.body); const out = {}; for (const v of ['--color-primary', '--color-accent', '--color-background', '--color-text', '--color-link', '--color-header-background', '--color-header-text', '--color-button-background', '--color-button-text', '--color-block-background', '--color-block-text', '--color-footer-background', '--color-footer-text', '--color-primary-text', '--color-accent-text']) out[v] = b.getPropertyValue(v).trim(); return out; })(),
            inlineBodyStyle: qa('style').map((s) => s.textContent).filter((t) => /--color/.test(t)).map((t) => t.replace(/\s+/g, ' ').slice(0, 1200)),
            bodyColour: {bg: cs(document.body).backgroundColor, color: cs(document.body).color, font: cs(document.body).fontFamily},
            h1Font: q('h1') ? cs(q('h1')).fontFamily : null,
            buttonFont: q('button') ? cs(q('button')).fontFamily : null,
            loadedFonts: [...new Set([...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family))],
            fontLinks: qa('link[href*="font"], link[href*="Noto"], style').map((l) => (l.getAttribute && l.getAttribute('href')) || (l.textContent.match(/font-family:[^;]+/g) || []).slice(0, 3).join(',')).filter(Boolean).slice(0, 10),
            main: (() => { const m = q('main'); return m ? {box: box(m), text: txt(m).slice(0, 600)} : null; })(),
            h1: qa('h1').map((h) => ({text: h.textContent.replace(/\s+/g, ' ').trim().slice(0, 120), visible: vis(h)})),
        };
    });
}

/** Open an address as the page's user and read the frame; record and shoot it. */
async function visit(page, url, name, extra = {}) {
    const r = await page.goto(url).catch((e) => ({status: () => `failed ${flat(e.message, 80)}`}));
    await idle(page);
    await page.evaluate(() => document.fonts && document.fonts.ready).catch(() => {});
    await sleep(300);
    const f = await frame(page).catch((e) => ({error: flat(e.message, 300)}));
    await snap(page, name, {status: r && typeof r.status === 'function' ? r.status() : null, frame: f, ...extra});
    return {status: r && typeof r.status === 'function' ? r.status() : null, ...f};
}

/** Upload an image into a Setup tab image field ("Logo", "Homepage Image") when it has none, and fill its "Alternate text". */
async function uploadImage(page, panel, idPart, file, alt, fieldRe) {
    const o = {};
    const inp = page.locator(`input[type=file][id*="${idPart}"]`).first();
    if (await inp.count()) {
        const up = page.waitForResponse((r) => /temporaryFiles/.test(r.url()) && r.request().method() === 'POST', {timeout: T}).catch(() => null);
        await inp.setInputFiles(file);
        const r = await up; await idle(page); await sleep(800);
        o.status = r ? r.status() : null;
    } else o.status = 'no file input (an image is already set)';
    if (alt) {
        // the "Alternate text" boxes stand in the order of the image fields (Logo, then Homepage Image)
        const boxes = panel.getByRole('textbox', {name: 'Alternate text'});
        o.altBoxes = await boxes.count();
        const altBox = typeof fieldRe === 'number' ? boxes.nth(fieldRe) : boxes.last();
        if (await altBox.count()) { await altBox.fill(alt); o.altFilled = true; }
    }
    return o;
}

module.exports = {T, sleep, flat, rel, ctxUrl, snap, openTab, themePanel, fieldByLabel, formFields, brief, saveForm, themeSelect, chooseTheme, GRID, openPlugins, themeRows, rowLoc, pressBox, frame, visit, uploadImage};
