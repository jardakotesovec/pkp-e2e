// pkp/pkp-lib#13934: the legacy TinyMCE GetContent hook (SiteHandler.js
// triggerTinyMCESetup), old (jQuery parse in the page) against new (DOMParser,
// text-node chips, early return for format 'text' and non-string content).
// No fleet: a bare Chromium page with the checkout's jQuery 3.7.1 and
// TinyMCE 7.9.3, the legacy editor's own settings. Both transforms run on the
// same e.content of each GetContent event; the hook's result is not applied,
// so each event sees TinyMCE's own output.
// Run: node shared/playwright/checks/sync/pkp-lib-13934/hook-equivalence.js (OUT=<file>, default /tmp/hook-equivalence.json)
const path = require('path');
const fs = require('fs');
const {chromium} = require('@playwright/test');

const root = path.resolve(__dirname, '../../../../../checkouts/ojs');
const out = process.env.OUT || '/tmp/hook-equivalence.json';

const chip = (s, label) =>
	`<span class="pkpTag mceNonEditable" data-symbolic="${s}">${label}</span>`;

const corpus = [
	['chips in a reviewer request', `<p>Dear ${chip('recipientName', 'Recipient name')},</p><p>I believe that you would serve as an excellent reviewer of "${chip('submissionTitle', 'Submission title')}" for ${chip('journalName', 'Journal')}.</p><p>${chip('signature', 'Signature')}</p>`],
	['chip inside nested markup', `<p><strong><em>a ${chip('x', 'X')} b</em></strong></p><ul><li>${chip('y', 'Y')}</li></ul>`],
	['entities and specials', '<p>a &amp; b &lt;c&gt; "q" \'s\' &nbsp; &copy; &eacute; &#8212; &hellip; x&nbsp;&nbsp;y</p>'],
	['literal braces', '<p>{$notAVar} {$recipientName} {{x}} $1</p>'],
	['table and list', '<table><tbody><tr><td>1</td><td><p>2</p></td></tr></tbody></table><ol><li>a<ul><li>b</li></ul></li></ol>'],
	['links and images', '<p><a href="https://example.org/?a=1&amp;b=2" target="_blank" rel="noopener">l &amp; m</a> <img src="https://example.org/i.png" alt="x &lt; y" width="10"></p>'],
	['pre and whitespace', '<pre>  line 1\n\tline 2  &lt;tag&gt;</pre><p>a\n b</p>'],
	['headings blockquote sup sub', '<h2>H</h2><blockquote><p>q<sup>1</sup><sub>2</sub></p></blockquote>'],
	['comment', '<p>a</p><!-- a comment & <b>x</b> --><p>b</p>'],
	['empty paragraph and br', '<p>&nbsp;</p><p>a<br>b</p><p></p>'],
	['unicode and rtl', '<p dir="rtl">مرحبا 😀 中文 ‏</p>'],
	['attribute with angle brackets', '<p title="a &lt;b&gt; &quot;c&quot;">t</p>'],
	['noscript', '<noscript><p>ns &amp; x</p></noscript><p>after</p>'],
	['style element', '<style>p > b { color: red }</style><p>s</p>'],
	['svg', '<p><svg width="10" height="10"><rect width="5" height="5"></rect></svg></p>'],
	['iframe', '<p><iframe src="https://example.org/" width="10"></iframe></p>'],
	['mce:protected-looking text', '<p>&lt;!--mce:protected x--&gt; data-mce-type</p>'],
	['empty', ''],
];

