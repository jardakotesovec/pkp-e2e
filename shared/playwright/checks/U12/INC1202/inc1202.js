// U12 claim check, housekeeping chunk INC1202 (2026-12-02): incidentals row
// "U12 Announcements | An announcement's page with a `&` in its title". Reads
// how an announcement's title prints on the public pages at both ends of the
// axis: a title with no character HTML escapes ("Plain notice") and titles
// with `&`, `<`, `>`, a double and a single quote. Spec:
// docs/specs/U12-announcements.md Rule 10 (an announcement's page: breadcrumb,
// heading, browser title, date, image, text, controls, the expired / unknown /
// other journal's addresses), Rule 9 (the list's title link and "Read More")
// and Rule 11 (the home page block's titles).
//
// Seeds its own scratch contexts per run (tag prefix u12i1202): A with
// announcements on, "Display on Homepage" 5, a manager and a reader, three
// seeded announcements (plain; `<`/quotes/`&` with an empty full text; an
// expired one); B with one announcement (the other journal's address). Then
// the manager adds "Call for papers & reviewers" with a picture by hand on the
// Announcements page (the screen's own save path), reads the row at once and
// after a reload, and leaves an Add panel with an unsaved title by address.
// The visitor (signed out), the reader and the manager then read the home
// page, the Announcements page and each announcement's page; the visitor
// presses each title link and each "Read More". Every screen is recorded with
// screen() before it is read; facts go to inc1202-facts. Nothing is read from
// another script or file; no other script or env part is needed.
//
// Run twice on the slot's campaign fleet (.reports/U12/fleet.json), main,
// under the slot's app-checkout lock:
//   bin/app-lock.sh shared ojs,omp,ops -- env PROBE_FEATURE=U12 PROBE_AGENT=ccinc1202 \
//       PROBE_RUN=r1 PROBE_NOTES_FEATURE=U12 node bin/probe.js all shared/playwright/checks/U12/INC1202/inc1202.js
//   (then PROBE_RUN=r2). Outputs: .reports/U12/ccinc1202/.
const path = require('path');
const zlib = require('zlib');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, sql} =
    require('../../../probe');

const T = 30_000;
const RUN = process.env.PROBE_RUN || 'r1';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim());
const PO = () => require(path.join(__dirname, '../../../../../apps/ojs/playwright/pages/AnnouncementsPages.js'));

const PLAIN = 'Plain notice';
const AMP = 'Call for papers & reviewers';
const MIXED = `Deadline <June> "final" & 'firm'`;
const EXPIRED = 'Expired call';
const OTHER = 'Other journal notice';

