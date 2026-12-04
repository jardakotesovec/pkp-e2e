#!/usr/bin/env node
/**
 * @file dataset/build.js
 *
 * Build PKP's default test dataset on a fresh, not yet installed app:
 *
 *   node dataset/build.js <ojs|omp|ops> [--from <stage>] [--to <stage>] [--list]
 *   node dataset/build.js <ojs|omp|ops> --describe [--write]
 *
 * configured by the environment pkp's CI exports for its Cypress data run:
 *
 *   BASE_URL     the app's address, e.g. http://127.0.0.1:8000
 *   DBTYPE       PostgreSQL or MySQLi (the installer's database driver, by its label)
 *   DBHOST, DBNAME, DBUSERNAME, DBPASSWORD   the database the installer fills
 *   FILESDIR     the files directory the installer is given
 *   MAIL_URL     the mail catcher's HTTP address (Mailpit or Sendria), for the invitation mails
 *
 * The app's script (apps/<app>/script.js) is a list of stages run in
 * order; --from and --to run a slice of it, for development against an
 * install whose database holds the stages before (README.md).
 * --describe prints the app's overview (every stage's story, a table of
 * the submissions; lib/describe.js) without building anything; --write
 * puts it in apps/<app>/README.md, and a build refuses to start while
 * that page differs from what --describe prints.
 * One progress line per step, a total at the end; the first fault stops
 * the build with exit 1.
 */
'use strict';
const path = require('path');
const {Builder} = require('./lib/pkp.js');
const describe = require('./lib/describe.js');

function usage(message) {
    if (message) console.error(`dataset/build.js: ${message}`);
    console.error('usage: node dataset/build.js <ojs|omp|ops> [--from <stage>] [--to <stage>] [--list]');
    console.error('       node dataset/build.js <ojs|omp|ops> --describe [--write]');
    process.exit(2);
}

async function main() {
    const argv = process.argv.slice(2);
    const opts = {app: null, from: null, to: null, list: false, describe: false, write: false};
    for (let i = 0; i < argv.length; i++) {
        if (argv[i] === '--from') opts.from = argv[++i];
        else if (argv[i] === '--to') opts.to = argv[++i];
        else if (argv[i] === '--list') opts.list = true;
        else if (argv[i] === '--describe') opts.describe = true;
        else if (argv[i] === '--write') opts.write = true;
        else if (argv[i].startsWith('-')) usage(`unknown option ${argv[i]}`);
        else opts.app = argv[i];
    }
    if (!['ojs', 'omp', 'ops'].includes(opts.app)) usage();
    if (opts.write && !opts.describe) usage('--write goes with --describe');
    let script;
    try {
        script = require(path.join(__dirname, 'apps', opts.app, 'script.js'));
    } catch (e) {
        if (e.code === 'MODULE_NOT_FOUND' && e.message.includes(path.join('apps', opts.app)))
            usage(`no script for ${opts.app} yet (dataset/apps/${opts.app}/script.js)`);
        throw e;
    }
    const names = script.stages.map((s) => s.name);
    if (opts.list) {
        console.log(names.join('\n'));
        return;
    }
    if (opts.describe) {
        if (opts.write) console.log(`wrote ${path.relative(process.cwd(), describe.writePage(opts.app, script))}`);
        else process.stdout.write(describe.describe(opts.app, script));
        return;
    }
    if (!describe.pageIsCurrent(opts.app, script)) {
        console.error(
            `dataset/build.js: dataset/apps/${opts.app}/README.md does not match the scripts; regenerate it with: node dataset/build.js ${opts.app} --describe --write`,
        );
        process.exit(2);
    }
    for (const n of [opts.from, opts.to]) if (n && !names.includes(n)) usage(`no stage "${n}"; --list shows them`);
    const first = opts.from ? names.indexOf(opts.from) : 0;
    const last = opts.to ? names.indexOf(opts.to) : names.length - 1;

    const env = {};
    for (const k of ['BASE_URL', 'DBTYPE', 'DBHOST', 'DBNAME', 'DBUSERNAME', 'DBPASSWORD', 'FILESDIR', 'MAIL_URL']) {
        env[k] = process.env[k] ?? '';
        if (!env[k] && !['DBPASSWORD'].includes(k)) usage(`${k} is not set`);
    }
    const b = new Builder({
        app: opts.app,
        env,
        filesDir: path.join(__dirname, 'files'),
    });
    const started = Date.now();
    if (script.init) script.init(b);
    for (const stage of script.stages.slice(first, last + 1)) {
        console.log(`== ${stage.name}`);
        await stage.run(b);
    }
    if (last === names.length - 1 && script.finish) await script.finish(b);
    console.log(`dataset/build.js: ${opts.app} built in ${((Date.now() - started) / 1000).toFixed(1)} s (${b.steps} steps, ${b.requests()} requests)`);
}

main().catch((e) => {
    console.error(`\ndataset/build.js: FAILED\n${e.stack && e.name !== 'StepError' ? e.stack : e.message}`);
    process.exit(1);
});
