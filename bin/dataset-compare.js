#!/usr/bin/env node
/**
 * @file bin/dataset-compare.js
 *
 * The acceptance check of the dataset builder (docs/process/dataset.md): it
 * compares the database one build of PKP's default test dataset produced
 * with another (a Cypress-built reference, typically) and says what differs,
 * table by table, after the noise every build carries (dates, hashes,
 * tokens, the install's address) is normalised away by RULES below. IDs are
 * compared as they are: the same rows under the same IDs is the goal.
 *
 *   npm run dataset-compare -- <ojs|omp|ops> --a <source> --b <source> [--table <name>] [--json] [--samples <n>]
 *
 *   source   db:<database>                 a live database on the campaign's role, only read
 *            dump:<dir | …/database.sql>   loaded into the tool's own scratch database
 *                                          (<campaign db>_dscmp_a / _b), dropped afterwards
 *   --table  the full difference of one table
 *   --json   the whole result as JSON
 *   --samples rows shown per side and table (default 5)
 *
 *   npm run dataset-compare -- ojs --a dump:checkouts/datasets/ojs/main/pgsql --b db:ojs_test_cy_rec
 *
 * Exit 0: nothing differs after normalisation; 1: something does; 2: usage
 * or environment error. PostgreSQL only, like the dataset fleets.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const {spawnSync} = require('child_process');
const {REPO_ROOT} = require('./apps.js');
const {datasetFleet, loadDump, dropDatabase, campaignCredentials} = require('../shared/playwright/dataset.js');

// ---------------------------------------------------------------------------
// RULES: what a comparison treats as noise. Each rule says why; keep them
// tight, so that no rule hides a class of real difference.
// ---------------------------------------------------------------------------
const RULES = {
    // Tables compared by row count only, never row by row.
    skipTables: {
        rors: 'the ROR registry import (~150 k rows): a download of the day, not built data',
        ror_settings: 'the ROR registry import (~200 k rows), as rors',
        sessions: 'browser sessions of the build run',
        jobs: 'the queue: what was still pending when the build stopped',
        job_batches: 'the queue, as jobs',
        failed_jobs: 'the queue, as jobs',
        oai_resumption_tokens: 'OAI paging tokens, random and expiring',
        temporary_files: 'upload staging, random names, cleaned by a scheduled task',
    },
    // Columns left out of the comparison, per table ('*' = every table): the
    // value is random or derived from a secret on every build.
    ignoreColumns: {
        users: {remember_token: 'a random "remember me" token, set at each sign-in'},
        // password_hash() of a random key at PHP's default bcrypt cost, which
        // PHP 8.4 raised from 10 to 12: the build's PHP shows, nothing a
        // dataset user meets (the key itself is never stored).
        invitations: {key_hash: 'a hash of a random invitation key, at the PHP version\'s default cost'},
    },
    // Tables whose surrogate IDs follow the order the installer meets the
    // plugins in, which is the order the file system lists their directories
    // (pkp's CI on Linux and a Mac differ): the ID columns in `drop` are left
    // out, and a column in `refs` that points at such an ID is compared as
    // the natural key of the row it names ([table, id column, key column]).
    // No user, submission or context ID is among them.
    installOrder: {
        versions: {drop: ['version_id']},
        plugin_settings: {drop: ['plugin_setting_id']},
        filter_groups: {drop: ['filter_group_id']},
        filters: {drop: ['filter_id'], refs: {filter_group_id: ['filter_groups', 'filter_group_id', 'symbolic']}},
        filter_settings: {refs: {filter_id: ['filters', 'filter_id', 'class_name']}},
    },
    // Date and timestamp columns are found from the schema (date, timestamp,
    // time types). A non-null value becomes its day relative to the side's
    // build day (D+0, D+28, D-3); the time of day goes, since a build runs
    // for minutes to hours. A date far from the build day (an issue from
    // 2014) is kept as it is. NULL stays NULL: a review completed or not is
    // a real difference.
    relativeDays: 400,
    // Rewrites inside text values, applied in order. Dates in text follow the
    // relativeDays rule above.
    textRewrites: [
        // The install's address: the reference dumps are built at
        // http://localhost, a local build at http://127.0.0.1:<port> (also
        // with the slashes JSON-escaped, as PHP's json_encode writes them).
        {re: /https?:(?:\\?\/){2}(?:localhost|127\.0\.0\.1)(?::\d+)?/g, to: '<base>', why: 'the base URL and port of the build install'},
        // A random uuid: site_settings uniqueSiteId (upper case) and the like.
        {re: /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, to: '<uuid>', why: 'a random uuid'},
        // A password hash (users.password, the password in an invitation's
        // payload): the salt is random; the algorithm and cost stay compared
        // (dataset.md names the cost).
        {re: /(\$2[aby]\$\d{2}\$)[./A-Za-z0-9]{53}/g, to: '$1<hash>', why: 'a salted bcrypt hash'},
        // A stored file's name: PHP uniqid() (13 hex digits) before the extension.
        {re: /(?<=\/)[0-9a-f]{13}(?=\.[A-Za-z0-9]+\b)/g, to: '<uniqid>', why: 'a uniqid() file name'},
    ],
};

// ---------------------------------------------------------------------------

const SCRATCH = /_dscmp_[ab]$/;

function usage(message) {
    if (message) console.error(`dataset-compare: ${message}`);
    console.error('usage: npm run dataset-compare -- <ojs|omp|ops> --a <db:name|dump:path> --b <db:name|dump:path> [--table <name>] [--json] [--samples <n>]');
    process.exit(2);
}

function parseArgs(argv) {
    const args = {samples: 5, json: false, table: null};
    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i];
        const value = () => {
            if (i + 1 >= argv.length) usage(`${arg} needs a value`);
            return argv[++i];
        };
        if (arg === '--a') args.a = value();
        else if (arg === '--b') args.b = value();
        else if (arg === '--table') args.table = value();
        else if (arg === '--json') args.json = true;
        else if (arg === '--samples') args.samples = Number(value());
        else if (arg === '--help' || arg === '-h') usage();
        else if (!args.app && !arg.startsWith('-')) args.app = arg;
        else usage(`unknown argument ${arg}`);
    }
    if (!['ojs', 'omp', 'ops'].includes(args.app)) usage('name the app: ojs, omp or ops');
    if (!args.a || !args.b) usage('both --a and --b are needed');
    if (!Number.isInteger(args.samples) || args.samples < 0) usage('--samples takes a whole number');
    return args;
}

// ---------------------------------------------------------------------------
// Database access. Every read runs in a read-only transaction; the only
// writes are loadDump and dropDatabase, and only on a scratch name.

function pgEnv(creds, readOnly) {
    return {
        ...process.env,
        ...(creds.password ? {PGPASSWORD: creds.password} : {}),
        ...(readOnly ? {PGOPTIONS: '-c default_transaction_read_only=on'} : {}),
    };
}

function conn(creds) {
    return [...(creds.host ? ['-h', creds.host] : []), ...(creds.username ? ['-U', creds.username] : [])];
}

/** Run SQL read-only; rows as arrays of strings (tab-separated by psql, so values must not hold tabs or newlines). */
function psql(creds, db, sql) {
    const result = spawnSync('psql', ['-X', '-v', 'ON_ERROR_STOP=1', ...conn(creds), '-d', db, '-tA', '-F', '\t', '-f', '-'], {
        env: pgEnv(creds, true),
        input: sql,
        encoding: 'utf8',
        maxBuffer: 512 * 1024 * 1024,
    });
    if (result.status !== 0) {
        throw new Error(`psql on ${db} failed: ${(result.stderr || String(result.error || '')).trim()}`);
    }
    return result.stdout.split('\n').filter((row) => row !== '').map((row) => row.split('\t'));
}

