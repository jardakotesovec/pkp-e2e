// rr1202c scope B/C: live walks on dataset fleet 6 (3.3), base bundles (request interception) then
// head bundles (the checkout's), same steps, the stored value read from the DB after each save.
// Run: PKP_E2E_LINE=stable-3_3_0 PROBE_FEATURE=rr33 PROBE_AGENT=rr1202c node bin/probe.js <app> <this>
// WALKS=profile,settings,discussion,reviewer,decision,preview narrows.
const fs = require('fs');
const path = require('path');
const {execFileSync} = require('child_process');
const {chromium} = require('@playwright/test');
const {forEachApp, signIn, sql} = require('../../../shared/playwright/probe');

const OUT = __dirname;
const R = path.resolve(__dirname, '../../..');
const C = (app) => path.join(R, 'checkouts/stable-3_3_0', app);
const baseMin = (app) => execFileSync('git', ['-C', C(app), 'show', 'HEAD^:js/pkp.min.js']);
const baseBuild = (app) => fs.readFileSync(app === 'ojs' ? '/tmp/rr1202c/ojs-base/js/build.js' : `/tmp/s0-13933/base-build/${app}-stable-3_3_0.build.js`);
const WALKS = (process.env.WALKS || 'profile,settings,discussion,reviewer,decision,preview').split(',');
const PASTE = '<p class="MsoNormal"><b><span style="font-size:12pt">Pasted bold</span></b> &amp; <a href="https://example.org/?a=1&amp;b=2">link</a> nbsp&nbsp;x {$contextName} 😀</p><table><tbody><tr><td>c1</td><td>c2</td></tr></tbody></table>';
const SUB = {ojs: {review: 2, reviews: 7}, omp: {review: 15, reviews: 16}, ops: {review: null, reviews: null, prod: 1}};

async function editorBody(page, id) {
	const inline = await page.evaluate((id) => tinymce.get(id).inline, id);
	return inline ? page.locator(`[id="${id}"]`) : page.frameLocator(`[id="${id}_ifr"]`).locator('body');
}

// type, bold-into-bold, paste (text/html clipboard), link dialog, image dialog, undo/redo
async function exercise(page, id, log, tag) {
	const body = await editorBody(page, id);
	await body.click();
	await page.keyboard.press('Control+End');
	await page.keyboard.type(` typed ${tag} `);
	await page.keyboard.press('Control+b');
	await page.keyboard.type('bold');
	await page.keyboard.press('Control+b');
	await page.keyboard.press('Control+b');
	await page.keyboard.type('more');
	await page.keyboard.press('Control+b');
	await page.keyboard.press('Enter');
	// keyboard paste with a text/html clipboard
	await body.evaluate((el, html) => {
		const dt = new DataTransfer();
		dt.setData('text/html', html);
		dt.setData('text/plain', 'Pasted bold');
		el.dispatchEvent(new ClipboardEvent('paste', {clipboardData: dt, bubbles: true, cancelable: true}));
	}, PASTE);
	await page.waitForTimeout(300);
	await page.keyboard.type(' linktext');
	for (let i = 0; i < 8; i++) {
		await page.keyboard.press('Shift+ArrowLeft');
	}
	const toolbarBtn = async (label) => {
		const btns = page.locator(`.mce-btn[aria-label="${label}"]:visible`);
		const n = await btns.count();
		return n ? btns.nth(await page.evaluate(({id, label}) => {
			const all = [...document.querySelectorAll(`.mce-btn[aria-label="${label}"]`)].filter((b) => b.offsetParent);
			const ed = tinymce.get(id);
			const c = ed.inline ? document.querySelector(ed.settings.fixed_toolbar_container) : ed.getContainer();
			const i = all.findIndex((b) => c && c.contains(b));
			return i < 0 ? 0 : i;
		}, {id, label})) : null;
	};
	try {
		const link = await toolbarBtn('Insert/edit link');
		if (link) {
			await link.click();
			const win = page.locator('.mce-window:visible').last();
			await win.locator('input.mce-textbox').first().fill('https://example.org/x?y=1&z=2');
			await win.locator('.mce-primary button').first().click();
			await page.waitForTimeout(200);
			if (await page.locator('.mce-window:visible').count()) {
				await page.locator('.mce-window:visible').last().locator('.mce-primary button').first().click().catch(() => {});
			}
		} else {
			log.push(`${tag}: no link button`);
		}
	} catch (e) {
		log.push(`${tag}: link dialog ${String(e).slice(0, 120)}`);
	}
	await body.click();
	await page.keyboard.press('Control+End');
	try {
		const img = await toolbarBtn('Insert/edit image');
		if (img) {
			await img.click();
			const win = page.locator('.mce-window:visible').last();
			await win.locator('input.mce-textbox').first().fill('https://example.org/i.png');
			await win.locator('.mce-primary button').first().click();
			await page.waitForTimeout(200);
		} else {
			log.push(`${tag}: no image button`);
		}
	} catch (e) {
		log.push(`${tag}: image dialog ${String(e).slice(0, 120)}`);
	}
	await body.click();
	await page.keyboard.type(' undoable');
	await page.keyboard.press('Control+z');
	await page.keyboard.press('Control+y');
	return page.evaluate((id) => tinymce.get(id).getContent(), id);
}