function isoDate(offsetDays = 0) {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() + offsetDays);
    return d.toISOString().slice(0, 10);
}
function account(t, suffix, givenName, familyName, role) {
    return {username: `${t}${suffix}`, givenName, familyName, email: `${t}${suffix}@mail.test`, roles: [role]};
}
function crc32(buf) {
    const table = crc32.t || (crc32.t = Array.from({length: 256}, (_, n) => {
        let c = n;
        for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        return c >>> 0;
    }));
    let crc = 0xffffffff;
    for (const b of buf) crc = table[(crc ^ b) & 0xff] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
}
function png(w, h) {
    const chunk = (type, data) => {
        const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
        const td = Buffer.concat([Buffer.from(type), data]);
        const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
        return Buffer.concat([len, td, crc]);
    };
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
    const raw = Buffer.alloc((w * 3 + 1) * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w * 3; x++) raw[y * (w * 3 + 1) + 1 + x] = (x * 5 + y * 3) & 0xff;
    return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

// ---- reads (DOM reads of what the page already shows; no requests) ----------
async function readView(page) {
    return page.evaluate(() => {
        const c = document.querySelector('.page_announcement');
        const art = c && c.querySelector('article.obj_announcement_full');
        const cur = c && c.querySelector('.cmp_breadcrumbs_announcement li.current [aria-current]');
        const crumbs = c ? [...c.querySelectorAll('.cmp_breadcrumbs li')].map((li) => li.innerText.replace(/\s+/g, ' ').trim()) : null;
        const order = art ? [...art.children].map((e) => e.tagName.toLowerCase() + (e.className ? '.' + e.className : '')) : null;
        return {
            url: location.href,
            documentTitle: document.title,
            isAnnouncementPage: !!c,
            isListPage: !!document.querySelector('.page_announcements'),
            breadcrumbs: crumbs,
            breadcrumbCurrentText: cur ? cur.innerText : null,
            breadcrumbCurrentHTML: cur ? cur.innerHTML.trim() : null,
            headingText: art && art.querySelector('h1') ? art.querySelector('h1').innerText : null,
            headingHTML: art && art.querySelector('h1') ? art.querySelector('h1').innerHTML.trim() : null,
            date: art && art.querySelector('.date') ? art.querySelector('.date').innerText.trim() : null,
            image: art && art.querySelector('img') ? {src: art.querySelector('img').getAttribute('src'), alt: art.querySelector('img').getAttribute('alt'), loaded: art.querySelector('img').naturalWidth > 0} : null,
            articleOrder: order,
            description: art && art.querySelector('.description') ? art.querySelector('.description').innerText.trim() : null,
            containerLinks: c ? [...c.querySelectorAll('a')].map((a) => ({text: a.innerText.replace(/\s+/g, ' ').trim(), href: a.getAttribute('href')})) : null,
            containerControls: c ? c.querySelectorAll('button, input, select, textarea, form').length : null,
            editLink: document.querySelectorAll('a.cmp_edit_link').length,
            elementsFromTitle: art && art.querySelector('h1') ? art.querySelector('h1').children.length : null,
        };
    });
}
async function readList(page) {
    return page.evaluate(() => {
        const c = document.querySelector('.page_announcements');
        const arts = c ? [...c.querySelectorAll('ul.cmp_announcements > li > article')] : [];
        return {
            url: location.href,
            documentTitle: document.title,
            heading: c && c.querySelector('h1') ? c.querySelector('h1').innerText.trim() : null,
            breadcrumbs: c ? [...c.querySelectorAll('.cmp_breadcrumbs li')].map((li) => li.innerText.replace(/\s+/g, ' ').trim()) : null,
            editLink: c ? c.querySelectorAll('a.cmp_edit_link').length : null,
            summaries: arts.map((a) => {
                const t = a.querySelector('h2 a');
                const sr = a.querySelector('a.read_more .pkp_screen_reader');
                return {
                    titleText: t ? t.innerText.trim() : null,
                    titleHTML: t ? t.innerHTML.trim() : null,
                    titleHref: t ? t.getAttribute('href') : null,
                    titleChildElements: t ? t.children.length : null,
                    date: a.querySelector('.date') ? a.querySelector('.date').innerText.trim() : null,
                    summary: a.querySelector('.summary') ? a.querySelector('.summary').innerText.replace(/\s+/g, ' ').trim() : null,
                    readMoreScreenReader: sr ? sr.innerText.trim() : null,
                    readMoreScreenReaderHTML: sr ? sr.innerHTML.trim() : null,
                    image: !!a.querySelector('img'),
                };
            }),
        };
    });
}
async function readHome(page) {
    return page.evaluate(() => {
        const s = document.querySelector('section.cmp_announcements');
        const skip = [...document.querySelectorAll('.cmp_skip_to_content a, nav a[href*="homepageAnnouncements"]')].map((a) => a.innerText.trim());
        if (!s) return {url: location.href, documentTitle: document.title, block: false, skip};
        const h3 = s.querySelector('h3 a');
        const sr = s.querySelector('a.read_more .pkp_screen_reader');
        return {
            url: location.href,
            documentTitle: document.title,
            block: true,
            skip,
            heading: s.querySelector('h2') ? s.querySelector('h2').innerText.trim() : null,
            firstTitleText: h3 ? h3.innerText.trim() : null,
            firstTitleHTML: h3 ? h3.innerHTML.trim() : null,
            firstReadMoreScreenReader: sr ? sr.innerText.trim() : null,
            rest: [...s.querySelectorAll('h4 a')].map((a) => ({text: a.innerText.trim(), html: a.innerHTML.trim(), href: a.getAttribute('href')})),
        };
    });
}

forEachApp(async (app) => {
    const P = PO();
    const facts = {app: app.name, run: RUN};
    let n = 0;
    const F = (k, v) => {
        facts[k] = v;
        console.log(`[inc1202 ${RUN} ${app.name}] ${k}: ${JSON.stringify(v).slice(0, 400)}`);
    };
    const snap = async (page, name) => {
        const s = await screen(page).catch((e) => ({error: String(e).slice(0, 200)}));
        const label = `inc1202-${String(++n).padStart(2, '0')}-${name}`;
        record(label, s);
        await shot(page, label).catch(() => {});
        return {label, notices: s && s.notices};
    };
    const step = async (k, fn) => {
        try {
            const v = await fn();
            if (v !== undefined) F(k, v);
        } catch (e) {
            F(k, {error: String(e && e.message ? e.message : e).split('\n').slice(0, 3).join(' | ').slice(0, 400)});
        }
    };

    // ---- seed ----------------------------------------------------------------
    const t = tag('u12i1202');
    const created = await app.api.createContext({
        tag: t,
        enableAnnouncements: true,
        numAnnouncementsHomepage: 5,
        users: [account(t, 'mg', 'Mira', 'Manager', 'manager'), account(t, 'rd', 'Rita', 'Reader', 'reader')],
        announcements: [
            {title: PLAIN, descriptionShort: '<p>Plain short text.</p>', description: '<p>Plain full text.</p>'},
            {title: MIXED, descriptionShort: '<p>Mixed short text.</p>'},
            {title: EXPIRED, descriptionShort: '<p>Expired short.</p>', dateExpire: isoDate(-3)},
        ],
    });
    const createdB = await app.api.createContext({
        tag: `${t}b`,
        enableAnnouncements: true,
        announcements: [{title: OTHER, descriptionShort: '<p>Elsewhere.</p>'}],
    });
    const idOf = (ctx, title) => (ctx.announcements || []).find((a) => (typeof a.title === 'string' ? a.title : a.title && a.title.en) === title)?.id;
    const ids = {[PLAIN]: idOf(created, PLAIN), [MIXED]: idOf(created, MIXED), [EXPIRED]: idOf(created, EXPIRED), [OTHER]: idOf(createdB, OTHER)};
    F('context', {tag: t, id: created.contextId, b: `${t}b`, bId: createdB.contextId, ids});
    note(`ccinc1202 ${RUN} [${app.name}]: scratch A ${t} (id ${created.contextId}; on, count 5, mg/rd, ids ${JSON.stringify(ids)}); B ${t}b (id ${createdB.contextId})`);

    const M = await launch(app);
    const V = await launch(app);
    const page = M.page;
    const visitor = V.page;
    const dialogs = [];
    for (const pg of [page, visitor]) {
        pg.on('dialog', async (d) => {
            dialogs.push({type: d.type(), message: d.message(), url: pg.url()});
            await d.accept().catch(() => {});
        });
    }
    try {
        // ---- the manager adds the `&` title by hand, with a picture ----------
        await signIn(page, `${t}mg`);
        const admin = new P.AnnouncementsPage(page, t);
        const list = admin.list();
        await step('add', async () => {
            await admin.goto();
            await idle(page);
            await snap(page, 'mgr-list-before');
            const panel = await list.openAdd();
            await panel.titleInput().fill(AMP);
            await panel.typeShortDescription('Deadline 1 June & more.');
            await panel.typeAnnouncement('Full text of the call.');
            await panel.dropImage({name: 'call.png', mimeType: 'image/png', buffer: png(40, 30)});
            await panel.altTextInput().fill('A call picture');
            await sleep(1100); // the by-hand add lands in a later second than the seed
            const id = await panel.save();
            ids[AMP] = id;
            await snap(page, 'mgr-list-after-save');
            const rowsNow = (await list.rowTitles()).map(flat);
            await page.reload();
            await idle(page);
            await snap(page, 'mgr-list-after-reload');
            const rowsReload = (await list.rowTitles()).map(flat);
            return {id, rowsNow, rowsReload};
        });
        await step('stored', async () => sql(app, `select a.announcement_id, s.setting_value from announcements a join announcement_settings s on s.announcement_id = a.announcement_id and s.setting_name = 'title' where a.assoc_id = ${created.contextId} order by a.announcement_id`).split('\n'));

        // ---- the Announcements page's tabs left with an unsaved Add panel -----
        await step('leaveUnsaved', async () => {
            await admin.goto();
            await idle(page);
            const panel = await list.openAdd();
            await panel.titleInput().fill('Unsaved & typed');
            const before = dialogs.length;
            await page.goto(app.url(`/index.php/${t}/announcement`));
            await idle(page);
            await sleep(2000);
            await snap(page, 'mgr-left-unsaved');
            await admin.goto();
            await idle(page);
            const s = await snap(page, 'mgr-list-after-leave');
            return {dialogs: dialogs.slice(before), rows: (await list.rowTitles()).map(flat), notices: s.notices};
        });

        // ---- the visitor: home, list, title links, Read More, each page ------
        await step('visitorHome', async () => {
            await visitor.goto(app.url(`/index.php/${t}`));
            await idle(visitor);
            await snap(visitor, 'visitor-home');
            return readHome(visitor);
        });
        await step('visitorList', async () => {
            await visitor.goto(app.url(`/index.php/${t}/announcement`));
            await idle(visitor);
            await snap(visitor, 'visitor-list');
            return readList(visitor);
        });
        for (const title of [AMP, PLAIN, MIXED]) {
            const id = ids[title];
            const key = title === AMP ? 'amp' : title === PLAIN ? 'plain' : 'mixed';
            await step(`visitorTitleLink-${key}`, async () => {
                await visitor.goto(app.url(`/index.php/${t}/announcement`));
                await idle(visitor);
                const link = visitor.locator(`.page_announcements ul.cmp_announcements article h2 a[href$="/announcement/view/${id}"]`);
                if (key === 'amp') await loc(visitor, 'Announcements page: a summary\'s title link (h2 a by its address)', link);
                await link.click();
                await idle(visitor);
                const s = await snap(visitor, `visitor-view-${key}-by-title`);
                return {...(await readView(visitor)), notices: s.notices};
            });
            await step(`visitorReadMore-${key}`, async () => {
                await visitor.goto(app.url(`/index.php/${t}/announcement`));
                await idle(visitor);
                const rm = visitor.locator(`.page_announcements ul.cmp_announcements article:has(h2 a[href$="/announcement/view/${id}"]) a.read_more`);
                await rm.click();
                await idle(visitor);
                await snap(visitor, `visitor-view-${key}-by-readmore`);
                const v = await readView(visitor);
                return {url: v.url, breadcrumbCurrentText: v.breadcrumbCurrentText, headingText: v.headingText};
            });
        }
        await step('visitorRawBreadcrumbAmp', async () => {
            await visitor.goto(app.url(`/index.php/${t}/announcement/view/${ids[AMP]}`));
            await idle(visitor);
            await snap(visitor, 'visitor-view-amp-source');
            const html = await visitor.content();
            const m = html.match(/<li class="current">[\s\S]*?<\/li>/);
            const tt = html.match(/<title>[\s\S]*?<\/title>/);
            const h1 = html.match(/<h1>[\s\S]*?<\/h1>/);
            return {breadcrumbLi: m && flat(m[0]), title: tt && flat(tt[0]), h1: h1 && flat(h1[0])};
        });
        await step('visitorRawBreadcrumbMixed', async () => {
            await visitor.goto(app.url(`/index.php/${t}/announcement/view/${ids[MIXED]}`));
            await idle(visitor);
            await snap(visitor, 'visitor-view-mixed-source');
            const html = await visitor.content();
            const m = html.match(/<li class="current">[\s\S]*?<\/li>/);
            const tt = html.match(/<title>[\s\S]*?<\/title>/);
            return {breadcrumbLi: m && flat(m[0]), title: tt && flat(tt[0])};
        });
        await step('visitorOtherPagesTitle', async () => {
            await visitor.goto(app.url(`/index.php/${t}/about`));
            await idle(visitor);
            await snap(visitor, 'visitor-about');
            return {about: await visitor.title()};
        });
        for (const [key, idv] of [['expired', ids[EXPIRED]], ['unknown', 999999], ['otherJournal', ids[OTHER]]]) {
            await step(`visitorAddress-${key}`, async () => {
                const resp = await visitor.goto(app.url(`/index.php/${t}/announcement/view/${idv}`));
                await idle(visitor);
                await sleep(500);
                const s = await snap(visitor, `visitor-address-${key}`);
                const v = await readList(visitor);
                return {status: resp && resp.status(), url: v.url, heading: v.heading, titles: v.summaries.map((x) => x.titleText), notices: s.notices, messages: await visitor.locator('.pkp_notification, .cmp_notification, [role="alert"]').count()};
            });
        }

        // ---- the reader and the manager on the same pages --------------------
        for (const [who, pg] of [['reader', visitor], ['manager', page]]) {
            if (who === 'reader') await signIn(pg, `${t}rd`);
            await step(`${who}Home`, async () => {
                await pg.goto(app.url(`/index.php/${t}`));
                await idle(pg);
                await snap(pg, `${who}-home`);
                return readHome(pg);
            });
            await step(`${who}List`, async () => {
                await pg.goto(app.url(`/index.php/${t}/announcement`));
                await idle(pg);
                await snap(pg, `${who}-list`);
                const l = await readList(pg);
                return {editLink: l.editLink, titles: l.summaries.map((x) => x.titleText), readMore: l.summaries.map((x) => x.readMoreScreenReader)};
            });
            for (const title of [AMP, PLAIN, MIXED]) {
                const key = title === AMP ? 'amp' : title === PLAIN ? 'plain' : 'mixed';
                await step(`${who}View-${key}`, async () => {
                    await pg.goto(app.url(`/index.php/${t}/announcement/view/${ids[title]}`));
                    await idle(pg);
                    await snap(pg, `${who}-view-${key}`);
                    const v = await readView(pg);
                    return {breadcrumbCurrentText: v.breadcrumbCurrentText, headingText: v.headingText, documentTitle: v.documentTitle, editLink: v.editLink, containerLinks: v.containerLinks.length, containerControls: v.containerControls};
                });
            }
        }
        await step('signOut', async () => { await signOut(visitor); return 'ok'; });
    } catch (e) {
        F('threw', String(e && e.stack ? e.stack : e).slice(0, 600));
    } finally {
        F('ids', ids);
        F('dialogs', dialogs);
        record('inc1202-facts', facts);
        await M.close().catch(() => {});
        await V.close().catch(() => {});
    }
});
