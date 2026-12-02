// rr1202c S1: a stored e-mail signature holding an unbalanced </div>, Settings › Workflow › Emails,
// "Save" without editing; base bundles (request interception) vs head bundles. The stored value
// is put in place with SQL (as an older version, an import or the contexts API would leave it).
// Run: PKP_E2E_LINE=stable-3_3_0 PROBE_FEATURE=rr33 PROBE_AGENT=rr1202c node bin/probe.js all <this>
const fs = require('fs');
const path = require('path');
const {execFileSync} = require('child_process');
const {chromium} = require('@playwright/test');
const {forEachApp, signIn, sql} = require('../../../shared/playwright/probe');

const R = path.resolve(__dirname, '../../..');
const C = (app) => path.join(R, 'checkouts/stable-3_3_0', app);
const VALUE = '<p>Line one</p></div><p>Line two {$contextName}</p>';

forEachApp(async (app) => {
	const T = (sql(app, "select to_regclass('servers') is null") === 't' && app.name === 'ops') ? {table: 'journals', id: 'journal_id', settings: 'journal_settings'} : app.contextTables;
	const cid = sql(app, `select ${T.id} from ${T.table} where path='publicknowledge'`);
	const out = {};
	for (const mode of ['base', 'head']) {
		sql(app, `delete from ${T.settings} where ${T.id}=${cid} and setting_name='emailSignature'`);
		sql(app, `insert into ${T.settings} (${T.id}, locale, setting_name, setting_value) values (${cid}, '', 'emailSignature', '${VALUE}')`);
		const browser = await chromium.launch();
		const context = await browser.newContext({baseURL: app.baseURL});
		if (mode === 'base') {
			const min = execFileSync('git', ['-C', C(app.name), 'show', 'HEAD^:js/pkp.min.js']);
			const build = fs.readFileSync(app.name === 'ojs' ? '/tmp/rr1202c/ojs-base/js/build.js' : `/tmp/s0-13933/base-build/${app.name}-stable-3_3_0.build.js`);
			await context.route(/\/js\/pkp\.min\.js(\?.*)?$/, (r) => r.fulfill({status: 200, contentType: 'application/javascript', body: min}));
			await context.route(/\/js\/build\.js(\?.*)?$/, (r) => r.fulfill({status: 200, contentType: 'application/javascript', body: build}));
		}
		const page = await context.newPage();
		page.setDefaultTimeout(20000);
		console.log(app.name, mode, 'start', sql(app, `select setting_value from ${T.settings} where ${T.id}=${cid} and setting_name='emailSignature'`));
		await signIn(page, 'dbarnes', {password: 'dbarnesdbarnes', contextPath: 'publicknowledge'});
		await page.goto('/index.php/publicknowledge/management/settings/workflow');
		await page.locator('#emails-button, a:has-text("Emails")').first().click();
		await page.waitForFunction(() => window.tinymce && tinymce.editors.some((e) => e.inline && e.initialized && e.getBody() && e.getBody().offsetParent));
		await page.waitForTimeout(500);
		const id = await page.evaluate(() => tinymce.editors.find((e) => e.inline && e.getBody() && e.getBody().offsetParent).id);
		const form = page.locator(`form:has([id="${id}"])`);
		const shown = await page.evaluate((id) => tinymce.get(id).getContent(), id);
		await form.getByRole('button', {name: 'Save'}).click();
		await page.waitForTimeout(2000);
		out[mode] = {shownInEditor: shown, storedAfterSave: sql(app, `select setting_value from ${T.settings} where ${T.id}=${cid} and setting_name='emailSignature'`)};
		await browser.close();
	}
	fs.writeFileSync(path.join(__dirname, `s1-${app.name}${process.env.OUTTAG || ''}.json`), JSON.stringify(out, null, 1));
	console.log(app.name, JSON.stringify(out));
});
