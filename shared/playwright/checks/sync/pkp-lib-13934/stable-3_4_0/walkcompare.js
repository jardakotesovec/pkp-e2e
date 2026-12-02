// Compare walk-<app>-base.json and walk-<app>-head.json leaf by leaf.
const fs = require('fs');
const path = require('path');
const OUT = path.resolve(__dirname, '..');
const norm = (s) => typeof s === 'string' ? s.replace(/rr1202b (base|head)/g, 'rr1202b X') : s;
function leaves(o, p = '', acc = {}) {
	if (o && typeof o === 'object') { for (const [k, v] of Object.entries(o)) leaves(v, p ? `${p}.${k}` : k, acc); } else acc[p] = o;
	return acc;
}
for (const app of ['ojs', 'omp', 'ops']) {
	const f = (v) => path.join(OUT, `walk-${app}-${v}.json`);
	if (!fs.existsSync(f('base')) || !fs.existsSync(f('head'))) { console.log(app, 'missing'); continue; }
	const a = JSON.parse(fs.readFileSync(f('base'))), b = JSON.parse(fs.readFileSync(f('head')));
	const la = leaves(a.surfaces), lb = leaves(b.surfaces);
	let same = 0, diff = 0;
	for (const k of new Set([...Object.keys(la), ...Object.keys(lb)])) {
		if (/\.counts$/.test(k)) { console.log(`  ${app} ${k}: base ${la[k]} | head ${lb[k]}`); continue; }
		if (norm(la[k]) === norm(lb[k])) same++; else { diff++; console.log(`  DIFF ${app} ${k}\n    base: ${JSON.stringify(la[k]).slice(0, 500)}\n    head: ${JSON.stringify(lb[k]).slice(0, 500)}`); }
	}
	const errs = Object.entries(b.surfaces).filter(([, v]) => v.error).map(([k, v]) => `${k}: ${v.error.slice(0, 120)}`);
	const errsA = Object.entries(a.surfaces).filter(([, v]) => v.error).map(([k]) => k);
	const cons = (c) => (c || []).filter((m) => !/deprecated features/.test(m));
	console.log(`${app}: surfaces ${Object.keys(b.surfaces).join(',')}; leaves equal ${same}, differing ${diff}; errors base [${errsA}] head [${errs}]`);
	console.log(`  console base: ${JSON.stringify(cons((a.console||[]).concat(a.consoleLive||[]))).slice(0, 600)}\n  console head: ${JSON.stringify(cons((b.console||[]).concat(b.consoleLive||[]))).slice(0, 600)}`);
}
