// Init script: count BeforeSetContent / GetContent handler registrations and calls per editor (part C).
module.exports = () => {
	const counts = window.__rrCounts = {};
	const patch = (tm) => {
		try {
			if (tm.__rr) return;
			tm.__rr = 1;
			tm.on('SetupEditor', (ev) => patchEd(ev.editor));
		} catch (e) { window.__rrPatchError = String(e); }
	};
	const patchEd = (P) => {
		try {
			if (!P || P.__rr) return;
			const on = P.on;
			P.on = function (name, cb, prepend, extra) {
				if (typeof name === 'string' && /^(BeforeSetContent|GetContent)$/i.test(name) && typeof cb === 'function') {
					const key = this.id + '|' + name;
					const c = counts[key] = counts[key] || {reg: 0, calls: 0};
					c.reg++;
					const w = function () { c.calls++; return cb.apply(this, arguments); };
					return on.call(this, name, w, prepend, extra);
				}
				return on.apply(this, arguments);
			};
			P.__rr = 1;
		} catch (e) { window.__rrPatchError = String(e); }
	};
	for (const g of ['tinymce', 'tinyMCE']) {
		let t;
		Object.defineProperty(window, g, {configurable: true, get() { return t; }, set(v) { t = v; if (v) patch(v); }});
	}
};