const ident = (name) => `"${name.replace(/"/g, '""')}"`;
const lit = (text) => `'${String(text).replace(/'/g, "''")}'`;

/** Check a source's form before anything is loaded: db:<name> or dump:<dir | …/database.sql>. */
function parseSource(spec, side) {
    const m = /^(db|dump):(.+)$/.exec(spec || '');
    if (!m) usage(`--${side} "${spec}" is neither db:<name> nor dump:<path>`);
    if (m[1] === 'db') {
        if (SCRATCH.test(m[2])) usage(`--${side}: ${m[2]} is a scratch name of this tool; give its dump instead`);
        return {side, spec, kind: 'db', db: m[2], label: m[2]};
    }
    let source = path.resolve(REPO_ROOT, m[2]);
    if (fs.existsSync(source) && fs.statSync(source).isFile()) {
        if (path.basename(source) !== 'database.sql') usage(`--${side}: a dump file must be named database.sql`);
        source = path.dirname(source);
    }
    return {side, spec, kind: 'dump', source, label: path.relative(REPO_ROOT, path.join(source, 'database.sql'))};
}

/** Open a source: a live database is only checked to exist; a dump is loaded into the side's scratch database. */
function openSource(src, ctx) {
    if (src.kind === 'db') {
        const exists = psql(ctx.creds, 'postgres', `SELECT 1 FROM pg_database WHERE datname = ${lit(src.db)}`);
        if (!exists.length) throw envError(`no database ${src.db} on the campaign's server`);
        return src;
    }
    if (!fs.existsSync(path.join(src.source, 'database.sql'))) throw envError(`no database.sql in ${src.source}`);
    const db = `${ctx.fleet.campaignDb}_dscmp_${src.side}`;
    assertScratch(db);
    ctx.scratch.push(db);
    loadDump({db, source: src.source}, ctx.creds);
    return {...src, db};
}

