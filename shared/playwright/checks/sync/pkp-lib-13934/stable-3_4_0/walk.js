// Part B: live differential walks, base vs head, on dataset fleet 5 (mutates the fleet; reset afterwards).
// Run: node walk.js <app> <variant> [surfaces=wf,profile,discussion,composer,reviewer]
const fs = require('fs');
const path = require('path');
const {chromium, appUrl, newContext, login, idle, consoleLog, OUT} = require('./lib');
const instrument = require('./instrument');
const [app, variant] = process.argv.slice(2, 4);
const surfaces = (process.argv[4] || 'wf,profile,discussion,composer,reviewer').split(',');
const SUB = {ojs: 4, omp: 1, ops: 1};
const DECISION_SUB = {ojs: 4, omp: 3};
const DECISION = {ojs: 3, omp: 1};
const REVIEW_SUB = {ojs: 2, omp: 2};
const RICH = '<p>Pasted <b>bold</b> and <i>italic</i> &amp; <a href="https://example.org/?a=1&amp;b=2">a link</a></p><ul><li>one</li><li>two</li></ul><table><tbody><tr><td>c1</td><td>c2</td></tr></tbody></table><p>srcdoc and data-mce-x in prose, {$recipientName}, 😀 مرحبا&nbsp;x</p>';
const sh = (cmd) => require('child_process').execSync(cmd, {env: {...process.env, PGPASSWORD: 'e2e'}}).toString().trim();
const db = (sql) => sh(`psql -h 127.0.0.1 -U e2e -d ${app}_test_3_4_ds5 -At -c ${JSON.stringify(sql)}`);
const out = path.join(OUT, `walk-${app}-${variant}.json`);
const rec = process.argv[4] && fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, 'utf8')) : {app, variant, surfaces: {}};

