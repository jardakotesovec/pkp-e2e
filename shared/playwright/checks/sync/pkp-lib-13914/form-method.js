// PR review check — pkp/pkp-lib#13914 (pkp-lib#13921 + ojs#6142, omp#2601, ops#1535 on stable-3_5_0;
// pkp-lib#13920 on 3.4, #13919 on 3.3, read in code): `<form type="post">` → `<form method="POST">` on
// Administration's four action forms and the profile's "Delete" (picture) form. Drives the 3.5 line's fleet
// (or `main`'s without PKP_E2E_LINE, where the forms are POST already since pkp-lib#12338):
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=pr13914 PROBE_AGENT=<id> PROBE_RUN=<pr|base> \
//     node bin/probe.js all shared/playwright/checks/sync/pkp-lib-13914/form-method.js
//
// Legs, each recording the request the button sends (its method and address), the answer and where the
// browser lands:
//   form markup  the five forms' method/action as the browser parses them (Vue-mounted panels included)
//   cancel       "Delete Template Cache" with the browser's confirm() dismissed: no request leaves
//   template     "Delete Template Cache": the compiled templates present before are gone after
//   data         "Delete Data Caches": the redirect back to Administration
//   tasklogs     "Delete Task Logs": a planted log file under files_dir/scheduledTaskLogs is gone
//   picture      the admin's public profile: a picture uploaded, then its "Delete"; the picture is gone
//                from the user's data and from public/site, and the page lands back on the profile
//                (3.5 and 3.4; on 3.3 "Delete" is a plain link the PR does not touch, and the leg ends in
//                `pictureError`)
//   expire       "Expire User Sessions": a second session (another browser) ends too; the admin lands on Login
// No assertions: facts per leg go to result-<app>.json.
const {forEachApp, launch, signIn, record, sql} = require('../../../probe');
const fs = require('fs');
const path = require('path');

const PNG = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64',
);

const files = (dir) => {
    const out = {};
    const walk = (d) => {
        for (const e of fs.existsSync(d) ? fs.readdirSync(d, {withFileTypes: true}) : []) {
            const p = path.join(d, e.name);
            if (e.isDirectory()) walk(p);
            else out[p] = fs.statSync(p).mtimeMs;
        }
    };
    walk(dir);
    return out;
};

const configValue = (app, key) => {
    const text = fs.readFileSync(app.configFile, 'utf8');
    return (text.match(new RegExp(`^${key}\\s*=\\s*"?([^"\\n]+?)"?\\s*$`, 'm')) || [])[1];
};

// Press a form button on Administration, accepting (or dismissing) the browser's confirm().
async function press(page, label, {accept = true} = {}) {
    const sent = [];
    const onRequest = (r) => {
        if (r.isNavigationRequest() && r.frame() === page.mainFrame()) {
            sent.push({method: r.method(), url: r.url()});
        }
    };
    page.on('request', onRequest);
    let dialog = null;
    const more = [];
    // The first dialog is the button's confirm(); any later one is recorded and accepted.
    const onDialog = async (d) => {
        if (dialog === null) {
            dialog = d.message();
            await (accept ? d.accept() : d.dismiss()).catch(() => {});
        } else {
            more.push(`${d.type()}: ${d.message()}`);
            await d.accept().catch(() => {});
        }
    };
    page.on('dialog', onDialog);
    // An Administration action by its form's operation (the labels differ by branch: "Delete …" on 3.5 and 3.4,
    // "Clear …" on 3.3); anything else by its label.
    const button = /^[a-z][A-Za-z]+$/.test(label)
        ? page.locator(`form[action$="/${label}"] button`)
        : page.getByRole('button', {name: label, exact: true});
    if (accept) {
        await Promise.all([page.waitForURL((u) => true, {waitUntil: 'load'}).catch(() => {}), button.click()]);
        await page.waitForLoadState('load');
    } else {
        await button.click();
        await page.waitForTimeout(1500);
    }
    page.off('request', onRequest);
    page.off('dialog', onDialog);
    return {
        dialog,
        ...(more.length ? {moreDialogs: more} : {}),
        sent: sent.map((s) => ({
            method: s.method,
            path: new URL(s.url).pathname,
        })),
        landed: new URL(page.url()).pathname,
        heading: (await page.locator('h1').first().innerText().catch(() => '')).trim(),
    };
}

