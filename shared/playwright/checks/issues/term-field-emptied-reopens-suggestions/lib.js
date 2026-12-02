// Helpers for walk.js (U40 A23). Requiring this file runs nothing.
// SUBMISSIONS and the workflow opening follow the U40 A22 report's lib.js, copied so this folder
// stands alone.
const {idle} = require('../../../probe');

const T = 30_000;
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

/** The dataset submission each app's walk uses (unpublished, one version). */
const SUBMISSIONS = {
    ojs: {id: 4, title: 'Computer Skill Requirements for New and Existing Teachers: Implications for Policy and Practice'},
    omp: {id: 3, title: 'The Political Economy of Workplace Injury in Canada'},
    ops: {id: 1, title: 'The influence of lactation on the quantity and quality of cashmere production'},
};

/** A published item per app (one version), for MODE=leave's save on a published version. */
const PUBLISHED = {
    ojs: {id: 17, title: 'Antimicrobial, heavy metal resistance and plasmid profile of coliforms isolated from nosocomial infections in a hospital in Isfahan, Iran'},
    omp: {id: 14},
    ops: {id: 2},
};

/** Step 8's word per app: a stem of a keyword on a published item of the dataset. */
const TERMS = {ojs: 'social', omp: 'canadian', ops: 'social'};

/** Open a submission's workflow by address (the dashboard's "View") and its side menu's "Metadata". */
async function openMetadata(page, app, id) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial?workflowSubmissionId=${id}`));
    await idle(page);
    const entry = page.getByRole('link', {name: 'Metadata', exact: true}).first();
    await entry.waitFor({state: 'attached', timeout: T}).catch(() => {});
    if (!(await entry.isVisible().catch(() => false))) {
        await page.getByRole('link', {name: /^(Publication|Preprint)$/}).first().click();
    }
    await entry.click();
    await keywordsInput(page).waitFor({state: 'visible', timeout: T});
    await idle(page);
}

/** The English "Keywords" input of the Metadata form. */
const keywordsInput = (page) => page.locator('[id$="keywords-control-en"]').first();

/** The field box around the input (chips and input). */
const keywordsBox = (page) => keywordsInput(page).locator('xpath=ancestor::div[contains(@class,"pkpAutosuggest__inputWrapper")][1]');

/**
 * What the field shows now: its text, the open list's entries (in order, each with whether it is
 * highlighted), and the chips ("Remove …" buttons) in the field.
 */
async function fieldState(page) {
    const input = keywordsInput(page);
    const value = await input.inputValue().catch(() => null);
    const options = await page.getByRole('listbox').getByRole('option').evaluateAll((els) => els.map((el) => ({
        text: el.innerText.replace(/\s+/g, ' ').trim(),
        highlighted: el.classList.contains('autosuggest__results-item--highlighted') || el.getAttribute('data-headlessui-state') === 'active',
    }))).catch(() => []);
    const chips = await keywordsBox(page).getByRole('button', {name: /^Remove /}).evaluateAll((els) => els.map((el) => el.innerText.replace(/\s+/g, ' ').trim())).catch(() => []);
    const expanded = await input.getAttribute('aria-expanded').catch(() => null);
    return {value, listShown: options.length > 0, options, chips, ariaExpanded: expanded};
}

module.exports = {T, flat, SUBMISSIONS, PUBLISHED, TERMS, openMetadata, keywordsInput, keywordsBox, fieldState};