async function paste(page, edId, html) {
	// keyboard paste with a text/html clipboard; synthetic ClipboardEvent if the async clipboard is unavailable
	const ok = await page.evaluate(async (html) => {
		try {
			await navigator.clipboard.write([new ClipboardItem({'text/html': new Blob([html], {type: 'text/html'}),
				'text/plain': new Blob([html.replace(/<[^>]+>/g, '')], {type: 'text/plain'})})]);
			return true;
		} catch (e) { return false; }
	}, html);
	if (ok) {
		await page.keyboard.press('Control+V');
	} else {
		await page.evaluate(({edId, html}) => {
			const ed = tinymce.get(edId);
			const dt = new DataTransfer(); dt.setData('text/html', html); dt.setData('text/plain', html.replace(/<[^>]+>/g, ''));
			ed.getBody().dispatchEvent(new ClipboardEvent('paste', {clipboardData: dt, bubbles: true, cancelable: true}));
		}, {edId, html});
	}
	await page.waitForTimeout(400);
	return ok ? 'clipboard' : 'event';
}
async function exercise(page, edId, {oneLine = false} = {}) {
	const r = {steps: []};
	const frame = page.frameLocator(`iframe[id="${edId}_ifr"]`);
	await frame.locator('body').click();
	await page.keyboard.press('Control+A'); await page.keyboard.press('Delete');
	await page.keyboard.type('Typed text ');
	await page.keyboard.press('Control+B'); await page.keyboard.type('boldword'); await page.keyboard.press('Control+B');
	await page.keyboard.type(' end');
	await page.keyboard.press('Enter');
	await page.keyboard.type('after enter');
	r.afterEnter = await page.evaluate((id) => tinymce.get(id).getContent(), edId);
	r.paste = await paste(page, edId, RICH);
	r.afterPaste = await page.evaluate((id) => tinymce.get(id).getContent(), edId);
	// bold-into-bold paste
	await page.evaluate((id) => { const ed = tinymce.get(id); const b = ed.dom.select('strong,b')[0]; if (b) ed.selection.select(b, true); }, edId);
	await paste(page, edId, '<b>B2</b>');
	r.afterBoldPaste = await page.evaluate((id) => tinymce.get(id).getContent(), edId);
	// link dialog on the word "Typed"
	const linkBtn = page.locator('.tox-tbtn[aria-label="Insert/edit link"]:visible').first();
	if (!oneLine && await linkBtn.count()) {
		await page.evaluate((id) => { const ed = tinymce.get(id); const p = ed.getBody().firstChild; const rng = ed.dom.createRng();
			const t = p.firstChild && p.firstChild.nodeType === 3 ? p.firstChild : p; rng.setStart(t, 0); rng.setEnd(t, Math.min(5, (t.textContent || '').length)); ed.selection.setRng(rng); }, edId);
		await page.evaluate(() => { try { localStorage.removeItem('tinymce-url-history'); } catch (e) {} });
		await linkBtn.click();
		const dlg = page.locator('.tox-dialog');
		await dlg.locator('input').first().fill('https://example.org/l?x=1&y=2');
		await dlg.locator('button:has-text("Save")').click();
		r.steps.push('link');
	} else r.steps.push('no-link-button');
	const imgBtn = page.locator('.tox-tbtn[aria-label="Insert/edit image"]:visible').first();
	if (!oneLine && await imgBtn.count()) {
		await page.evaluate((id) => { const ed = tinymce.get(id); ed.selection.select(ed.getBody().lastChild, true); ed.selection.collapse(false); }, edId);
		await page.evaluate(() => { try { localStorage.removeItem('tinymce-url-history'); } catch (e) {} });
		await imgBtn.click();
		const dlg = page.locator('.tox-dialog');
		await dlg.locator('input').first().fill('https://example.org/i.png?w=1&h=2');
		const alt = dlg.locator('input').nth(1);
		if (await alt.count()) await alt.fill('alt "x" & y');
		await dlg.locator('button:has-text("Save")').click();
		r.steps.push('image');
	} else r.steps.push('no-image-button');
	await page.waitForTimeout(300);
	r.beforeUndo = await page.evaluate((id) => tinymce.get(id).getContent(), edId);
	await page.evaluate((id) => tinymce.get(id).focus(), edId);
	await page.keyboard.press('Control+Z');
	r.afterUndo = await page.evaluate((id) => tinymce.get(id).getContent(), edId);
	await page.keyboard.press('Control+Y');
	r.afterRedo = await page.evaluate((id) => tinymce.get(id).getContent(), edId);
	r.final = r.afterRedo;
	return r;
}
async function surface(name, fn, page) {
	try { rec.surfaces[name] = await fn(); } catch (e) {
		rec.surfaces[name] = {error: String(e).slice(0, 600)};
		await page.screenshot({path: path.join(OUT, `err-${app}-${variant}-${name}.png`)}).catch(() => {});
	}
	fs.writeFileSync(out, JSON.stringify(rec, null, 1));
	console.log(app, variant, name, rec.surfaces[name].error ? 'ERROR ' + rec.surfaces[name].error.slice(0, 200) : 'ok');
}
async function waitEd(page, id) {
	await page.waitForFunction((id) => window.tinymce && tinymce.get(id) && tinymce.get(id).initialized, id, {timeout: 30000});
}

