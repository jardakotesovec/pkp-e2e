#!/usr/bin/env node
/**
 * @file bin/ore-shared-check.js
 *
 * Would `ore` break on the shared submodules `main` has moved?
 * (MAINTENANCE "The ore version", step 5.)
 *
 * `ore` has branches of its own only in ojs, pkp-lib and ui-library; every
 * other submodule of ojs (the bundled plugins, …) is shared, so a commit
 * there made for `main` reaches `ore` the day a port bumps `ore`'s pointer.
 * This compares, for each shared submodule, the pointer ojs `main` records
 * with the one ojs `ore` records and, when `main`'s is ahead, reads the
 * range `ore..main` of the submodule:
 *
 *  - every `PKP\…` / `APP\…` class the range's changed PHP files name
 *    (imports, trait uses, fully qualified names) is looked up in `ore`'s
 *    trees through pkp-lib's PSR-4 map: pkp-lib at `ore`'s pointer, ojs at
 *    the `ore` ref, another submodule at `ore`'s pointer of it, the
 *    submodule itself at `main`'s (it moves as one). A class `ore` lacks is
 *    MISSING: the plugin fails to load on `ore` (PluginRegistry drops it,
 *    the site stays up, the plugin is gone), as crossref-ojs `2eacd68`
 *    (`implements HasMetadataBlocks`) did against pkp-lib `ore` on
 *    2026-12-02;
 *  - the other changed files (templates, Blade, JS/Vue, schemas, locale,
 *    version.xml, migrations) are listed for the by-hand read: a method,
 *    hook, template, component or column `ore` lacks is not caught here.
 *
 *   node bin/ore-shared-check.js [--main-ref <rev>] [--ore-ref <rev>] [--json]
 *
 * Refs default to HEAD of the `main` ojs checkout (OJS_ROOT) and of
 * `checkouts/ore/ojs`; run it after `fetch-apps --update` of both. Missing
 * commits are fetched into the submodule clones. Exit 1 when a class is
 * MISSING or a pointer has diverged, 0 otherwise.
 */
const fs = require('fs');
const path = require('path');
const {execFileSync} = require('child_process');
const {REPO_ROOT, resolveApp} = require('./apps.js');

const OWN_BRANCHES = new Set(['lib/pkp', 'lib/ui-library']);

function git(dir, args, opts = {}) {
    try {
        return execFileSync('git', ['-C', dir, ...args], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 << 20}).replace(/\n$/, '');
    } catch (e) {
        if (opts.soft) {
            return null;
        }
        throw new Error(`git -C ${dir} ${args.join(' ')}: ${(e.stderr || e.message).trim()}`);
    }
}

function arg(name) {
    const i = process.argv.indexOf(name);
    return i > 0 ? process.argv[i + 1] : undefined;
}

/** The commit the ojs tree at `ref` records for `subPath`, or null. */
function pointer(repo, ref, subPath) {
    const line = git(repo, ['ls-tree', ref, '--', subPath], {soft: true});
    const m = line && line.match(/^160000 commit ([0-9a-f]{40})\t/);
    return m ? m[1] : null;
}

/** Submodule paths of the ojs tree at `ref`. */
function submodules(repo, ref) {
    const text = git(repo, ['show', `${ref}:.gitmodules`], {soft: true}) || '';
    return [...text.matchAll(/^\s*path\s*=\s*(\S+)/gm)].map((m) => m[1]);
}

/** A clone that has `sha`, fetching it into the first candidate when none does. */
function cloneWith(sha, candidates) {
    const dirs = candidates.filter((d) => fs.existsSync(path.join(d, '.git')));
    for (const d of dirs) {
        if (git(d, ['cat-file', '-e', `${sha}^{commit}`], {soft: true}) !== null) {
            return d;
        }
    }
    for (const d of dirs) {
        if (git(d, ['fetch', '-q', 'origin', sha], {soft: true}) !== null && git(d, ['cat-file', '-e', `${sha}^{commit}`], {soft: true}) !== null) {
            return d;
        }
    }
    return null;
}

/** Does `file` exist in `dir` at `sha`? */
function existsAt(dir, sha, file) {
    return git(dir, ['cat-file', '-e', `${sha}:${file}`], {soft: true}) !== null;
}

/**
 * Class names a PHP source names in the PKP\ and APP\ namespaces (comments
 * and the namespace line stripped), each with `atLoad` true when the class is
 * needed to declare the file's class (extends, implements, a trait use): a
 * missing one of those drops the whole plugin; a missing one used only in a
 * method body breaks only when that code runs.
 */