function assertScratch(db) {
    if (!SCRATCH.test(db) || !/test/.test(db)) throw envError(`refusing to write to ${db}: not a scratch database of this tool`);
}

function envError(message) {
    const error = new Error(message);
    error.env = true;
    return error;
}

// ---------------------------------------------------------------------------
// Reading a side: the schema, the build day and every table's rows as JSON.

function readSchema(src, creds) {
    const tables = new Map();
    for (const [table, column, type] of psql(creds, src.db, `SELECT c.table_name, c.column_name, c.data_type FROM information_schema.columns c
            JOIN information_schema.tables t ON t.table_schema = c.table_schema AND t.table_name = c.table_name
            WHERE c.table_schema = 'public' AND t.table_type = 'BASE TABLE' ORDER BY c.table_name, c.ordinal_position`)) {
        if (!tables.has(table)) tables.set(table, {columns: [], types: {}, keys: []});
        tables.get(table).columns.push(column);
        tables.get(table).types[column] = type;
    }
    // The row identities used to pair a changed row: the primary key first,
    // then the unique indexes.
    for (const [table, columns] of psql(creds, src.db, `SELECT t.relname, string_agg(a.attname, ',' ORDER BY k.n)
            FROM pg_index i JOIN pg_class t ON t.oid = i.indrelid JOIN pg_namespace ns ON ns.oid = t.relnamespace
            CROSS JOIN LATERAL unnest(i.indkey) WITH ORDINALITY k(attnum, n) JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = k.attnum
            WHERE ns.nspname = 'public' AND i.indisunique AND i.indexprs IS NULL
            GROUP BY t.relname, i.indexrelid, i.indisprimary ORDER BY t.relname, i.indisprimary DESC, i.indexrelid`)) {
        if (tables.has(table)) tables.get(table).keys.push(columns.split(','));
    }
    return tables;
}

/** The build day: the day the install ran (the first versions row). */
function buildDay(src, creds) {
    const row = psql(creds, src.db, 'SELECT min(date_installed)::date FROM versions')[0];
    return row && row[0] ? row[0] : null;
}

function readRows(src, creds, tables) {
    const sql = tables.map((t) => `SELECT ${lit(t)}, row_to_json(x)::text FROM ${ident(t)} x;`).join('\n');
    const rows = new Map(tables.map((t) => [t, []]));
    for (const [table, json] of psql(creds, src.db, sql)) {
        rows.get(table).push(JSON.parse(json));
    }
    return rows;
}

function countRows(src, creds, tables) {
    if (!tables.length) return {};
    const sql = tables.map((t) => `SELECT ${lit(t)}, count(*) FROM ${ident(t)};`).join('\n');
    return Object.fromEntries(psql(creds, src.db, sql).map(([t, n]) => [t, Number(n)]));
}

// ---------------------------------------------------------------------------
// Normalisation.

