// rr1202c scope A: every stored rich-text value of the fleet-6 install (values-<app>.json, from
// extract.py) plus a synthetic corpus, run through the real editors of a 3.3 page, base bundles
// (request interception) vs head bundles (served from the checkout).
//   legacy: profile › Contact › signature (SiteHandler TinyMCE 4.9.11, tinymceplugin params);
//           setContent → getContent; save() (SaveContent chip path) → textarea; paste
//           (mceInsertClipboardContent) → save(); with a data-variables map so {$x} become chips.
//   vue:    Settings › Workflow › Emails › Email Signature (FieldRichTextarea with preparedContent)
//           and Settings › Journal › Masthead "About" (no preparedContent): currentValue = v →
//           editor → blur() without edit (the init-time path); fire change → blur(); paste → blur().
// Run: PKP_E2E_LINE=stable-3_3_0 PROBE_FEATURE=rr33 PROBE_AGENT=rr1202c node bin/probe.js all <this>
const fs = require('fs');
const path = require('path');
const {chromium} = require('@playwright/test');
const {forEachApp, signIn} = require('../../../shared/playwright/probe');

const OUT = __dirname;
const R = path.resolve(__dirname, '../../..');
const C = (app) => path.join(R, 'checkouts/stable-3_3_0', app);
const baseMin = (app) => require('child_process').execFileSync('git', ['-C', C(app), 'show', 'HEAD^:js/pkp.min.js']);
const baseBuild = (app) => fs.readFileSync(app === 'ojs' ? '/tmp/rr1202c/ojs-base/js/build.js' : `/tmp/s0-13933/base-build/${app}-stable-3_3_0.build.js`);

