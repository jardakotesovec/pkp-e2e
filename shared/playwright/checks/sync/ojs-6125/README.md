# pkp/ojs#6125: TaskTemplates More Actions menu

`line195-focus-wait.diff` applies on top of the PR's
`cypress/tests/integration/TaskTemplates.cy.js` (head `825986ec07`):
a focus wait after the auto-add "Yes" confirmation, before the Delete
call of `openActionsAndClick`.

Rerun (each variant copied into the OJS checkout as its own spec file
under `cypress/tests/integration/`, removed afterwards):

```bash
S=cypress/tests/data/10-ApplicationSetup/10-Installation.cy.js,cypress/tests/data/10-ApplicationSetup/20-CreateContext.cy.js
npm run cypress -- ojs --spec $S,cypress/tests/integration/<variant>.cy.js --cft 157 --label <x> --n <0-9>
```

Only the spec's first test counts; the later ones need the full data
suite's submissions ("Woods"). 2026-11-30, four rounds of three
variants side by side on the 4-core VM: `main` red 4/4 at line 195,
the PR green 4/4, the PR plus this diff green 4/4.

Second pass (same day): `lever-main.cy.js` and `lever-pr.cy.js` are
`main`'s and the PR's spec with a lever at the start of the first
test: the page's `setTimeout` wrapped so that only Reka `FocusScope`'s
focus return after a modal or dialog unmounts (a `setTimeout(…, 0)`
whose body reads `defaultPrevented` and `removeEventListener`) runs
400 ms late, and an assertion at the end that it fired. Four rounds:
`main` red 4/4 (3 at line 169, 1 at 195), the PR green 4/4. The PR
needs no wait at line 195: `line195-focus-wait.diff` is kept only as
the first pass's trial.

`ci-tally.sh` lists, for every test job of OJS `main`'s `ojs-main`
runs since a date, the Chrome version and the TaskTemplates line that
failed; `ci-tally-2026-11-30.tsv` is its output (2026-10-23 to
2026-11-26: Chrome 157 22 of 74 jobs red, 156 24 of 95, 155 4 of 47).