const DAY = 86400000;
const DATE_IN_TEXT = /\b(\d{4})-(\d{2})-(\d{2})(?:[ T]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?\b/g;

function relativeDay(y, m, d, day0) {
    const t = Date.UTC(Number(y), Number(m) - 1, Number(d));
    if (Number.isNaN(t) || day0 === null) return null;
    const n = Math.round((t - day0) / DAY);
    if (Math.abs(n) > RULES.relativeDays) return null;
    return `<D${n >= 0 ? '+' : ''}${n}>`;
}

function normText(text, day0) {
    let out = text;
    for (const rule of RULES.textRewrites) out = out.replace(rule.re, rule.to);
    return out.replace(DATE_IN_TEXT, (all, y, m, d) => relativeDay(y, m, d, day0) || all);
}

const DATE_TYPES = /^(date|timestamp|time)/;

/** The columns a table is compared on: its own less RULES.ignoreColumns and the installOrder IDs. */
function keptColumns(table, columns) {
    const ignored = {...(RULES.ignoreColumns['*'] || {}), ...(RULES.ignoreColumns[table] || {})};
    const dropped = (RULES.installOrder[table] && RULES.installOrder[table].drop) || [];
    return columns.filter((c) => !(c in ignored) && !dropped.includes(c));
}

/** For an installOrder reference: id → the natural key of the row it names, on one side. */
function refLookups(table, rows) {
    const refs = (RULES.installOrder[table] && RULES.installOrder[table].refs) || {};
    return Object.fromEntries(
        Object.entries(refs).map(([column, [refTable, idColumn, keyColumn]]) => [
            column,
            new Map((rows.get(refTable) || []).map((r) => [String(r[idColumn]), `→${r[keyColumn]}`])),
        ]),
    );
}

function normaliser(table, schema, side) {
    const day0 = side.day;
    const columns = keptColumns(table, schema.columns);
    const lookups = refLookups(table, side.rows);
    return (row) => {
        const out = {};
        for (const c of columns) {
            let v = row[c];
            if (v === null || v === undefined) {
                out[c] = null;
                continue;
            }
            if (lookups[c]) {
                out[c] = lookups[c].get(String(v)) || `→? ${v}`;
                continue;
            }
            if (DATE_TYPES.test(schema.types[c])) {
                const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v));
                v = (m && relativeDay(m[1], m[2], m[3], day0)) || String(v).slice(0, 10);
            } else if (typeof v === 'object') {
                v = normText(JSON.stringify(v), day0);
            } else if (typeof v === 'string') {
                v = normText(v, day0);
            }
            out[c] = v;
        }
        return out;
    };
}

// ---------------------------------------------------------------------------
// Comparison.

function multisetDiff(rowsA, rowsB, keyOf) {
    const counts = new Map();
    for (const r of rowsA) {
        const k = keyOf(r);
        const e = counts.get(k) || {row: r, n: 0};
        e.n++;
        counts.set(k, e);
    }
    const onlyB = [];
    for (const r of rowsB) {
        const k = keyOf(r);
        const e = counts.get(k);
        if (e && e.n > 0) e.n--;
        else onlyB.push(r);
    }
    const onlyA = [];
    for (const e of counts.values()) for (let i = 0; i < e.n; i++) onlyA.push(e.row);
    return {onlyA, onlyB};
}

/** Pair rows only in A with rows only in B that share the table's key: a changed row reads better than a missing and an extra one. */
function pairByKey(onlyA, onlyB, key) {
    if (!key) return {changed: [], onlyA, onlyB};
    const keyOf = (r) => JSON.stringify(key.map((c) => r[c]));
    const byKey = new Map();
    for (const r of onlyB) {
        const k = keyOf(r);
        if (!byKey.has(k)) byKey.set(k, []);
        byKey.get(k).push(r);
    }
    const changed = [];
    const restA = [];
    for (const a of onlyA) {
        const list = byKey.get(keyOf(a));
        if (list && list.length) {
            const b = list.shift();
            const columns = Object.keys({...a, ...b}).filter((c) => JSON.stringify(a[c]) !== JSON.stringify(b[c]));
            changed.push({key: Object.fromEntries(key.map((c) => [c, a[c]])), columns, a, b});
        } else {
            restA.push(a);
        }
    }
    const paired = new Set(changed.map((c) => c.b));
    return {changed, onlyA: restA, onlyB: onlyB.filter((r) => !paired.has(r))};
}

// The column that best says what kind of row a missing or extra one is.
const TELLING = ['setting_name', 'event_type', 'email_key', 'email_id', 'type', 'decision', 'role_id', 'stage_id', 'assoc_type', 'locale'];

function tellingColumn(columns) {
    return TELLING.find((c) => columns.includes(c)) || null;
}

