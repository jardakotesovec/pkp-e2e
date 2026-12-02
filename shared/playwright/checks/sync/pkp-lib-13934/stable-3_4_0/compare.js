// Compare an equivalence-*.json: base (or the variant named first) vs head, per app, kind, mode, field.
const fs = require('fs');
const file = process.argv[2];
const [A, B] = (process.argv[3] || 'base,head').split(',');
const all = JSON.parse(fs.readFileSync(file, 'utf8'));
const trig = (v) => /data-mce-|mce:protected|﻿|srcdoc/i.test(v);
for (const [app, {corpus, variants}] of Object.entries(all)) {
	const a = variants[A], b = variants[B];
	if (!a || !b) continue;
	console.log(`\n=== ${app}: ${A} vs ${B}; ${corpus.length} distinct values`);
	for (const kind of Object.keys(b)) {
		if (!b[kind] || !b[kind].res) { if (b[kind] && b[kind].error) console.log(kind, 'ERROR', b[kind].error); continue; }
		if (!a[kind] || !a[kind].res) { console.log(kind, 'missing in', A); continue; }
		const perField = {};
		let n = 0, d = 0, unexplained = 0;
		for (const [i, c] of corpus.entries()) {
			for (const mode of ['set', 'paste', 'text', 'chips']) {
				n++;
				const x = a[kind].res[i][mode], y = b[kind].res[i][mode];
				for (const f of c.fields) {
					const k = f.startsWith('synthetic:') ? 'synthetic' : f;
					perField[k] = perField[k] || {values: 0, diffs: 0};
					if (mode === 'set') perField[k].values++;
				}
				if (x !== y) {
					d++;
					const ex = trig(c.value);
					if (!ex && mode !== 'text') unexplained++;
					for (const f of c.fields) { const k = f.startsWith('synthetic:') ? 'synthetic' : f; perField[k].diffs++; }
					if (process.env.VERBOSE || (!ex && mode !== 'text'))
						console.log(`  DIFF ${kind}/${mode} ${ex ? '(trigger)' : '(UNEXPLAINED)'} [${c.fields.join(' ')}]\n    in : ${JSON.stringify(c.value).slice(0, 400)}\n    ${A}: ${JSON.stringify(x).slice(0, 400)}\n    ${B}: ${JSON.stringify(y).slice(0, 400)}`);
				}
			}
		}
		console.log(`${kind}: comparisons ${n}, differing ${d}, unexplained (html/paste, no trigger string) ${unexplained}; reg ${A} ${JSON.stringify(a[kind].reg)} ${B} ${JSON.stringify(b[kind].reg)}; per setContent BSC calls ${A} ${a[kind].perSet} ${B} ${b[kind].perSet}; per getContent GC calls ${A} ${a[kind].perGet} ${B} ${b[kind].perGet}`);
		if (process.env.FIELDS) console.log('   ', JSON.stringify(perField));
	}
	console.log('composer buttons', A, JSON.stringify(a.composerButtons), B, JSON.stringify(b.composerButtons));
	console.log('patchError', a.patchError, b.patchError, '\nconsole', A, JSON.stringify(a.console).slice(0, 600), '\nconsole', B, JSON.stringify(b.console).slice(0, 600));
}
