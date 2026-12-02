const fs = require('fs');
const trig = (v) => /data-mce-|mce:protected|﻿|srcdoc/i.test(v);
for (const f of (process.argv[2] ? [process.argv[2]] : ['../equivalence-ojs-omp-ops-base-head.json', '../equivalence-omp-base-head.json'])) {
	const all = JSON.parse(fs.readFileSync(f));
	for (const [app, {corpus, variants: {base, head}}] of Object.entries(all)) {
		if (f.includes('ojs-omp-ops') && app === 'omp') continue;
		for (const kind of ['legacy', 'richText', 'richTextarea', 'composer']) {
			if (!head[kind] || !head[kind].res) continue;
			const t = {realValues: 0, realDiffHtml: 0, realDiffText: 0, synthDiffHtml: [], synthDiffText: 0};
			corpus.forEach((c, i) => {
				const real = c.fields.some((x) => !x.startsWith('synthetic:'));
				if (real) t.realValues++;
				const dh = ['set', 'paste', 'chips'].some((m) => base[kind].res[i][m] !== head[kind].res[i][m]);
				const dt = base[kind].res[i].text !== head[kind].res[i].text;
				if (real) { if (dh) t.realDiffHtml++; if (dt) t.realDiffText++; }
				else { if (dh) t.synthDiffHtml.push(c.fields[0].slice(10) + (trig(c.value) ? '' : ' (NO TRIGGER)')); if (dt) t.synthDiffText++; }
			});
			console.log(app, kind, JSON.stringify(t));
		}
	}
}