const chip = (s, l) => `<span class="pkpTag mceNonEditable" data-symbolic="${s}">${l}</span>`;
const synthetic = [
	['word paste', '<p class="MsoNormal" style="margin-bottom:0cm;line-height:normal"><b><span lang="EN-US" style="font-size:12.0pt;font-family:&quot;Times New Roman&quot;,serif;mso-fareast-font-family:&quot;Times New Roman&quot;">Bold Word</span></b><span style="mso-spacerun:yes">&nbsp; </span><o:p></o:p></p><!--[if !supportLists]--><p class="MsoListParagraphCxSpFirst" style="text-indent:-18.0pt;mso-list:l0 level1 lfo1"><span style="font-family:Symbol">·<span style="font:7.0pt &quot;Times New Roman&quot;">&nbsp;&nbsp; </span></span>item</p><!--[endif]-->'],
	['google docs paste', '<meta charset="utf-8"><b style="font-weight:normal;" id="docs-internal-guid-1a2b3c"><p dir="ltr" style="line-height:1.38;margin-top:0pt;margin-bottom:0pt;"><span style="font-size:11pt;font-family:Arial;color:#000000;background-color:transparent;font-weight:700;font-style:normal;vertical-align:baseline;white-space:pre-wrap;">Bold</span><span style="font-size:11pt;font-family:Arial;font-weight:400;">plain</span></p></b><br>'],
	['table', '<table border="1" style="width:100%"><thead><tr><th>h1</th><th>h2</th></tr></thead><tbody><tr><td colspan="2">a &amp; b</td></tr><tr><td><p>x</p></td><td><ul><li>y</li></ul></td></tr></tbody></table>'],
	['image', '<p><img src="https://example.org/i.png?x=1&amp;y=2" alt="a &lt; b" width="100" height="50" style="float:right"></p>'],
	['link with query', '<p><a href="https://example.org/search?q=a+b&amp;page=2#frag" target="_blank" rel="noopener" title="t &quot;q&quot;">link &amp; text</a></p>'],
	['relative link', '<p><a href="/index.php/publicknowledge/about">about</a> <a href="mailto:a@b.org?subject=x%20y">mail</a></p>'],
	['entities', '<p>&amp; &lt; &gt; &quot; &#39; &copy; &eacute; &#8212; &hellip; &euro; &#x1F600; &zwj;</p>'],
	['nbsp runs', '<p>a&nbsp;&nbsp;&nbsp;b &nbsp; c</p><p>&nbsp;</p>'],
	['rtl', '<p dir="rtl" style="text-align:right">مرحبا بالعالم שלום</p><p>‏mixed‎ text</p>'],
	['emoji', '<p>😀 👍🏽 👨‍👩‍👧 🇨🇿</p>'],
	['var text', '<p>Dear {$recipientName}, see {$contextUrl} and {$unknownVar} {{x}} $1 {$ notvar}</p>'],
	['var in href', '<p><a href="{$contextUrl}">{$contextName}</a> <a href="https://x.org/?u={$userName}">u</a></p>'],
	['chips', `<p>${chip('recipientName', 'Recipient name')} and ${chip('contextName', 'Journal')}</p>`],
	['chip nested', `<p><strong><em>a ${chip('signature', 'Sig')} b</em></strong></p>`],
	['prose srcdoc', '<p>The srcdoc attribute and SRCDOC and data-mce-bogus and mce:protected text.</p>'],
	['code sample', '<pre><code>&lt;iframe srcdoc="&lt;p&gt;x&lt;/p&gt;"&gt;&lt;/iframe&gt;\n&lt;span data-mce-type="bookmark"&gt;</code></pre>'],
	['srcdoc in href', '<p><a href="https://example.org/srcdoc?data-mce-x=1">l</a></p>'],
	['comment with marker', '<p>a</p><!-- data-mce- and srcdoc --><p>b</p>'],
	['feff', '<p>a﻿b</p>'],
	['headings', '<h1>H1</h1><h2>H2</h2><h3>H3</h3><blockquote><p>q<sup>1</sup><sub>2</sub></p></blockquote><hr>'],
	['lists', '<ol start="3"><li>a<ol><li>b</li></ol></li></ol><ul style="list-style-type:square"><li>c</li></ul>'],
	['inline formats', '<p><strong>b<strong>bb</strong></strong> <em>i</em> <u>u</u> <s>s</s> <span style="color:#ff0000">red</span> <code>c</code></p>'],
	['plain text', 'Just plain text\nwith a newline & ampersand < lt'],
	['divs', '<div><div>nested</div></div><div class="x">y</div>'],
	['stray closing div', '<p>Line one</p></div><p>Line two {$contextName}</p>'],
	['stray closing p', '<p>a</p></p><p>b</p>'],
	['unclosed', '<p><strong>unclosed <em>tags'],
	['br and spaces', '<p>a<br>b<br/><br /></p>  <p> x </p>'],
	['iframe', '<p><iframe src="https://example.org/" width="100" height="50"></iframe></p>'],
	['noscript', '<noscript><p>ns &amp; x</p></noscript><p>after</p>'],
	['style element', '<style>p > b { color: red }</style><p>s</p>'],
	['empty', ''],
	['DATA-MCE- prose case', '<p>DATA-MCE-X and Data-Mce-y and data-mce-z; <a href="https://x.org/?DATA-MCE-q=1" title="Data-Mce-t">l</a></p>'],
	['vars with rule strings', '<p>{$srcdocName} and {$dataMceName} and {$recipientName}</p>'],
	['chip with rule strings', '<p><span class="pkpTag mceNonEditable" data-symbolic="srcdocName">srcdoc data-mce- label</span></p>'],
	['stray closing body', '<p>a</p></body><p>b {$contextName}</p></html><p>c</p>'],
];

function corpus(app) {
	const stored = JSON.parse(fs.readFileSync(path.join(OUT, `values-${app}.json`), 'utf8'))
		.map((v) => ({src: `${v.table}.${v.field}`, value: v.value}));
	return stored.concat(synthetic.map(([n, v]) => ({src: `synthetic:${n}`, value: v})));
}