forEachApp(async (app) => {
    const out = {};
    const {browser, page} = await launch(app);
    let other = null;
    const adminUrl = '/index.php/index/admin';
    try {
        await signIn(page, 'admin', {remember: false});
        await page.goto(adminUrl);
        out.formMarkup = await page.evaluate(() =>
            [...document.querySelectorAll('form')]
                .filter((f) => /expireSessions|clearDataCache|clearTemplateCache|clearScheduledTaskLogFiles/.test(f.action))
                .map((f) => ({op: f.action.split('/').pop(), method: f.method, typeAttr: f.getAttribute('type')})),
        );

        out.cancel = await press(page, 'clearTemplateCache', {accept: false});

        const compileDir = path.join(app.root, 'cache', 't_compile');
        const before = files(compileDir);
        const startedAt = Date.now();
        out.template = await press(page, 'clearTemplateCache');
        const after = files(compileDir);
        out.template.compiledBefore = Object.keys(before).length;
        out.template.oldStillThere = Object.keys(after).filter((p) => before[p] && after[p] < startedAt).length;

        out.data = await press(page, 'clearDataCache');

        const filesDir = configValue(app, 'files_dir');
        const logDir = path.join(filesDir, 'scheduledTaskLogs');
        fs.mkdirSync(logDir, {recursive: true});
        const planted = path.join(logDir, 'e2e-probe-13914.log');
        fs.writeFileSync(planted, 'probe\n');
        out.tasklogs = await press(page, 'clearScheduledTaskLogFiles');
        out.tasklogs.plantedGone = !fs.existsSync(planted);

        // The public profile's picture: uploaded through the page's own uploader, then "Delete". On a fleet
        // with no journal (3.4's and 3.3's are install-only) the site's own profile page.
        let ctx = app.contextPath;
        const profile = await page.goto(`/index.php/${ctx}/user/profile`);
        if (profile.status() === 404) {
            ctx = 'index';
            await page.goto(`/index.php/${ctx}/user/profile`);
        }
        out.profileContext = ctx;
        try {
            await page.getByRole('tab', {name: 'Public'}).click().catch(async () => page.getByRole('link', {name: 'Public'}).click());
            const pngPath = path.join(require('os').tmpdir(), 'e2e-probe-13914.png');
            fs.writeFileSync(pngPath, PNG);
            const fileInput = page.locator('#publicProfileForm input[type=file]').first();
            await fileInput.waitFor({state: 'attached', timeout: 15000});
            await Promise.all([page.waitForURL(/profile/, {waitUntil: 'load', timeout: 30000}).catch(() => {}), fileInput.setInputFiles(pngPath)]);
            await page.waitForTimeout(3000);
            await page.reload();
            await page.getByRole('tab', {name: 'Public'}).click().catch(() => {});
            const userId = sql(app, "SELECT user_id FROM users WHERE username = 'admin'").trim();
            const imageSetting = () =>
                sql(app, `SELECT setting_value FROM user_settings WHERE user_id = ${userId} AND setting_name = 'profileImage'`).trim();
            const publicDir = configValue(app, 'public_files_dir');
            const stored = imageSetting();
            const upload = (stored.match(/"uploadName":"([^"]+)"/) || [])[1];
            out.picture = {storedBefore: !!stored, fileBefore: !!(upload && fs.existsSync(path.resolve(app.root, publicDir, 'site', upload)))};

            const deleteForm = page.locator('#deleteProfileImageForm');
            out.picture.form = await deleteForm.evaluate((f) => ({method: f.method, typeAttr: f.getAttribute('type')})).catch(() => null);
            out.picture.press = await press(page, 'Delete');
            out.picture.storedAfter = !!imageSetting();
            out.picture.fileAfter = !!(upload && fs.existsSync(path.resolve(app.root, publicDir, 'site', upload)));
            out.picture.landedHash = new URL(page.url()).hash;
        } catch (error) {
            out.pictureError = String(error.message).split('\n')[0];
        }

        // expire: a second browser, its own session of the same administrator (no roster on 3.4's and 3.3's fleets).
        other = await launch(app);
        await signIn(other.page, 'admin', {remember: false});
        await other.page.goto(adminUrl);
        const otherBefore = new URL(other.page.url()).pathname;
        await page.goto(adminUrl);
        out.expire = await press(page, 'expireSessions');
        await other.page.goto(adminUrl);
        out.expire.otherBefore = otherBefore;
        out.expire.otherAfter = new URL(other.page.url()).pathname;
    } finally {
        record('form-method', out);
        if (other) await other.browser.close();
        await browser.close();
    }
    return out;
});
