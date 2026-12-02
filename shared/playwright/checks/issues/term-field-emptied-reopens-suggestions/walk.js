// U40 A23 issue walk: a term field ("Keywords") emptied before its suggestions show.
// Spec: docs/specs/U40-publication-metadata.md, Rule 7b, register A23, footnote f-a23.
//
// MODE=walk (default) takes the report's steps 1 to 9 (Enter at step 6; MODE=leave takes Tab, a click
// and steps 10-11) on PKP's default test dataset: `dbarnes` opens the
// submission's Publication > "Metadata", clicks into "Keywords", types "t" and presses Backspace at
// once, waits a second, reads the field (text, list, highlighted entry), presses Enter and reads the
// chips; then reloads, opens "Metadata" again, types the app's stem ("social"; OMP "canadian"),
// erases it with Ctrl+A and Delete just after the field's lookup goes out, waits a second and reads
// the field. Last, the control: the stem typed, its suggestion left to show, then erased.
// MODE=nb is the neighbour check (run alone, with the fix in and out): the suggestions still come
// for a term typed after a quick erase, typed text still offers itself and its suggestion, Enter
// still adds the typed term, and text erased once its list has shown still closes the list.
// MODE=leave (run alone, on a freshly reset fleet) checks what else picks the highlighted entry of
// the list a quick erase opens: Tab out of the field, then (page reopened) a click on the page
// heading; then, on a published item (PUBLISHED in lib.js), a quick erase, the same pick and "Save",
// reading the keywords stored on that published version before and after.
// Each step records what it finds and goes on; nothing throws on an unexpected state. Only
// MODE=leave saves (the published item's Metadata).
//
//   npm run fleet-prep -- --feature <f> --dataset <n> --reset
//   [PKP_E2E_LINE=stable-3_5_0] [PROBE_RUN=<run>] [MODE=nb] PROBE_FEATURE=<f> PROBE_AGENT=<a> \
//     node bin/probe.js all shared/playwright/checks/issues/term-field-emptied-reopens-suggestions/walk.js
const {forEachApp, launch, signIn, screen, shot, record, loc, idle, sql} = require('../../../probe');
const {T, flat, SUBMISSIONS, PUBLISHED, TERMS, openMetadata, keywordsInput, fieldState} = require('./lib');

const MODE = process.env.MODE || 'walk';
const P = `a23-${MODE}`;