async function newEditorId(page, before, timeout = 20000) {
	await page.waitForFunction((before) => window.tinymce && tinymce.editors.some((e) => e.initialized && !before.includes(e.id) && e.getContainer() && e.getContainer().offsetParent !== null), before, {timeout});
	return page.evaluate((before) => tinymce.editors.filter((e) => e.initialized && !before.includes(e.id) && e.getContainer() && e.getContainer().offsetParent !== null).map((e) => e.id), before);
}
const editorIds = (page) => page.evaluate(() => (window.tinymce ? tinymce.editors.map((e) => e.id) : []));

function tables(app) {
	return sql(app, "select to_regclass('servers') is null") === 't' && app.name === 'ops' ? {table: 'journals', id: 'journal_id', settings: 'journal_settings'} : app.contextTables;
}

async function walk(app, mode) {
	const browser = await chromium.launch();
	const context = await browser.newContext({baseURL: app.baseURL, viewport: {width: 1400, height: 1000}});
	if (mode === 'base') {
		const min = baseMin(app.name), build = baseBuild(app.name);
		await context.route(/\/js\/pkp\.min\.js(\?.*)?$/, (r) => r.fulfill({status: 200, contentType: 'application/javascript', body: min}));
		await context.route(/\/js\/build\.js(\?.*)?$/, (r) => r.fulfill({status: 200, contentType: 'application/javascript', body: build}));
	}
	const page = await context.newPage();
	page.setDefaultTimeout(15000);
	const errors = [];
	page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200)));
	page.on('pageerror', (e) => errors.push('pageerror ' + String(e).slice(0, 200)));
	page.on('dialog', (d) => d.accept());
	const res = {mode, errors, log: [], stored: {}, edited: {}, ui: {}};
	const db = (q) => sql(app, q);
	const step = async (name, fn) => {
		if (!WALKS.includes(name)) {
			return;
		}
		try {
			await Promise.race([fn(), new Promise((_, j) => setTimeout(() => j(new Error('step timeout')), 150000))]);
		} catch (e) {
			res.log.push(`${name}: FAILED ${String(e).split('\n')[0].slice(0, 200)}`);
			await page.screenshot({path: path.join(OUT, `fail-${app.name}-${mode}-${name}.png`)}).catch(() => {});
		}
	};
	await signIn(page, 'dbarnes', {password: 'dbarnesdbarnes', contextPath: 'publicknowledge'});
	const uid = db("select user_id from users where username='dbarnes'");
	const CT = tables(app);
	const cid = db(`select ${CT.id} from ${CT.table} where path='publicknowledge'`);

	await step('profile', async () => {
		for (const [tab, field] of [['Contact', 'signature'], ['Public', 'biography']]) {
			for (const round of [1, 2]) {
				await page.goto('/index.php/publicknowledge/user/profile');
				const before = await editorIds(page);
				await page.locator('.ui-tabs-nav a', {hasText: new RegExp(`^${tab}$`)}).click();
				const [id] = await newEditorId(page, before);
				if (round === 1) {
					res.edited[`profile.${field}`] = await exercise(page, id, res.log, `${mode}-${field}`);
				}
				const form = page.locator(`form:has([id="${id}"])`);
				await form.getByRole('button', {name: 'Save'}).click();
				await page.waitForTimeout(1500);
				res.stored[`profile.${field}.r${round}`] = db(`select setting_value from user_settings where user_id=${uid} and setting_name='${field}' and locale='en_US'`);
			}
		}
	});

	await step('settings', async () => {
		// Workflow › Emails › Email Signature (prepared-content button), then Masthead "About"
		for (const round of [1, 2]) {
			await page.goto('/index.php/publicknowledge/management/settings/workflow');
			await page.locator('#emails-button, a:has-text("Emails")').first().click();
			await page.waitForFunction(() => window.tinymce && tinymce.editors.some((e) => e.inline && e.initialized && e.getBody() && e.getBody().offsetParent));
			const id = await page.evaluate(() => [...document.querySelectorAll('.pkpFormField--richTextarea')].map((el) => el.__vue__).find((vm) => vm && vm.name === 'emailSignature').$refs.editor.editor.id);
			res.ui[`emailSignature.preparedButtons.r${round}`] = await page.evaluate((id) => {
				const ed = tinymce.get(id);
				const c = document.querySelector(ed.settings.fixed_toolbar_container);
				return {settings: (ed.settings.toolbar.match(/pkpPreparedContent/g) || []).length, dom: c ? c.querySelectorAll('.mce-i-nonbreaking').length : -1};
			}, id);
			if (round === 1) {
				res.edited.emailSignature = await exercise(page, id, res.log, `${mode}-sig`);
				const body = await editorBody(page, id);
				await body.click();
				await page.keyboard.press('Control+End');
				const c = page.locator(`[id="${await page.evaluate((id) => tinymce.get(id).settings.fixed_toolbar_container.slice(1), id)}"]`);
				await c.locator('.mce-i-nonbreaking').first().click();
				await page.locator('.pkpFormField--richTextarea__tinymcePanel button[data-symbolic="contextName"]:visible').first().click();
				res.edited.emailSignatureAfterButton = await page.evaluate((id) => tinymce.get(id).getContent(), id);
				res.ui.chipsInEditor = await page.evaluate((id) => tinymce.get(id).getBody().querySelectorAll('.pkpTag').length, id);
			}
			await page.locator(`form:has([id="${id}"])`).getByRole('button', {name: 'Save'}).click();
			await page.waitForTimeout(1500);
			res.stored[`emailSignature.r${round}`] = db(`select setting_value from ${CT.settings} where ${CT.id}=${cid} and setting_name='emailSignature'`);
		}
		for (const round of [1, 2]) {
			await page.goto('/index.php/publicknowledge/management/settings/context');
			await page.waitForFunction(() => window.tinymce && tinymce.editors.some((e) => e.inline && e.initialized && e.getBody() && e.getBody().offsetParent));
			const id = await page.evaluate(() => {
				const vm = [...document.querySelectorAll('.pkpFormField--richTextarea')].map((el) => el.__vue__).find((vm) => vm && vm.name === 'about' && vm.localeKey === 'en_US');
				return vm.$refs.editor.editor.id;
			});
			if (round === 1) {
				res.edited.about = await exercise(page, id, res.log, `${mode}-about`);
			}
			await page.locator(`form:has([id="${id}"])`).getByRole('button', {name: 'Save'}).click();
			await page.waitForTimeout(1500);
			res.stored[`about.r${round}`] = db(`select setting_value from ${CT.settings} where ${CT.id}=${cid} and setting_name='about' and locale='en_US'`);
		}
	});

	const sub = SUB[app.name];
	await step('discussion', async () => {
		const sid = sub.review || sub.prod;
		const stage = sub.review ? 3 : 5;
		await page.goto(`/index.php/publicknowledge/workflow/index/${sid}/${stage}`);
		await page.waitForLoadState('networkidle');
		const before = await editorIds(page);
		await page.locator('a', {hasText: /^Add discussion$/}).first().click();
		const [id] = await newEditorId(page, before);
		const modal = page.locator('.pkp_modal_panel:visible').last();
		await modal.locator('input[type=checkbox]').first().check();
		await modal.locator('input[name^="subject"]').fill(`rr1202c ${mode}`);
		res.edited.discussion = await exercise(page, id, res.log, `${mode}-disc`);
		await modal.getByRole('button', {name: 'OK'}).click();
		await page.waitForTimeout(2000);
		res.stored.discussion = db(`select contents from notes where title='rr1202c ${mode}' order by note_id desc limit 1`);
		// edit it again: open the query, edit the message
	});

	await step('reviewer', async () => {
		if (!sub.review) {
			res.log.push('reviewer: n/a (no review stage)');
			return;
		}
		await page.goto(`/index.php/publicknowledge/workflow/index/${sub.review}/3`);
		await page.waitForLoadState('networkidle');
		await page.locator('a', {hasText: /^Add Reviewer$/}).first().click();
		const modal = page.locator('.pkp_modal_panel:visible').last();
		await modal.locator('.pkpListPanelItem, .listPanel__item').first().waitFor({timeout: 20000});
		const before = await editorIds(page);
		const pick = modal.locator('.listPanel__item').filter({hasText: mode === 'base' ? 'Julie Janssen' : 'Paul Hudson'}).first();
		await (await pick.count() ? pick : modal.locator('.listPanel__item').nth(mode === 'base' ? 0 : 1)).getByRole('button', {name: /Select/}).first().click();
		await page.waitForFunction(() => tinymce.editors.some((e) => e.id.startsWith('personalMessage') && e.initialized && e.getContainer() && e.getContainer().offsetParent));
		const id = await page.evaluate(() => tinymce.editors.find((e) => e.id.startsWith('personalMessage') && e.getContainer() && e.getContainer().offsetParent).id);
		res.ui.reviewerTemplateChips = await page.evaluate((id) => tinymce.get(id).getBody().querySelectorAll('.pkpTag').length, id);
		res.edited.reviewerMessage = await exercise(page, id, res.log, `${mode}-rev`);
		await modal.getByRole('button', {name: /Add Reviewer/}).last().click();
		await page.waitForTimeout(3000);
		res.stored.reviewerEmail = db(`select body from email_log where event_type is not null and subject ilike '%review%' order by log_id desc limit 1`);
	});

	await step('decision', async () => {
		if (!sub.reviews) {
			res.log.push('decision: n/a');
			return;
		}
		await page.goto(`/index.php/publicknowledge/workflow/index/${sub.reviews}/3`);
		await page.waitForLoadState('networkidle');
		const before = await editorIds(page);
		await page.locator('a, button', {hasText: /^Request Revisions$/}).first().click();
		const [id] = await newEditorId(page, before);
		const modal = page.locator('.pkp_modal_panel:visible').last();
		const n0 = await page.evaluate((id) => tinymce.get(id).getContent().length, id);
		await modal.locator('#importPeerReviews').click();
		await page.waitForTimeout(2500);
		res.ui.addReviewsGrew = (await page.evaluate((id) => tinymce.get(id).getContent().length, id)) - n0;
		res.edited.decision = await exercise(page, id, res.log, `${mode}-dec`);
		res.ui.decisionChips = await page.evaluate((id) => tinymce.get(id).getBody().querySelectorAll('.pkpTag').length, id);
		await page.evaluate((id) => tinymce.get(id).save(), id);
		res.edited.decisionSaved = await page.evaluate((id) => document.getElementById(id).value, id);
		await modal.getByRole('button', {name: /Record Editorial Decision/}).click();
		await page.waitForTimeout(3000);
		res.stored.decisionEmail = db(`select body from email_log where assoc_id=${sub.reviews} order by log_id desc limit 1`);
	});

	await step('preview', async () => {
		if (app.name !== 'ojs') {
			return;
		}
		await page.goto('/index.php/publicknowledge/manageIssues');
		await page.waitForLoadState('networkidle');
		const grid = page.locator('[id^="component-grid-issues-futureissuegrid"]').first();
		await grid.locator('a.show_extras').first().click();
		const prev = grid.locator('a', {hasText: /^Preview$/}).first();
		let popups = 0;
		context.on('page', () => popups++);
		await prev.click();
		await page.waitForTimeout(1500);
		res.ui.previewDisabledAfter1 = await prev.evaluate((a) => a.classList.contains('ui-state-disabled') || a.hasAttribute('disabled'));
		await prev.click({force: true});
		await page.waitForTimeout(1500);
		res.ui.previewPopups = popups;
	});

	await browser.close();
	return res;
}