function classRefs(src) {
    const code = src
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/^\s*(\/\/|#(?!\[)).*$/gm, '')
        .replace(/^\s*namespace\s+[^;]+;/gm, '')
        .replace(/\\\\/g, '\\');
    const imports = new Map();
    const refs = new Set();
    const atLoad = new Set();
    const resolve = (name) => (name.includes('\\') ? name.replace(/^\\/, '') : imports.get(name) || name);
    for (const m of code.matchAll(/^use\s+(?!function\b|const\b)([^;]+);/gm)) {
        const body = m[1].trim();
        const group = body.match(/^([\w\\]+)\\\{([^}]*)\}$/);
        const items = group
            ? group[2].split(',').map((s) => `${group[1]}\\${s.trim()}`)
            : body.split(',').map((s) => s.trim());
        for (const item of items.filter(Boolean)) {
            const [fqcn, alias] = item.split(/\s+as\s+/i).map((s) => s.trim().replace(/^\\/, ''));
            imports.set(alias || fqcn.split('\\').pop(), fqcn);
            refs.add(fqcn);
        }
    }
    for (const m of code.matchAll(/^\s+use\s+([\w\\]+(?:\s*,\s*[\w\\]+)*)\s*[;{]/gm)) { // trait uses
        for (const name of m[1].split(',').map((s) => s.trim())) {
            refs.add(resolve(name));
            atLoad.add(resolve(name));
        }
    }
    for (const m of code.matchAll(/\b(?:class|interface|trait|enum)\s+\w+([^{;]*)\{/g)) { // extends / implements
        for (const name of m[1].replace(/\b(extends|implements)\b/g, ',').split(',').map((s) => s.trim()).filter(Boolean)) {
            refs.add(resolve(name));
            atLoad.add(resolve(name));
        }
    }
    for (const m of code.matchAll(/\\?\b((?:PKP|APP)\\[A-Za-z_][\w\\]*[A-Za-z0-9_])/g)) {
        refs.add(m[1]);
    }
    return [...refs].filter((r) => /^(PKP|APP)\\/.test(r)).map((name) => ({name, atLoad: atLoad.has(name)}));
}

/** pkp-lib's PSR-4 map (autoload and autoload-dev), each base relative to the ojs root, longest prefix first. */
function psr4(pkpDir, pkpSha) {
    const composer = JSON.parse(git(pkpDir, ['show', `${pkpSha}:composer.json`]));
    return [composer.autoload, composer['autoload-dev']]
        .flatMap((section) => Object.entries((section || {})['psr-4'] || {}))
        .map(([prefix, base]) => [prefix, path.posix.normalize(path.posix.join('lib/pkp', base)).replace(/\/?$/, '/')])
        .sort((a, b) => b[0].length - a[0].length);
}

/**
 * One side of the comparison: the ojs tree at `ref` with its pkp-lib and
 * submodules at the pointers that ref records. `has(cls, sub, subDir, subSha)`
 * says whether the class's file exists on that side, the submodule under
 * test read at `subSha` (`main`'s pointer on both sides: it moves as one).
 */
function side(repo, ref, otherRepo) {
    const pkpSha = pointer(repo, ref, 'lib/pkp');
    const pkpDir = cloneWith(pkpSha, [path.join(repo, 'lib/pkp'), path.join(otherRepo, 'lib/pkp')]);
    const map = psr4(pkpDir, pkpSha);
    const subs = submodules(repo, ref);
    const has = (cls, sub, subDir, subSha) => map
        .filter(([prefix]) => cls.startsWith(prefix))
        .map(([prefix, base]) => base + cls.slice(prefix.length).replace(/\\/g, '/') + '.php')
        .some((p) => {
            if (p.startsWith('lib/pkp/')) {
                return existsAt(pkpDir, pkpSha, p.slice('lib/pkp/'.length));
            }
            const owner = [sub, ...subs].find((s) => p.startsWith(`${s}/`));
            if (owner === sub) {
                return existsAt(subDir, subSha, p.slice(sub.length + 1));
            }
            if (owner) {
                const ptr = pointer(repo, ref, owner);
                const d = ptr && cloneWith(ptr, [path.join(repo, owner), path.join(otherRepo, owner)]);
                return Boolean(d) && existsAt(d, ptr, p.slice(owner.length + 1));
            }
            return existsAt(repo, ref, p);
        });
    return {pkpSha, has};
}

/** A long file list folded by its top two directories. */
function fold(files, max = 12) {
    if (files.length <= max) {
        return files.join(', ');
    }
    const groups = new Map();
    for (const f of files) {
        const key = f.split('/').slice(0, 2).join('/') + (f.split('/').length > 2 ? '/' : '');
        groups.set(key, (groups.get(key) || 0) + 1);
    }
    return [...groups].map(([k, n]) => (n > 1 ? `${k}… (${n})` : k)).join(', ');
}

function main() {
    const mainRepo = resolveApp('ojs').root;
    const oreRepo = path.join(REPO_ROOT, 'checkouts', 'ore', 'ojs');
    if (!fs.existsSync(path.join(oreRepo, '.git'))) {
        console.error('No ore checkout of ojs: npm run fetch-apps -- --line ore ojs');
        process.exit(2);
    }
    const mainRef = git(mainRepo, ['rev-parse', arg('--main-ref') || 'HEAD']);
    const oreRef = git(oreRepo, ['rev-parse', arg('--ore-ref') || 'HEAD']);
    const ore = side(oreRepo, oreRef, mainRepo);
    const onMain = side(mainRepo, mainRef, oreRepo);
    const orePkp = ore.pkpSha;

    const subs = submodules(mainRepo, mainRef).filter((p) => !OWN_BRANCHES.has(p));
    const results = [];
    for (const sub of subs) {
        const mainPtr = pointer(mainRepo, mainRef, sub);
        const orePtr = pointer(oreRepo, oreRef, sub);
        const r = {submodule: sub, main: mainPtr, ore: orePtr};
        results.push(r);
        if (!mainPtr) {
            continue;
        }
        if (!orePtr) {
            r.state = 'main only (ore has no such submodule)';
            continue;
        }
        if (mainPtr === orePtr) {
            r.state = 'same';
            continue;
        }
        const dir = cloneWith(mainPtr, [path.join(mainRepo, sub), path.join(oreRepo, sub)]);
        if (!dir || !cloneWith(orePtr, [dir])) {
            r.state = 'unreadable (a pointer could not be fetched)';
            r.flag = true;
            continue;
        }
        const ahead = git(dir, ['merge-base', '--is-ancestor', orePtr, mainPtr], {soft: true}) !== null;
        const behind = git(dir, ['merge-base', '--is-ancestor', mainPtr, orePtr], {soft: true}) !== null;
        if (behind) {
            r.state = 'ore ahead or level (holds main\'s commit)';
            continue;
        }
        if (!ahead) {
            r.state = 'diverged';
            r.flag = true;
        } else {
            r.state = 'main ahead';
        }
        r.commits = git(dir, ['log', '--oneline', '--no-decorate', `${orePtr}..${mainPtr}`]).split('\n').filter(Boolean);
        const changed = git(dir, ['diff', '--name-only', '--diff-filter=AMR', orePtr, mainPtr]).split('\n').filter(Boolean);
        r.manual = changed.filter((f) => !f.endsWith('.php') || /(^|\/)migrations?\//i.test(f));
        r.missing = [];
        const seen = new Set();
        for (const file of changed.filter((f) => f.endsWith('.php'))) {
            for (const {name: cls, atLoad} of classRefs(git(dir, ['show', `${mainPtr}:${file}`]))) {
                if (seen.has(cls)) {
                    continue;
                }
                seen.add(cls);
                // Only what main has and ore lacks is a divergence; a class absent
                // on both (another app's, behind an app check) is not.
                if (onMain.has(cls, sub, dir, mainPtr) && !ore.has(cls, sub, dir, mainPtr)) {
                    r.missing.push({class: cls, in: file, atLoad});
                }
            }
        }
        if (r.missing.length) {
            r.flag = true;
        }
    }

    const out = {main: mainRef, ore: oreRef, orePkpLib: orePkp, submodules: results};
    if (process.argv.includes('--json')) {
        console.log(JSON.stringify(out, null, 2));
    } else {
        console.log(`ojs main ${mainRef.slice(0, 10)} vs ore ${oreRef.slice(0, 10)} (pkp-lib ore pointer ${orePkp.slice(0, 10)})`);
        for (const r of results.filter((x) => x.state && x.state !== 'same')) {
            console.log(`\n${r.flag ? '!!' : '--'} ${r.submodule}: ${r.state}  ore ${(r.ore || '-').slice(0, 8)} -> main ${(r.main || '-').slice(0, 8)}`);
            for (const c of r.commits || []) {
                console.log(`     ${c}`);
            }
            for (const m of r.missing || []) {
                console.log(`   MISSING on ore: ${m.class}  (${m.atLoad ? 'declares the class: the plugin fails to load' : 'used in code: breaks when that code runs'}; ${m.in})`);
            }
            if (r.manual && r.manual.length) {
                console.log(`   read by hand: ${fold(r.manual)}`);
            }
        }
        const same = results.filter((x) => x.state === 'same').length;
        console.log(`\n${same} shared submodule(s) at the same commit on both.`);
    }
    process.exit(results.some((r) => r.flag) ? 1 : 0);
}

main();