const VARS = {srcdocName: 'srcdoc label', dataMceName: 'DATA-MCE- label', recipientName: 'Recipient name', contextName: 'Journal', signature: 'Signature', contextUrl: 'URL', userName: 'User'};

async function run(app, mode, values) {
	const browser = await chromium.launch();
	const context = await browser.newContext({baseURL: app.baseURL});
	const errors = [];
	if (mode === 'base') {
		const min = baseMin(app.name), build = baseBuild(app.name);
		await context.route(/\/js\/pkp\.min\.js(\?.*)?$/, (r) => r.fulfill({status: 200, contentType: 'application/javascript', body: min}));
		await context.route(/\/js\/build\.js(\?.*)?$/, (r) => r.fulfill({status: 200, contentType: 'application/javascript', body: build}));
	}
	const page = await context.newPage();
	page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200)));
	page.on('pageerror', (e) => errors.push('pageerror ' + String(e).slice(0, 200)));
	page.on('dialog', (d) => d.dismiss());
	await signIn(page, 'admin', {password: 'admin', contextPath: 'publicknowledge'});
	const res = {legacy: [], vueSig: [], vueAbout: [], errors, checks: {}};

	// legacy: profile › Contact
	await page.goto('/index.php/publicknowledge/user/profile');
	await page.getByRole('tab', {name: 'Contact'}).click().catch(async () => page.locator('a', {hasText: 'Contact'}).first().click());
	await page.waitForFunction(() => window.tinymce && tinymce.editors.some((e) => !e.inline && e.initialized), null, {timeout: 30000});
	res.checks.legacyBundleHasNormalize = await page.evaluate(() => String($.pkp.controllers.SiteHandler.prototype.triggerTinyMCESetup).includes('data&#45;mce'));
	res.legacy = await page.evaluate(async ({values, vars}) => {
		const ed = tinymce.editors.find((e) => !e.inline && e.initialized);
		const ta = document.getElementById(ed.id);
		ta.setAttribute('data-variables', encodeURIComponent(JSON.stringify(vars)));
		const out = [];
		for (const v of values) {
			const r = {};
			try {
				ed.setContent(v);
				r.get = ed.getContent();
				ed.save();
				r.save = ta.value;
				ed.setContent('');
				ed.execCommand('mceInsertClipboardContent', false, {content: v});
				ed.save();
				r.paste = ta.value;
			} catch (e) {
				r.error = String(e);
			}
			out.push(r);
		}
		return out;
	}, {values, vars: VARS});

	// vue: Settings › Workflow › Emails, and Settings › Journal/Press/Server › Masthead
	async function vue(url, tabs, pick) {
		await page.goto(url);
		for (const t of tabs) {
			await page.locator(t).first().click();
		}
		await page.waitForFunction(() => window.tinymce && tinymce.editors.some((e) => e.inline && e.initialized), null, {timeout: 30000});
		await page.waitForTimeout(500);
		return page.evaluate(async ({values, pick}) => {
			const tick = () => new Promise((r) => setTimeout(r, 3));
			const fields = [...document.querySelectorAll('.pkpFormField--richTextarea')].map((el) => el.__vue__)
				.filter((vm) => vm && vm.name === pick && vm.$refs.editor && vm.$refs.editor.editor);
			const vm = fields[0];
			if (!vm) {
				return {error: 'no field ' + pick + ' among ' + [...document.querySelectorAll('.pkpFormField--richTextarea')].map((el) => el.__vue__ && el.__vue__.name).join(',')};
			}
			const ed = vm.$refs.editor.editor;
			const info = {name: vm.name, prepared: Object.keys(vm.preparedContentSanitized),
				toolbarButtons: (ed.settings.toolbar.match(/pkpPreparedContent/g) || []).length};
			const set = async (v) => {
				vm.currentValue = '\u0000reset';
				await tick();
				vm.currentValue = v;
				await tick(); await tick();
			};
			const out = [];
			for (const v of values) {
				const r = {};
				try {
					await set(v);
					r.editorValue = vm.editorValue;
					r.get = ed.getContent();
					vm.blur();
					await tick(); await tick();
					r.blurNoEdit = vm.currentValue;
					await set(v);
					ed.fire('change');
					await tick(); await tick();
					vm.blur();
					await tick(); await tick();
					r.blurEdit = vm.currentValue;
					await set('');
					ed.execCommand('mceInsertClipboardContent', false, {content: v});
					ed.fire('change');
					await tick(); await tick();
					vm.blur();
					await tick(); await tick();
					r.paste = vm.currentValue;
				} catch (e) {
					r.error = String(e);
				}
				out.push(r);
			}
			return {info, out};
		}, {values, pick});
	}
	res.vueSig = await vue('/index.php/publicknowledge/management/settings/workflow', ['#emails-button, a:has-text("Emails")'], 'emailSignature');
	res.vueAbout = await vue('/index.php/publicknowledge/management/settings/context', [], 'about');
	await browser.close();
	return res;
}