(async () => {
	const browser = await chromium.launch();
	const page = await browser.newPage();
	await page.route('http://local.test/**', (route) => {
		const p = new URL(route.request().url()).pathname;
		const file = p.startsWith('/tinymce/')
			? path.join(root, 'node_modules/tinymce', p.slice('/tinymce/'.length))
			: p === '/jquery.js' ? path.join(root, 'node_modules/jquery/dist/jquery.min.js')
			: null;
		if (!file || !fs.existsSync(file)) {
			return route.fulfill({status: 404, body: ''});
		}
		const type = file.endsWith('.js') ? 'application/javascript'
			: file.endsWith('.css') ? 'text/css' : 'text/plain';
		return route.fulfill({status: 200, contentType: type, body: fs.readFileSync(file)});
	});
	await page.route('http://local.test/', (route) => route.fulfill({
		status: 200, contentType: 'text/html',
		body: '<!DOCTYPE html><html><head><script src="/jquery.js"></script>' +
			'<script src="/tinymce/tinymce.min.js"></script></head>' +
			'<body><textarea id="t"></textarea></body></html>',
	}));
	await page.goto('http://local.test/');

	const result = await page.evaluate(async (corpus) => {
		/* global $, tinymce */
		function oldHook(content) {
			var $content = $('<div>' + content + '</div>');
			$content.find('.pkpTag').replaceWith(function() {
				return '{$' + $(this).attr('data-symbolic') + '}';
			});
			return $content.html();
		}
		function newHook(content, format) {
			if (typeof content !== 'string' || format === 'text') {
				return content;
			}
			var doc = new DOMParser().parseFromString(
					'<!DOCTYPE html><body><div>' + content + '</div>', 'text/html');
			var $content = $(doc.body.firstChild);
			$content.find('.pkpTag').replaceWith(function() {
				return doc.createTextNode('{$' + $(this).attr('data-symbolic') + '}');
			});
			return $content.html();
		}
		const events = [];
		const [editor] = await tinymce.init({
			selector: '#t',
			base_url: 'http://local.test/tinymce',
			suffix: '.min',
			license_key: 'gpl',
			skin: false,
			content_css: false,
			entity_encoding: 'raw',
			plugins: ['fullscreen', 'link', 'lists', 'code', 'image'],
			convert_urls: false,
			forced_root_block: 'p',
			menubar: false,
			statusbar: false,
			sandbox_iframes: false,
			setup(ed) {
				ed.on('GetContent', (e) => {
					let o, n, oErr = null;
					try {
						o = oldHook(e.content);
					} catch (err) {
						oErr = String(err);
					}
					n = newHook(e.content, e.format);
					events.push({format: e.format, selection: !!e.selection,
						type: typeof e.content, input: typeof e.content === 'string' ? e.content : '[' + typeof e.content + ']',
						old: oErr ? 'THROWS ' + oErr : o, new: n});
				});
			},
		});
		const rows = [];
		for (const [name, html] of corpus) {
			editor.setContent(html);
			events.length = 0;
			editor.getContent();
			editor.getContent({format: 'text'});
			editor.getContent({format: 'raw'});
			editor.selection.select(editor.getBody(), true);
			editor.selection.getContent();
			editor.selection.getContent({format: 'text'});
			try {
				editor.getContent({format: 'tree'});
			} catch (e) {
				events.push({format: 'tree', error: String(e)});
			}
			rows.push({name, html, events: events.slice()});
		}
		// The pure transform on strings TinyMCE would not produce
		const raw = corpus.map(([name, html]) => ({name, old: oldHook(html), new: newHook(html, 'html')}));
		return {rows, raw};
	}, corpus);

	let diffs = 0;
	for (const r of result.rows) {
		for (const e of r.events) {
			if (e.error) {
				continue;
			}
			if (e.old !== e.new) {
				diffs++;
				console.log(`DIFF [${r.name}] format=${e.format} selection=${e.selection} type=${e.type}\n  in : ${JSON.stringify(e.input)}\n  old: ${JSON.stringify(e.old)}\n  new: ${JSON.stringify(e.new)}`);
			}
		}
	}
	for (const r of result.raw) {
		if (r.old !== r.new) {
			console.log(`RAW-STRING DIFF [${r.name}]\n  old: ${JSON.stringify(r.old)}\n  new: ${JSON.stringify(r.new)}`);
		}
	}
	console.log(`events compared: ${result.rows.reduce((a, r) => a + r.events.length, 0)}, differing: ${diffs}`);
	fs.writeFileSync(out, JSON.stringify(result, null, 2));
	await browser.close();
})();