forEachApp(async (app) => {
    const sub = SUBMISSIONS[app.name];
    const stem = TERMS[app.name];
    const facts = {mode: MODE, app: app.name, line: app.line || 'main', submission: sub.id, stem};
    const fact = (k, v) => { facts[k] = v; console.log(`[${app.name} ${MODE}] ${k}: ${JSON.stringify(v).slice(0, 900)}`); };
    const {page, close} = await launch(app);
    const snap = async (name) => { record(`${P}-${name}`, await screen(page).catch((e) => ({error: flat(e.message)}))); await shot(page, `${P}-${name}`).catch(() => {}); };

    // Every term lookup the field sends: the term asked, when, and how many entries came back.
    const t0 = Date.now();
    const lookups = [];
    page.on('request', (rq) => {
        if (/\/vocabs\?/.test(rq.url()) && rq.method() === 'GET') {
            const u = new URL(rq.url());
            lookups.push({term: u.searchParams.get('term'), vocab: u.searchParams.get('vocab'), sentMs: Date.now() - t0, url: rq.url()});
        }
    });
    page.on('response', async (r) => {
        if (/\/vocabs\?/.test(r.url())) {
            const l = lookups.find((x) => x.url === r.url() && x.status === undefined);
            if (l) {
                l.status = r.status();
                l.answeredMs = Date.now() - t0;
                const body = await r.json().catch(() => null);
                l.entries = Array.isArray(body) ? body.map((e) => e.name) : flat(JSON.stringify(body), 200);
            }
        }
    });
    const lookupsSince = (n) => lookups.slice(n).map(({url, ...rest}) => rest);
    const waitLookupSent = (term, timeout = 5000) => page.waitForRequest(
        (rq) => /\/vocabs\?/.test(rq.url()) && new URL(rq.url()).searchParams.get('term') === term,
        {timeout}
    ).then(() => true).catch(() => false);
    const waitOption = (text, timeout = 10_000) => page.getByRole('listbox').getByRole('option', {name: text}).first()
        .waitFor({state: 'visible', timeout}).then(() => true).catch(() => false);

    try {
        await signIn(page, 'dbarnes');
        await openMetadata(page, app, sub.id);
        const input = keywordsInput(page);
        await loc(page, 'Metadata: the English "Keywords" input', input);
        fact('opened', await fieldState(page));
        await snap('1-metadata');

        if (MODE === 'walk') {
            // Steps 4-6: "t" and Backspace at once, a second's wait, Enter.
            let n = lookups.length;
            await input.click();
            await page.keyboard.press('t');
            await page.waitForTimeout(100);
            await page.keyboard.press('Backspace');
            await page.waitForTimeout(1000);
            await idle(page);
            await page.waitForTimeout(400);
            fact('A-afterErase', await fieldState(page));
            fact('A-lookups', lookupsSince(n));
            await snap('2-erased-at-once');
            await page.keyboard.press('Enter');
            await page.waitForTimeout(500);
            fact('A-afterEnter', await fieldState(page));
            await snap('3-after-enter');

            // Steps 7-9: reload, Metadata again, the stem erased just after its lookup goes out.
            await openMetadata(page, app, sub.id);
            fact('B-reopened', await fieldState(page));
            n = lookups.length;
            await input.click();
            const sent = waitLookupSent(stem);
            await input.pressSequentially(stem, {delay: 40});
            fact('B-lookupSent', await sent);
            await page.keyboard.press('Control+A');
            await page.keyboard.press('Delete');
            fact('B-justErased', await fieldState(page));
            await page.waitForTimeout(1000);
            await idle(page);
            await page.waitForTimeout(400);
            fact('B-afterErase', await fieldState(page));
            fact('B-lookups', lookupsSince(n));
            await snap('4-erased-while-loading');

            // Control: the stem typed, its suggestion left to show, then erased.
            await openMetadata(page, app, sub.id);
            n = lookups.length;
            await input.click();
            await input.pressSequentially(stem, {delay: 40});
            fact('C-suggestionShown', await waitOption(new RegExp(stem, 'i')).then(async () => {
                await page.waitForTimeout(600);
                return fieldState(page);
            }));
            await page.keyboard.press('Control+A');
            await page.keyboard.press('Delete');
            await page.waitForTimeout(1000);
            await idle(page);
            await page.waitForTimeout(400);
            fact('C-afterErase', await fieldState(page));
            fact('C-lookups', lookupsSince(n));
            await snap('5-control');
        }

        if (MODE === 'nb') {
            // 1. A quick erase, then a term typed: its suggestions still come.
            let n = lookups.length;
            await input.click();
            await page.keyboard.press('t');
            await page.waitForTimeout(100);
            await page.keyboard.press('Backspace');
            await page.waitForTimeout(150);
            await input.pressSequentially(stem, {delay: 40});
            await page.waitForTimeout(1500);
            await idle(page);
            await page.waitForTimeout(400);
            fact('N1-typedAfterQuickErase', await fieldState(page));
            fact('N1-lookups', lookupsSince(n));
            await snap('n1-typed-after-quick-erase');
            // 2. Enter adds the typed term (the list's first, highlighted entry).
            await page.keyboard.press('Enter');
            await page.waitForTimeout(500);
            fact('N2-afterEnter', await fieldState(page));
            await snap('n2-after-enter');
            // 3. A term typed and left to show its list, then erased: the list closes.
            n = lookups.length;
            await input.pressSequentially(stem, {delay: 40});
            await waitOption(new RegExp(stem, 'i'));
            await page.waitForTimeout(900);
            fact('N3-shown', await fieldState(page));
            await page.keyboard.press('Control+A');
            await page.keyboard.press('Delete');
            await page.waitForTimeout(1000);
            await idle(page);
            await page.waitForTimeout(400);
            fact('N3-afterErase', await fieldState(page));
            fact('N3-lookups', lookupsSince(n));
            await snap('n3-erased-after-shown');
            // 4. Backspace one letter at a time from a shown list: the shorter text's list comes.
            n = lookups.length;
            await input.pressSequentially(stem, {delay: 40});
            await waitOption(new RegExp(stem, 'i'));
            await page.waitForTimeout(900);
            for (let i = 0; i < stem.length - 2; i++) await page.keyboard.press('Backspace');
            await page.waitForTimeout(1500);
            await idle(page);
            await page.waitForTimeout(400);
            fact('N4-shortened', await fieldState(page));
            fact('N4-lookups', lookupsSince(n));
            await snap('n4-shortened');
        }

        if (MODE === 'leave') {
            const quickErase = async () => {
                await input.click();
                await page.keyboard.press('t');
                await page.waitForTimeout(100);
                await page.keyboard.press('Backspace');
                await page.waitForTimeout(1000);
                await idle(page);
                await page.waitForTimeout(400);
                return fieldState(page);
            };
            // L1: Tab out of the emptied field with the list open.
            fact('L1-afterErase', await quickErase());
            await page.keyboard.press('Tab');
            await page.waitForTimeout(600);
            fact('L1-afterTab', await fieldState(page));
            fact('L1-focus', await page.evaluate(() => { const a = document.activeElement; return a ? `${a.tagName.toLowerCase()} ${a.id || ''} ${(a.innerText || a.value || '').slice(0, 40)}` : null; }));
            await snap('l1-after-tab');
            // L2: page reopened, a click on the page heading instead.
            await openMetadata(page, app, sub.id);
            fact('L2-afterErase', await quickErase());
            await page.getByRole('heading', {name: /Metadata/}).first().click().catch((e) => fact('L2-clickError', flat(e.message, 200)));
            await page.waitForTimeout(600);
            fact('L2-afterClickAway', await fieldState(page));
            await snap('l2-after-click-away');
            // L3: a published item: quick erase, Tab, Save; the stored keywords before and after.
            const pub = PUBLISHED[app.name];
            const stored = () => {
                try {
                    const pid = sql(app, `select current_publication_id from submissions where submission_id = ${pub.id}`).trim();
                    return {
                        publicationId: pid,
                        status: sql(app, `select status from publications where publication_id = ${pid}`).trim(),
                        keywordsEn: sql(app, `select cves.setting_value from controlled_vocab_entry_settings cves join controlled_vocab_entries cve on cve.controlled_vocab_entry_id = cves.controlled_vocab_entry_id join controlled_vocabs cv on cv.controlled_vocab_id = cve.controlled_vocab_id where cv.symbolic = 'submissionKeyword' and cv.assoc_id = ${pid} and cves.setting_name = 'name' and cves.locale = 'en' order by cve.seq`).split('\n').filter(Boolean),
                    };
                } catch (e) { return {error: flat(e.message)}; }
            };
            fact('L3-storedBefore', stored());
            await openMetadata(page, app, pub.id);
            fact('L3-opened', await fieldState(page));
            fact('L3-banner', await page.getByText(/This version has been (published|posted)/).first().innerText().catch(() => null));
            fact('L3-afterErase', await quickErase());
            await page.keyboard.press('Tab');
            await page.waitForTimeout(600);
            fact('L3-afterTab', await fieldState(page));
            const saved = page.waitForResponse((r) => /\/publications\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
            await page.getByRole('button', {name: 'Save', exact: true}).first().click().catch((e) => fact('L3-saveError', flat(e.message, 200)));
            const resp = await saved;
            fact('L3-saveStatus', resp ? resp.status() : null);
            await page.waitForTimeout(800);
            await snap('l3-after-save');
            fact('L3-storedAfter', stored());
        }
    } catch (e) {
        fact('error', flat(e.message, 800));
        await snap('error');
    } finally {
        record(`${P}-facts`, facts);
        await close();
    }
});