(async () => {
	const browser = await chromium.launch();
	const ctx = await newContext(browser, app, variant);
	await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
	await ctx.addInitScript(instrument);
	const page = await ctx.newPage();
	const log = []; consoleLog(page, log); rec.console = (rec.console || []).concat(['--- run ' + surfaces.join(',')]); const log0 = rec.console.length; page.on('console', () => {}); rec.consoleLive = log;
	await login(page, app, 'admin');

	if (surfaces.includes('wf')) await surface('workflowTitleAbstract', async () => {
		await page.goto(`${appUrl(app)}/index.php/publicknowledge/workflow/access/${SUB[app]}`); await idle(page);
		await page.locator('a, button').filter({hasText: /^\s*(Publication|Preprint)\s*$/}).first().click();
		await waitEd(page, 'titleAbstract-abstract-control-en');
		const r = {};
		r.title = await exercise(page, 'titleAbstract-title-control-en', {oneLine: true});
		r.abstract = await exercise(page, 'titleAbstract-abstract-control-en');
		await page.locator('form').filter({has: page.locator('#titleAbstract-abstract-control-en')}).locator('button:has-text("Save")').first().click();
		await page.waitForTimeout(2500); await idle(page);
		const pub = db(`select current_publication_id from submissions where submission_id=${SUB[app]}`);
		r.stored = db(`select setting_name||'='||setting_value from publication_settings where publication_id=${pub} and locale='en' and setting_name in ('title','abstract') order by 1`);
		r.counts = await page.evaluate(() => JSON.stringify(Object.fromEntries(Object.entries(window.__rrCounts || {}).filter(([k]) => /control-en/.test(k)).map(([k, v]) => [k, v.reg]))));
		// reopen and save again
		await page.reload(); await idle(page);
		await page.locator('a, button').filter({hasText: /^\s*(Publication|Preprint)\s*$/}).first().click().catch(() => {});
		await waitEd(page, 'titleAbstract-abstract-control-en');
		r.reloaded = await page.evaluate(() => ({t: tinymce.get('titleAbstract-title-control-en').getContent(), a: tinymce.get('titleAbstract-abstract-control-en').getContent()}));
		await page.evaluate(() => { const ed = tinymce.get('titleAbstract-abstract-control-en'); ed.focus(); });
		await page.keyboard.press('End'); await page.keyboard.type('!');
		await page.locator('form').filter({has: page.locator('#titleAbstract-abstract-control-en')}).locator('button:has-text("Save")').first().click();
		await page.waitForTimeout(2500); await idle(page);
		r.stored2 = db(`select setting_name||'='||setting_value from publication_settings where publication_id=${pub} and locale='en' and setting_name in ('title','abstract') order by 1`);
		return r;
	}, page);

	if (surfaces.includes('profile')) await surface('profileBiographySignature', async () => {
		const r = {};
		await page.goto(`${appUrl(app)}/index.php/publicknowledge/user/profile`); await idle(page);
		await page.locator('a[href*="profile-tab/public-profile"]').first().click(); await idle(page);
		const bioId = await page.locator('#publicProfileForm textarea[id^="biography-en"]').first().getAttribute('id');
		await waitEd(page, bioId);
		r.biography = await exercise(page, bioId);
		await page.locator('#publicProfileForm button:has-text("Save"), #publicProfileForm [type=submit]').first().click();
		await page.waitForTimeout(2500); await idle(page);
		await page.locator('a[href*="profile-tab/contact"]').first().click(); await idle(page);
		const sigId = await page.locator('#contactForm textarea[id^="signature-en"]').first().getAttribute('id');
		await waitEd(page, sigId);
		r.signature = await exercise(page, sigId);
		const maId = await page.locator('#contactForm textarea[id^="mailingAddress"]').first().getAttribute('id');
		await waitEd(page, maId);
		r.mailingAddress = await exercise(page, maId);
		await page.locator('#contactForm button:has-text("Save"), #contactForm [type=submit]').first().click();
		await page.waitForTimeout(2500); await idle(page);
		r.stored = db(`select setting_name||'='||setting_value from user_settings where user_id=1 and setting_name in ('biography','signature') and locale='en' order by 1`) + '\nmailing_address=' + db('select mailing_address from users where user_id=1');
		return r;
	}, page);

	if (surfaces.includes('discussion')) await surface('discussion', async () => {
		const r = {};
		await page.goto(`${appUrl(app)}/index.php/publicknowledge/workflow/access/${SUB[app]}`); await idle(page);
		await page.locator('a[id^="component-grid-queries"][id*="addQuery"], a:has-text("Add discussion")').first().click();
		await page.waitForSelector('#queryForm', {timeout: 20000}); await idle(page);
		const form = page.locator('#queryForm');
		await form.locator('input[type=checkbox]').first().check().catch(() => {});
		const tpl = form.locator('select[name="template"]');
		const msgId = await form.locator('textarea[name="comment"], textarea[id^="comment"]').first().getAttribute('id');
		await waitEd(page, msgId);
		if (await tpl.count()) {
			const opts = await tpl.locator('option').evaluateAll((os) => os.map((o) => o.value).filter(Boolean));
			if (opts.length) { await tpl.selectOption(opts[0]); await page.waitForTimeout(2500); await idle(page); }
			r.afterTemplate = await page.evaluate((id) => ({html: tinymce.get(id).getContent(), chips: tinymce.get(id).dom.select('.pkpTag').length}), msgId);
		}
		await form.locator('input[name="subject"]').fill('rr1202b ' + variant);
		r.message = await exercise(page, msgId);
		await form.locator('[id^="submitFormButton"]').last().click();
		await page.waitForTimeout(3000); await idle(page);
		r.stored = db(`select contents from notes where title='rr1202b ${variant}' order by note_id desc limit 1`);
		return r;
	}, page);

	if (surfaces.includes('composer') && DECISION_SUB[app]) await surface('composer', async () => {
		const r = {};
		await page.goto(`${appUrl(app)}/index.php/publicknowledge/decision/record/${DECISION_SUB[app]}?decision=${DECISION[app]}`); await idle(page);
		const id = 'notifyAuthors-body-control';
		await waitEd(page, id);
		r.initial = await page.evaluate((id) => tinymce.get(id).getContent(), id);
		r.buttons = await page.evaluate(() => [...document.querySelectorAll('.tox-tbtn')].map((b) => b.getAttribute('aria-label') || b.textContent.trim()));
		r.exercise = await exercise(page, id);
		r.buttonsAfter = await page.evaluate(() => [...document.querySelectorAll('.tox-tbtn')].map((b) => b.getAttribute('aria-label') || b.textContent.trim()));
		await page.evaluate((id) => tinymce.get(id).focus(), id);
		await page.locator('.tox-tbtn:has-text("Insert Content")').first().click();
		await page.waitForTimeout(800);
		await page.locator('.insertContent__item button, .modal button:has-text("Insert")').first().click();
		await page.waitForTimeout(800);
		r.afterInsert = await page.evaluate((id) => tinymce.get(id).getContent(), id);
		await page.evaluate((id) => tinymce.get(id).focus(), id);
		await page.locator('.tox-tbtn:has-text("Attach Files")').first().click();
		await page.waitForTimeout(800);
		r.attachModal = await page.locator('.modal, [role=dialog]').filter({hasText: /Attach|Upload|file/i}).count();
		r.counts = await page.evaluate((id) => JSON.stringify(Object.fromEntries(Object.entries(window.__rrCounts || {}).filter(([k]) => k.startsWith(id)))), id);
		return r;
	}, page);

	if (surfaces.includes('reviewer') && REVIEW_SUB[app]) await surface('addReviewer', async () => {
		const r = {};
		await page.goto(`${appUrl(app)}/index.php/publicknowledge/workflow/index/${REVIEW_SUB[app]}/${app === 'omp' ? 3 : 3}`); await idle(page);
		await page.locator('a:has-text("Add Reviewer")').first().click();
		await page.waitForSelector('.pkp_modal_panel', {timeout: 20000}); await page.waitForTimeout(3000); await idle(page);
		// pick the first reviewer in the advanced search list
		await page.locator('.pkp_modal_panel .listPanel__item button:has-text("Select"), .pkp_modal_panel button:has-text("Select")').first().click().catch((e) => r.selectErr = String(e).slice(0, 200));
		await page.waitForTimeout(1500);
		const msgId = await page.locator('.pkp_modal_panel textarea[name="personalMessage"]').first().getAttribute('id');
		await waitEd(page, msgId);
		r.initial = await page.evaluate((id) => ({html: tinymce.get(id).getContent(), chips: tinymce.get(id).dom.select('.pkpTag').length}), msgId);
		const tpl = page.locator('.pkp_modal_panel select[name="template"]');
		if (await tpl.count()) {
			const opts = await tpl.locator('option').evaluateAll((os) => os.map((o) => o.value).filter(Boolean));
			if (opts.length > 1) { await tpl.selectOption(opts[1]); await page.waitForTimeout(2500); await idle(page); }
			r.afterTemplate = await page.evaluate((id) => ({html: tinymce.get(id).getContent(), chips: tinymce.get(id).dom.select('.pkpTag').length}), msgId);
		}
		r.tagButton = await page.locator('.pkp_modal_panel .tox-tbtn[aria-label*="Tag"], .pkp_modal_panel .tox-tbtn:has-text("Insert")').count();
		r.exercise = await exercise(page, msgId);
		r.counts = await page.evaluate((id) => JSON.stringify(Object.fromEntries(Object.entries(window.__rrCounts || {}).filter(([k]) => k.startsWith(id)))), msgId);
		return r;
	}, page);

	fs.writeFileSync(out, JSON.stringify(rec, null, 1));
	await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
