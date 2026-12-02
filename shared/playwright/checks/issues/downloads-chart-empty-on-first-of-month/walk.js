// Walk of docs/issues/U13-A18-downloads-chart-empty-on-first-of-month.md (U13 A18, U69 A29) on
// PKP's default test dataset.
//
// MODE=steps (default), any day, a journal: `dbarnes` turns the "Downloads" chart on (bar), types
// a "Publication Date" in the month after this one on submission 5, publishes it, `admin` presses
// "Delete Data Caches", and a visitor opens the article page and reads the chart. A press and a
// preprint server schedule an item dated after today instead of publishing it, so they record
// "not applicable" in this mode.
//
// MODE=first, all three apps: the same with no date typed, on the 1st of a month in the
// install's time zone. On another day the script sets `[general] time_zone` in the fleet's
// config file to a zone where the date is still the 1st (Etc/GMT+12 on the 2nd before 12:00
// UTC), and stops with a note when no zone can.
//
// MODE=nb, the control for a fix trial: the install on UTC, the chart turned on, and the
// dataset's own published items read (OJS 17, OMP 14, OPS 2).
//
//   PROBE_FEATURE=<dataset fleet feature> PROBE_AGENT=<id> [MODE=first|nb] node bin/probe.js all \
//     shared/playwright/checks/issues/downloads-chart-empty-on-first-of-month/walk.js
//
// Records are named `a18walk-*` (steps), `a18first-*` and `a18nb-*`; PROBE_RUN keeps runs apart.
const {forEachApp, launch, signIn, signOut, record, serverLog} = require('../../../probe');
const L = require('./lib');

const MODE = ['first', 'nb'].includes(process.env.MODE) ? process.env.MODE : 'steps';
process.on('unhandledRejection', (e) => console.log(`[warn] unhandled: ${String((e && e.message) || e).split('\n')[0]}`));
const FIRST_ZONE = 'Etc/GMT+12';

forEachApp(async (app) => {
    const P = {steps: 'a18walk', first: 'a18first', nb: 'a18nb'}[MODE];
    const facts = {app: app.name, line: app.line || 'main', mode: MODE, utcNow: new Date().toISOString()};
    const fact = (k, v) => {
        facts[k] = v;
        record(`${P}-facts`, facts);
        console.log(`[fact] ${app.name} ${k}: ${JSON.stringify(v).slice(0, 1500)}`);
    };
    let page = null;
    const step = async (name, fn) => {
        try {
            const v = await fn();
            fact(name, v === undefined ? 'ok' : v);
            return v;
        } catch (e) {
            fact(name, {error: L.flat(e.message, 400)});
            if (page) await L.snap(page, `${P}-${name}-error`);
            return null;
        }
    };

    // Preconditions.
    if (MODE === 'steps' && app.name !== 'ojs') {
        fact('precondition', {notApplicable: 'a press or a preprint server schedules an item dated after today; see MODE=first'});
        return;
    }
    if (MODE === 'first') {
        const zone = L.dateIn('UTC').endsWith('-01') ? null : FIRST_ZONE;
        if (zone && !L.dateIn(zone).endsWith('-01')) {
            fact('precondition', {error: `not the 1st in UTC (${L.dateIn('UTC')}) nor in ${zone} (${L.dateIn(zone)}); nothing walked`});
            return;
        }
        fact('precondition', {...L.timeZone(app, zone), installDate: L.dateIn(zone || 'UTC')});
    } else {
        fact('precondition', {...L.timeZone(app, 'UTC'), installDate: L.dateIn('UTC')});
    }

    const log = serverLog(app);
    const from = log.mark();
    const launched = await launch(app);
    page = launched.page;
    page.on('dialog', (d) => d.accept().catch(() => {}));
    try {
        // Steps 1-2: dbarnes turns the chart on.
        await step('1-sign in', () => signIn(page, 'dbarnes', {contextPath: app.contextPath}));
        await step('2-bar chart', () => L.setBarChart(page, app));

        if (MODE !== 'nb') {
            const item = L.ITEMS[app.name];
            // Step 3 (steps): "Publication Date" in the month after this one.
            if (MODE === 'steps') {
                await step('3-date', async () => {
                    await L.openWorkflow(page, app, item.id);
                    return L.setPublicationDate(page, app, L.ISSUE, L.laterMonthDate());
                });
            }
            // Step 4: published.
            await step('4-publish', async () => {
                if (MODE !== 'steps') await L.openWorkflow(page, app, item.id);
                const out = await L.publish(page, app, L.ISSUE, `${P}-s${item.id}`);
                await L.snap(page, `${P}-published`);
                return out;
            });
            // Step 5: "Delete Data Caches", as the site administrator.
            await step('5-delete data caches', async () => {
                await signIn(page, 'admin');
                return L.deleteDataCaches(page, app);
            });
            // Steps 6-7: signed out, the item's page and its "Downloads" chart.
            await step('6-sign out', () => signOut(page));
            const seen = await step('7-item page', () => L.chartVisit(page, app, item.id, item.path, `${P}-item`));
            if (seen) {
                const labels = seen.drawn ? seen.drawn.labels : null;
                fact('verdict', {
                    datePublished: seen.date,
                    labels,
                    bars: seen.drawn ? seen.drawn.datasets.map((d) => d.data.length) : null,
                    data: seen.data ? seen.data.data : null,
                    emptyChart: !!seen.canvas && Array.isArray(labels) && labels.length === 0,
                });
            }
        } else {
            // Control: the dataset's own published item, read by a visitor on an ordinary day.
            const item = L.PUBLISHED[app.name];
            await step('6-sign out', () => signOut(page));
            const seen = await step('nb-item page', () => L.chartVisit(page, app, item.id, item.path, `${P}-item`));
            if (seen) {
                fact('verdict', {
                    datePublished: seen.date,
                    labels: seen.drawn ? seen.drawn.labels : null,
                    data: seen.data ? seen.data.data : null,
                });
            }
        }
        fact('serverLog', log.since(from, {only: `/${app.contextPath}/`}).slice(0, 20));
    } finally {
        await launched.close();
    }
});