function compareTable(table, sa, sb, sideA, sideB) {
    const rowsA = sideA.rows.get(table);
    const rowsB = sideB.rows.get(table);
    const common = sa.columns.filter((c) => sb.columns.includes(c));
    const commonSchema = {columns: common, types: sa.types};
    const a = rowsA.map(normaliser(table, commonSchema, sideA));
    const b = rowsB.map(normaliser(table, commonSchema, sideB));
    const keyOf = (r) => JSON.stringify(r);
    const {onlyA, onlyB} = multisetDiff(a, b, keyOf);
    // Pair on the first unique key both sides share and the comparison keeps.
    const kept = keptColumns(table, common);
    const key = sa.keys.find((k) => k.every((c) => kept.includes(c)) && sb.keys.some((kb) => kb.join() === k.join())) || null;
    const paired = pairByKey(onlyA, onlyB, key);
    const result = {
        table,
        countA: rowsA.length,
        countB: rowsB.length,
        onlyA: onlyA.length,
        onlyB: onlyB.length,
        columnsOnlyA: sa.columns.filter((c) => !sb.columns.includes(c)),
        columnsOnlyB: sb.columns.filter((c) => !sa.columns.includes(c)),
        key,
        telling: tellingColumn(common),
        changed: paired.changed,
        rowsOnlyA: paired.onlyA,
        rowsOnlyB: paired.onlyB,
    };
    result.differs = result.onlyA > 0 || result.onlyB > 0 || result.columnsOnlyA.length > 0 || result.columnsOnlyB.length > 0;
    return result;
}

// ---------------------------------------------------------------------------
// The dataset-facts tables (users, submissions) of both sides and their line diff.

function factsDiff(app, srcA, srcB) {
    const {factsFromDb, renderApp} = require('./dataset-facts.js');
    const render = (src) => renderApp(app, factsFromDb(app, src.db)).split('\n');
    const prev = process.env.PGOPTIONS;
    process.env.PGOPTIONS = '-c default_transaction_read_only=on';
    try {
        return interleave(lineDiff(render(srcA), render(srcB)));
    } finally {
        if (prev === undefined) delete process.env.PGOPTIONS;
        else process.env.PGOPTIONS = prev;
    }
}

