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