const RULES = /data-mce-|mce:protected |﻿|srcdoc/i;

forEachApp(async (app) => {
	const items = corpus(app.name);
	const values = items.map((i) => i.value);
	const base = await run(app, 'base', values);
	const head = await run(app, 'head', values);
	fs.writeFileSync(path.join(OUT, `equivalence-${app.name}${process.env.OUTTAG || ''}.json`), JSON.stringify({items, base, head}, null, 1));
	const summary = {app: app.name, values: values.length, checks: {base: base.checks, head: head.checks},
		vueInfo: {base: [base.vueSig.info, base.vueAbout.info], head: [head.vueSig.info, head.vueAbout.info]},
		vueErr: [base.vueSig.error, base.vueAbout.error, head.vueSig.error, head.vueAbout.error].filter(Boolean),
		errors: {base: base.errors, head: head.errors}, diffs: []};
	const kinds = [['legacy', (r) => r.legacy, ['get', 'save', 'paste', 'error']],
		['vueSig', (r) => r.vueSig.out || [], ['editorValue', 'get', 'blurNoEdit', 'blurEdit', 'paste', 'error']],
		['vueAbout', (r) => r.vueAbout.out || [], ['editorValue', 'get', 'blurNoEdit', 'blurEdit', 'paste', 'error']]];
	const perField = {};
	for (const [kind, get, keys] of kinds) {
		const b = get(base), h = get(head);
		items.forEach((it, i) => {
			const k = `${kind} ${it.src}`;
			perField[k] = perField[k] || {compared: 0, differ: 0, explained: 0};
			perField[k].compared++;
			let d = false;
			for (const key of keys) {
				const bv = b[i] && b[i][key], hv = h[i] && h[i][key];
				if (bv !== hv) {
					d = true;
					summary.diffs.push({kind, src: it.src, key, explained: RULES.test(it.value), value: it.value.slice(0, 400), base: String(bv).slice(0, 400), head: String(hv).slice(0, 400)});
				}
			}
			if (d) {
				perField[k].differ++;
				if (RULES.test(it.value)) {
					perField[k].explained++;
				}
			}
		});
	}
	summary.perField = perField;
	fs.writeFileSync(path.join(OUT, `equivalence-${app.name}${process.env.OUTTAG || ''}.summary.json`), JSON.stringify(summary, null, 1));
	const unexplained = summary.diffs.filter((d) => !d.explained);
	console.log(`${app.name}: values ${values.length}; diff entries ${summary.diffs.length}, unexplained ${unexplained.length}; vue errors ${summary.vueErr.join(' | ')}; console errors base ${base.errors.length} head ${head.errors.length}`);
	console.log(JSON.stringify(summary.vueInfo), JSON.stringify(summary.checks));
});