/** A plain LCS line diff: [{op: ' ' | '-' | '+', line}]. */
function lineDiff(a, b) {
    const n = a.length;
    const m = b.length;
    const lcs = Array.from({length: n + 1}, () => new Int32Array(m + 1));
    for (let i = n - 1; i >= 0; i--) {
        for (let j = m - 1; j >= 0; j--) {
            lcs[i][j] = a[i] === b[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
        }
    }
    const out = [];
    let i = 0;
    let j = 0;
    while (i < n || j < m) {
        if (i < n && j < m && a[i] === b[j]) {
            out.push({op: ' ', line: a[i++]});
            j++;
        } else if (i < n && (j === m || lcs[i + 1][j] >= lcs[i][j + 1])) {
            out.push({op: '-', line: a[i++]});
        } else {
            out.push({op: '+', line: b[j++]});
        }
    }
    return out;
}

/** A line diff's changes for reading: in a block of as many - as + lines, each old line sits above its new one. */
function interleave(diff) {
    const out = [];
    for (let i = 0; i < diff.length; ) {
        if (diff[i].op === ' ') {
            out.push(diff[i++]);
            continue;
        }
        const block = [];
        while (i < diff.length && diff[i].op !== ' ') block.push(diff[i++]);
        const del = block.filter((d) => d.op === '-');
        const ins = block.filter((d) => d.op === '+');
        if (del.length === ins.length) del.forEach((d, k) => out.push(d, ins[k]));
        else out.push(...block);
    }
    return out;
}

// ---------------------------------------------------------------------------
// Output.

const MAX_VALUE = 70;

function short(v) {
    if (v === null) return 'NULL';
    const s = typeof v === 'string' ? v : JSON.stringify(v);
    const flat = s.replace(/\s+/g, ' ');
    return flat.length > MAX_VALUE ? `${flat.slice(0, MAX_VALUE - 1)}…` : flat;
}

/**
 * A changed value. Short ones print whole (`old → new`); a long text prints
 * only the changed words with a little context: `…context [-old-]{+new+} context…`.
 */
function valueChange(a, b, full) {
    const sa = a === null ? null : typeof a === 'string' ? a : JSON.stringify(a);
    const sb = b === null ? null : typeof b === 'string' ? b : JSON.stringify(b);
    if (sa === null || sb === null || (sa.length <= MAX_VALUE && sb.length <= MAX_VALUE)) {
        return `${full ? JSON.stringify(a) : short(a)} → ${full ? JSON.stringify(b) : short(b)}`;
    }
    const tokens = (s) => s.split(/(\s+|[^\w\s])/).filter((x) => x !== '');
    let ta = tokens(sa);
    let tb = tokens(sb);
    // Trim the common head and tail first, so the LCS runs on the middle only.
    let head = 0;
    while (head < ta.length && head < tb.length && ta[head] === tb[head]) head++;
    let tail = 0;
    while (tail < ta.length - head && tail < tb.length - head && ta[ta.length - 1 - tail] === tb[tb.length - 1 - tail]) tail++;
    const pre = ta.slice(0, head);
    const post = ta.slice(ta.length - tail);
    ta = ta.slice(head, ta.length - tail);
    tb = tb.slice(head, tb.length - tail);
    const ops = ta.length * tb.length > 4e6
        ? [...ta.map((line) => ({op: '-', line})), ...tb.map((line) => ({op: '+', line}))]
        : lineDiff(ta, tb);
    const all = [...pre.map((line) => ({op: ' ', line})), ...ops, ...post.map((line) => ({op: ' ', line}))];
    const CONTEXT = 30;
    const hunks = [];
    let i = 0;
    while (i < all.length) {
        if (all[i].op === ' ') {
            i++;
            continue;
        }
        let before = '';
        for (let k = i - 1; k >= 0 && all[k].op === ' ' && before.length < CONTEXT; k--) before = all[k].line + before;
        let text = '';
        while (i < all.length) {
            let j = i;
            let del = '';
            let ins = '';
            while (j < all.length && all[j].op !== ' ') {
                if (all[j].op === '-') del += all[j].line;
                else ins += all[j].line;
                j++;
            }
            text += `${del ? `[-${del}-]` : ''}${ins ? `{+${ins}+}` : ''}`;
            // join the next change when only a little unchanged text lies between
            let gap = '';
            let k = j;
            while (k < all.length && all[k].op === ' ') gap += all[k++].line;
            if (k < all.length && gap.length <= CONTEXT) {
                text += gap;
                i = k;
            } else {
                i = j;
                break;
            }
        }
        let after = '';
        for (let k = i; k < all.length && all[k].op === ' ' && after.length < CONTEXT; k++) after += all[k].line;
        hunks.push(`…${before.slice(-CONTEXT)}${text}${after.slice(0, CONTEXT)}…`.replace(/\s+/g, ' '));
    }
    const shown = full ? hunks : hunks.slice(0, 3);
    return `${shown.join(' ')}${shown.length < hunks.length ? ` (+${hunks.length - shown.length} more changes)` : ''}`;
}

function compactRow(row, {full = false} = {}) {
    return Object.entries(row)
        .filter(([, v]) => v !== null && v !== '')
        .map(([c, v]) => `${c}=${full ? JSON.stringify(v) : short(v)}`)
        .join(' ');
}

function groupRows(rows, column) {
    const groups = new Map();
    for (const r of rows) {
        const k = column ? short(r[column]) : '';
        if (!groups.has(k)) groups.set(k, []);
        groups.get(k).push(r);
    }
    return [...groups.entries()].sort((x, y) => y[1].length - x[1].length);
}

/** Up to n rows, spread over the groups so each kind is seen. */
function pickSamples(rows, column, n) {
    const groups = groupRows(rows, column).map(([, list]) => list);
    const picked = [];
    for (let round = 0; picked.length < n && groups.some((g) => g.length > round); round++) {
        for (const g of groups) {
            if (round < g.length && picked.length < n) picked.push(g[round]);
        }
    }
    return picked;
}

function renderRows(out, label, rows, t, n, full) {
    if (!rows.length) return;
    const groups = groupRows(rows, t.telling);
    const by = t.telling && groups.length > 1 ? ` by ${t.telling}: ${groups.map(([k, l]) => `${k || '(empty)'} ${l.length}`).join(', ')}` : '';
    out.push(`    ${label} (${rows.length})${by}`);
    const shown = full ? rows : pickSamples(rows, t.telling, n);
    for (const r of shown) out.push(`      ${compactRow(r, {full})}`);
    if (shown.length < rows.length) out.push(`      … ${rows.length - shown.length} more`);
}

function renderTable(t, n, full) {
    const out = [];
    out.push(`  ${t.table}  (A ${t.countA}, B ${t.countB}; only in A ${t.onlyA}, only in B ${t.onlyB})`);
    if (t.columnsOnlyA.length) out.push(`    columns only in A: ${t.columnsOnlyA.join(', ')}`);
    if (t.columnsOnlyB.length) out.push(`    columns only in B: ${t.columnsOnlyB.join(', ')}`);
    if (t.changed.length) {
        const shown = full ? t.changed : t.changed.slice(0, n);
        out.push(`    changed (${t.changed.length}, same ${t.key.join(', ')})`);
        for (const c of shown) {
            const k = Object.entries(c.key).map(([col, v]) => `${col}=${short(v)}`).join(' ');
            const what = c.columns.map((col) => `${col}: ${valueChange(c.a[col], c.b[col], full)}`).join('; ');
            out.push(`      ${k}: ${what}`);
        }
        if (shown.length < t.changed.length) out.push(`      … ${t.changed.length - shown.length} more`);
    }
    renderRows(out, 'only in A', t.rowsOnlyA, t, n, full);
    renderRows(out, 'only in B', t.rowsOnlyB, t, n, full);
    return out;
}

function renderText(result, args) {
    const out = [];
    const differing = result.tables.filter((t) => t.differs);
    const verdict = result.same
        ? `dataset-compare ${result.app}: the same after normalisation (${result.tables.length} tables compared, ${result.skipped.length} counted only)`
        : `dataset-compare ${result.app}: DIFFERENT — ${differing.length} of ${result.tables.length} tables differ` +
            `${result.tablesOnlyA.length + result.tablesOnlyB.length ? `, ${result.tablesOnlyA.length + result.tablesOnlyB.length} tables on one side only` : ''}` +
            `${result.sequences.length ? `, ${result.sequences.length} sequence${result.sequences.length === 1 ? '' : 's'} differ${result.sequences.length === 1 ? 's' : ''}` : ''}` +
            `${result.facts.changed ? ', the users/submissions tables differ' : ''}`;
    out.push(verdict);
    out.push(`  A: ${result.a.label} (built ${result.a.buildDay})`);
    out.push(`  B: ${result.b.label} (built ${result.b.buildDay})`);
    if (args.table) {
        const t = result.tables.find((x) => x.table === args.table);
        out.push('');
        if (!t) out.push(`  ${args.table}: ${result.skipped.find((s) => s.table === args.table) ? 'counted only (RULES.skipTables)' : 'no such table on both sides'}`);
        else if (!t.differs) out.push(`  ${t.table}: the same (${t.countA} rows)`);
        else out.push(...renderTable(t, args.samples, true));
        return out.join('\n');
    }
    if (result.tablesOnlyA.length) out.push(`  tables only in A: ${result.tablesOnlyA.join(', ')}`);
    if (result.tablesOnlyB.length) out.push(`  tables only in B: ${result.tablesOnlyB.join(', ')}`);
    out.push(`  counted only: ${result.skipped.map((s) => `${s.table} ${s.countA === s.countB ? s.countA : `${s.countA}/${s.countB}`}`).join(', ')}`);
    if (differing.length) {
        out.push('');
        out.push('Tables that differ (rows A / B; only in A / only in B after normalisation):');
        const width = Math.max(...differing.map((t) => t.table.length));
        for (const t of differing) {
            const cols = t.columnsOnlyA.length || t.columnsOnlyB.length ? '  (columns differ)' : '';
            out.push(`  ${t.table.padEnd(width)}  ${String(t.countA).padStart(5)} / ${String(t.countB).padEnd(5)}  ${String(t.onlyA).padStart(4)} / ${t.onlyB}${cols}`);
        }
        for (const t of differing) {
            out.push('');
            out.push(...renderTable(t, args.samples, false));
        }
    }
    if (result.sequences.length) {
        out.push('');
        out.push('Sequences (the next ID a new row gets) that differ:');
        for (const s of result.sequences) out.push(`  ${s.name}: A ${s.a ?? '(none)'}, B ${s.b ?? '(none)'}`);
    }
    out.push('');
    if (result.facts.error) {
        out.push(`Users and submissions (dataset-facts): not rendered (${result.facts.error})`);
    } else if (!result.facts.changed) {
        out.push('Users and submissions (dataset-facts): the same on both sides.');
    } else {
        out.push('Users and submissions (dataset-facts), - A + B:');
        for (const d of result.facts.diff) if (d.op !== ' ') out.push(`${d.op} ${d.line}`);
    }
    return out.join('\n');
}

// ---------------------------------------------------------------------------

function main() {
    const args = parseArgs(process.argv.slice(2));
    const started = Date.now();
    const specA = parseSource(args.a, 'a');
    const specB = parseSource(args.b, 'b');
    if (specA.kind === 'db' && specA.db === specB.db) usage('--a and --b name the same database');
    const fleet = datasetFleet(args.app, 1);
    const ctx = {fleet, creds: campaignCredentials(fleet), scratch: []};
    try {
        const srcA = openSource(specA, ctx);
        const srcB = openSource(specB, ctx);
        const schemaA = readSchema(srcA, ctx.creds);
        const schemaB = readSchema(srcB, ctx.creds);
        const dayOf = (src) => {
            const d = buildDay(src, ctx.creds);
            return {iso: d, t: d ? Date.parse(`${d}T00:00:00Z`) : null};
        };
        const dayA = dayOf(srcA);
        const dayB = dayOf(srcB);
        const both = [...schemaA.keys()].filter((t) => schemaB.has(t));
        const skipped = both.filter((t) => t in RULES.skipTables);
        const compared = both.filter((t) => !(t in RULES.skipTables) && (!args.table || t === args.table));
        const countsA = countRows(srcA, ctx.creds, skipped);
        const countsB = countRows(srcB, ctx.creds, skipped);
        // and the tables an installOrder reference resolves through
        const refTables = compared.flatMap((t) => Object.values((RULES.installOrder[t] && RULES.installOrder[t].refs) || {}).map(([r]) => r));
        const read = [...new Set([...compared, ...refTables])].filter((t) => both.includes(t));
        const sideA = {rows: readRows(srcA, ctx.creds, read), day: dayA.t};
        const sideB = {rows: readRows(srcB, ctx.creds, read), day: dayB.t};
        const tables = compared.map((t) => compareTable(t, schemaA.get(t), schemaB.get(t), sideA, sideB));
        const seq = (src) => new Map(psql(ctx.creds, src.db, 'SELECT sequencename, coalesce(last_value::text, \'\') FROM pg_sequences WHERE schemaname = \'public\'').map(([n, v]) => [n, v || null]));
        const seqA = seq(srcA);
        const seqB = seq(srcB);
        const sequences = args.table ? [] : [...new Set([...seqA.keys(), ...seqB.keys()])]
            .filter((s) => !Object.keys(RULES.skipTables).some((t) => s.startsWith(`${t}_`)))
            .filter((s) => seqA.get(s) !== seqB.get(s))
            .sort()
            .map((name) => ({name, a: seqA.get(name), b: seqB.get(name)}));
        let facts;
        try {
            const diff = args.table ? [] : factsDiff(args.app, srcA, srcB);
            facts = {changed: diff.some((d) => d.op !== ' '), diff};
        } catch (error) {
            facts = {changed: false, error: error.message.split('\n')[0]};
        }
        const result = {
            app: args.app,
            a: {source: srcA.spec, label: srcA.label, buildDay: dayA.iso},
            b: {source: srcB.spec, label: srcB.label, buildDay: dayB.iso},
            tablesOnlyA: args.table ? [] : [...schemaA.keys()].filter((t) => !schemaB.has(t)),
            tablesOnlyB: args.table ? [] : [...schemaB.keys()].filter((t) => !schemaA.has(t)),
            skipped: skipped.map((t) => ({table: t, countA: countsA[t], countB: countsB[t], why: RULES.skipTables[t]})),
            tables,
            sequences,
            facts,
            seconds: (Date.now() - started) / 1000,
        };
        result.same = !tables.some((t) => t.differs) && !result.tablesOnlyA.length && !result.tablesOnlyB.length && !sequences.length && !facts.changed;
        if (args.json) {
            const json = {...result, tables: result.tables.filter((t) => t.differs || args.table), facts: {...facts, diff: (facts.diff || []).filter((d) => d.op !== ' ')}};
            process.stdout.write(`${JSON.stringify(json, null, 2)}\n`);
        } else {
            process.stdout.write(`${renderText(result, args)}\n`);
        }
        return result.same ? 0 : 1;
    } finally {
        for (const db of ctx.scratch) {
            assertScratch(db);
            dropDatabase(db, ctx.creds);
        }
    }
}

process.stdout.on('error', (error) => {
    if (error.code !== 'EPIPE') throw error; // output piped into head: fine
});
try {
    process.exitCode = main();
} catch (error) {
    console.error(`dataset-compare: ${error.env ? '' : 'error: '}${error.message}`);
    process.exitCode = 2;
}