forEachApp(async (app) => {
	const out = {};
	const T = tables(app);
	const uid = sql(app, "select user_id from users where username='dbarnes'");
	const cid = sql(app, `select ${T.id} from ${T.table} where path='publicknowledge'`);
	const keep = [
		['user_settings', `user_id=${uid} and locale='en_US' and setting_name=`, ['signature', 'biography']],
		[T.settings, `${T.id}=${cid} and setting_name=`, ['emailSignature']],
		[T.settings, `${T.id}=${cid} and locale='en_US' and setting_name=`, ['about']],
	];
	const orig = keep.flatMap(([t, w, names]) => names.map((n) => [t, w, n, sql(app, `select count(*) from ${t} where ${w}'${n}'`), sql(app, `select setting_value from ${t} where ${w}'${n}'`)]));
	for (const mode of ['base', 'head']) {
		for (const [t, w, n, cnt, v] of orig) {
			if (cnt !== '0') {
				sql(app, `update ${t} set setting_value='${v.replace(/'/g, "''")}' where ${w}'${n}'`);
			} else {
				sql(app, `delete from ${t} where ${w}'${n}'`);
			}
		}
		out[mode] = await walk(app, mode);
	}
	fs.writeFileSync(path.join(OUT, `walks-${app.name}${process.env.OUTTAG || ''}.json`), JSON.stringify(out, null, 1));
	const norm = (s) => String(s).replace(/(base|head)-/g, 'X-').replace(/rr1202c (base|head)/g, 'rr1202c X');
	for (const k of new Set([...Object.keys(out.base.stored), ...Object.keys(out.head.stored)])) {
		const same = norm(out.base.stored[k]) === norm(out.head.stored[k]);
		console.log(`${app.name} ${k}: ${same ? 'same' : 'DIFFERS'}`);
	}
	console.log(app.name, 'ui', JSON.stringify({base: out.base.ui, head: out.head.ui}));
	console.log(app.name, 'log', JSON.stringify({base: out.base.log, head: out.head.log}));
	console.log(app.name, 'errors', JSON.stringify({base: out.base.errors, head: out.head.errors}));
});
