// Shared helpers for rr1202b (pkp-lib#13933 round 2, stable-3_4_0, dataset fleet 5).
const path = require('path');
const fs = require('fs');
const {chromium} = require(path.join('/home/e2e/pkp-e2e/node_modules/@playwright/test'));
const fleet = JSON.parse(fs.readFileSync('/home/e2e/pkp-e2e/.reports/rr34/fleet.json', 'utf8'));
const ASSETS = path.resolve(__dirname, '../assets');
const OUT = path.resolve(__dirname, '..');
const BASE_BUILD = {
	ojs: path.join(ASSETS, 'ojs-synthbase.build.js'), // head build with the PR's three compiled changes undone
	omp: '/tmp/s0-13933/base-build/omp-stable-3_4_0.build.js',
	ops: '/tmp/s0-13933/base-build/ops-stable-3_4_0.build.js',
};
function appUrl(app) {
	return fleet.apps[app].probeURL;
}
// variant: 'head' | 'base' | 'synthbase' (synthetic base build.js for omp/ops, to validate the OJS one)
async function newContext(browser, app, variant) {
	const ctx = await browser.newContext({viewport: {width: 1400, height: 1000}});
	if (variant !== 'head') {
		await ctx.route(/\/js\/pkp\.min\.js(\?.*)?$/, (r) => r.fulfill({status: 200, contentType: 'application/javascript',
			body: fs.readFileSync(path.join(ASSETS, `${app}-base.pkp.min.js`))}));
		const b = variant === 'synthbase' ? path.join(ASSETS, `${app}-synthbase.build.js`) : BASE_BUILD[app];
		await ctx.route(/\/js\/build\.js(\?.*)?$/, (r) => r.fulfill({status: 200, contentType: 'application/javascript',
			body: fs.readFileSync(b)}));
	}
	return ctx;
}
async function login(page, app, user, pass) {
	await page.goto(`${appUrl(app)}/index.php/publicknowledge/login`);
	await page.fill('#username', user);
	await page.fill('#password', pass || (user === 'admin' ? 'admin' : user + user));
	await Promise.all([page.waitForLoadState('load'), page.click('button.submit, button[type=submit]')]);
}
function consoleLog(page, sink) {
	page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') sink.push(`${m.type()}: ${m.text()}`.slice(0, 400)); });
	page.on('pageerror', (e) => sink.push(`pageerror: ${String(e).slice(0, 400)}`));
}
async function idle(page) {
	await page.waitForLoadState('networkidle').catch(() => {});
	await page.waitForFunction(() => !window.jQuery || jQuery.active === 0, null, {timeout: 15000}).catch(() => {});
}
module.exports = {chromium, fleet, ASSETS, OUT, appUrl, newContext, login, consoleLog, idle};
