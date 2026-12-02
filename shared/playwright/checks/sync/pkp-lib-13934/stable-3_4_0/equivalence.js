// Part A: real-content and synthetic equivalence, base vs head, every field kind, on the live 3.4 dataset fleet 5.
// Run: node equivalence.js [apps=ojs,omp,ops] [variants=base,head]
const fs = require('fs');
const path = require('path');
const {chromium, appUrl, newContext, login, idle, consoleLog, OUT} = require('./lib');
const synthetic = require('./synthetic');
const instrument = require('./instrument');
const apps = (process.argv[2] || 'ojs,omp,ops').split(',');
const variants = (process.argv[3] || 'base,head').split(',');
const SUB = {ojs: 4, omp: 1, ops: 1};
const VARS = JSON.stringify({recipientName: 'Recipient name', signature: 'Signature', submissionTitle: 'Submission title',
	contextName: 'Journal name', srcdocVar: 'Srcdoc DATA-MCE-label', dataMceVar: 'data-mce-x label', senderName: 'Sender', submissionUrl: 'Submission URL', reviewerName: 'Reviewer name'});

function corpusFor(app) {
	const rows = JSON.parse(fs.readFileSync(path.join(OUT, `corpus-${app}.json`), 'utf8'));
	const byValue = new Map();
	for (const r of rows) {
		const f = `${r.table}.${r.name}`;
		if (!byValue.has(r.value)) byValue.set(r.value, new Set());
		byValue.get(r.value).add(f);
	}
	for (const [n, v] of synthetic) {
		if (!byValue.has(v)) byValue.set(v, new Set());
		byValue.get(v).add(`synthetic:${n}`);
	}
	return [...byValue.entries()].map(([value, fields]) => ({value, fields: [...fields]}));
}

async function runKinds(page, kinds, values) {
	return page.evaluate(({kinds, values}) => {
		const out = {};
		for (const [kind, id] of Object.entries(kinds)) {
			const ed = tinymce.get(id);
			if (!ed) { out[kind] = {error: 'no editor ' + id}; continue; }
			const before = JSON.parse(JSON.stringify(window.__rrCounts || {}));
			const res = [];
			for (const v of values) {
				const r = {};
				try { ed.setContent(v); r.chips = ed.dom.select('.pkpTag').map((n) => n.outerHTML).join('|'); r.set = ed.getContent(); } catch (e) { r.set = 'THROWS ' + e; }
				try { r.text = ed.getContent({format: 'text'}); } catch (e) { r.text = 'THROWS ' + e; }
				try { ed.setContent(''); ed.execCommand('mceInsertClipboardContent', false, {content: v}); r.paste = ed.getContent(); } catch (e) { r.paste = 'THROWS ' + e; }
				res.push(r);
			}
			// Handler counts for one plain setContent / getContent (part C)
			const k1 = id + '|BeforeSetContent', k2 = id + '|GetContent';
			const c = window.__rrCounts || {};
			const snap = () => ({bsc: c[k1] ? c[k1].calls : null, gc: c[k2] ? c[k2].calls : null});
			const s0 = snap(); ed.setContent('<p>x</p>'); const s1 = snap(); ed.getContent(); const s2 = snap();
			out[kind] = {res, reg: {bsc: c[k1] ? c[k1].reg : null, gc: c[k2] ? c[k2].reg : null},
				perSet: s1.bsc - s0.bsc, perGet: s2.gc - s1.gc};
		}
		return out;
	}, {kinds, values});
}

(async () => {
	const browser = await chromium.launch();
	const all = {};
	for (const app of apps) {
		const corpus = corpusFor(app);
		const values = corpus.map((c) => c.value);
		all[app] = {corpus, variants: {}};
		for (const variant of variants) {
			const ctx = await newContext(browser, app, variant);
			await ctx.addInitScript(instrument);
			const page = await ctx.newPage();
			const log = [];
			consoleLog(page, log);
			await login(page, app, 'admin');
			await page.goto(`${appUrl(app)}/index.php/publicknowledge/workflow/access/${SUB[app]}`);
			await idle(page);
			await page.waitForFunction(() => window.tinymce && tinymce.get('titleAbstract-abstract-control-en') && tinymce.get('titleAbstract-abstract-control-en').initialized, null, {timeout: 30000});
			await page.evaluate((vars) => {
				const t = document.createElement('textarea');
				t.id = 'rrLegacy'; t.className = 'richContent'; t.setAttribute('data-variables', vars);
				document.body.appendChild(t);
				tinyMCE.EditorManager.createEditor('rrLegacy', tinyMCE.EditorManager.settings).render();
			}, VARS);
			await page.waitForFunction(() => tinymce.get('rrLegacy') && tinymce.get('rrLegacy').initialized, null, {timeout: 30000});
			const r = await runKinds(page, {legacy: 'rrLegacy', richText: 'titleAbstract-title-control-en', richTextarea: 'titleAbstract-abstract-control-en'}, values);
			r.patchError = await page.evaluate(() => window.__rrPatchError || null);
			if (app !== 'ops') {
				await page.goto(`${appUrl(app)}/index.php/publicknowledge/decision/record/${app === "omp" ? 3 : SUB[app]}?decision=${app === "omp" ? 1 : 3}`);
				await idle(page);
				const ok = await page.waitForFunction(() => window.tinymce && tinymce.get('notifyAuthors-body-control') && tinymce.get('notifyAuthors-body-control').initialized, null, {timeout: 20000}).then(() => true, () => false);
				if (ok) {
					Object.assign(r, await runKinds(page, {composer: 'notifyAuthors-body-control'}, values));
					r.composerButtons = await page.evaluate(() => [...document.querySelectorAll('.tox-tbtn')].map((b) => b.textContent.trim()).filter(Boolean));
				} else {
					r.composer = {error: 'no composer at ' + page.url()};
				}
			}
			r.console = log;
			all[app].variants[variant] = r;
			await ctx.close();
			console.log(app, variant, 'done', Object.keys(r).join(','));
		}
	}
	fs.writeFileSync(path.join(OUT, `equivalence-${process.env.TAG || ''}${apps.join('-')}-${variants.join('-')}.json`), JSON.stringify(all));
	await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
