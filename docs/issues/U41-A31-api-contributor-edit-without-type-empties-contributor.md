# A script's REST API edit of a contributor without its type empties an organization and breaks its submission and public pages

- **Severity** medium
- **Effort** small
- **Kind** regression
- **Crash** server
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: none (no contributor types)
  - 3.4: none (code; no contributor types)
  - 3.3: none (code; no contributor edit in the REST API)
- **Introduced** `pkp/pkp-lib#11765` for `pkp/pkp-lib#11378` · [52d3a0f8e7](https://github.com/pkp/pkp-lib/commit/52d3a0f8e70659ff8a1507068866a6abdeb8ec90) · 2025-11-11 · jyhein (jyhein)
- **Upstream** `pkp/pkp-lib#13877` (open, fix in PR `pkp/pkp-lib#13879`, not yet in main). The issue reports only the refused edit of a person; the PR's change fixes all three types.
- **Tracked in** spec U41 [A31](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U41-contributors-and-affiliations.md#a31)
- **Checked** 2026-12-01, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5

Update 2026-12-01: since `pkp/pkp-lib#11972` (merged 2026-11-23), a
person's edit without the type is refused instead of emptied, and an
organization's now breaks its submission's workflow and its public
pages.

## Summary

A script or integration that edits a contributor through the REST API
without naming the contributor type ("Person", "Organization or group"
or "Anonymous") gets the contributor emptied or the edit refused,
depending on the stored type. An organization is emptied and the edit
fails with a server error. From then on the submission's workflow shows
only an "Error" window, and on a published item the item's page fails
for every reader.

An anonymous contributor loses its email and country, and the API
answers success. A person's edit is refused with "This field is
required." for the email, even when the edit sends an email.

No screen sends such an edit, but every script written for 3.5, which
has no contributor types, does. Naming the type in the edit avoids all
three.

## Impact

- **Lost**: an organization's name, email, country, "Homepage URL",
  "Bio Statement" and institutions; an anonymous contributor's email
  and country. The submission's workflow cannot be opened, and a
  published item's article, book or preprint page answers a blank
  server error. Pages that list the item (an issue's table of contents,
  search results, the catalog, the preprint lists) print its authors
  the same way, so they fail too while it is listed (code).
- **Repair**: only an API edit that sends the type and the
  organization's name brings the workflow back (walked); the name sent
  without the type is emptied again (code). The other fields stay
  empty. No screen can repair it, since the workflow does not open.
- **Who**: scripts that edit contributors with the API key of a
  manager or an editor, of anyone assigned to the submission with
  permission to change its metadata, or of the submitting author while
  the version is unpublished. Every install on `main` offers
  "Organization or group" and "Anonymous" on the "Add Contributor"
  form, with no setting to turn on. No PKP screen or bundled plugin
  sends an edit without the type.
- **Way round**: send `"contributorType"` with its stored value in
  every edit, and send back the affiliations exactly as a `GET`
  returned them, since an edit that leaves them out removes them
  ([U41-A30](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/issues/U41-A30-api-contributor-edit-drops-affiliations.md)).
  Nothing in the answer says either is needed, and the edit leaves
  every other field it does not send unchanged.

Medium, at the top of it. One API edit takes a submission's workflow
and a published item's pages down, but only for an organization
contributor edited without the type. The refused person edits count
too: every 3.5 script that edits a person fails on `main`, but loudly,
with nothing lost and a way round, which is medium on its own. That
`main` is not released yet makes it cheaper to fix, not less severe.
It would be high if a widely used integration were found sending such
edits.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main`, context `publicknowledge`.
- `api_key_secret` set in the install's `config.inc.php` (section
  `[security]`); the dataset leaves it empty, and without it no API key
  can be made.
- `dbarnes`'s API key: as `dbarnes`, Profile › "API Key" › "Create API
  Key", and copy the key (`$KEY` below).

Submissions used (latest version unpublished):

| App | Organization's submission (publication) | Anonymous's and person's submission (publication), person (id), affiliation (id) |
|---|---|---|
| OJS | 7 "Developing efficacy beliefs in the classroom" (8) | 6 "Investigating the Shared Background Required for Argument" (7), Dana Phillips (13), University of Toronto (8) |
| OMP | 1 "The ABCs of Human Survival" (1) | 2 "The West and Beyond" (2), Alvin Finkel (2), Athabasca University (2) |
| OPS | 1 "The influence of lactation on the quantity and quality of cashmere production" (1) | 4 "Genetic transformation of forest trees" (5), Diaga Diouf (9), Alexandria University (7) |

`API` below is
`https://<install>/index.php/publicknowledge/api/v1/submissions`; the
steps use OJS's values, the table gives the others.

An organization:

1. Sign in as `dbarnes`, open submission 7, side menu "Contributors",
   "Add Contributor". Choose "Organization or group", type "ir1201c
   Research Group" in "Organization Name", `ir1201c-org@example.org` in
   "Email", choose "Canada", type `https://example.org/ir1201c` in
   "Homepage URL" and "ir1201c biography" in "Bio Statement", type
   "ir1201c Institute" under "Affiliations" and "Add", tick "Author",
   and "Save". The list shows "ir1201c Research Group".
2. Read the contributors, `curl -H "Authorization: Bearer $KEY" $API/7/publications/8/contributors`,
   and take the organization's `id` (`$ORG`) and `affiliations`.
3. Send a new email and the affiliations as read, without the type:

   ```
   curl -X PUT -H "Authorization: Bearer $KEY" -H "Content-Type: application/json" \
     -d '{"email":"ir1201c-new@example.org",
          "affiliations":[{"authorId":<ORG>,"id":<id>,"name":{"en":"ir1201c Institute","fr_CA":""},"ror":null,"rorObject":null}]}' \
     $API/7/publications/8/contributors/$ORG
   ```
4. Reload the submission's page.

**Expected**: step 3 answers 200 with the new email, and the name,
country, homepage URL, biography and institution kept; step 4 opens the
workflow, and "Contributors" lists "ir1201c Research Group".

**Observed**: step 3 answers

```
500 {"error":"PKP\\author\\Author::getFullName(): Return value must be of type string, null returned"}
```

and the database holds the organization with no name, email, country,
homepage URL or biography, and no institution. In step 4 an "Error"
window reads "PKP\author\Author::getFullName(): Return value must be of
type string, null returned" with "OK", and no workflow opens: both
`GET …/api/v1/submissions/7` requests answer 500. A `GET` of the
contributor answers the same 500. The server log has (PHP 8.3):

```
PHP Warning:  Undefined array key "contributorType" in …/lib/pkp/api/v1/submissions/PKPSubmissionController.php on line 2562
PHP Warning:  Array to string conversion in …/lib/pkp/lib/vendor/laravel/framework/src/Illuminate/Collections/Collection.php on line 266
production.ERROR: PKP\author\Author::getFullName(): Return value must be of type string, null returned
```

Sending `{"contributorType":"ORGANIZATION","organizationName":{"en":"ir1201c Research Group"}}`
then answers 200 and the workflow opens again; the other fields stay
empty.

An anonymous contributor:

5. Open submission 6, "Contributors", "Add Contributor". Choose
   "Anonymous", type `ir1201c-anon@example.org` in "Email", choose
   "Canada", tick "Author", and "Save".
6. Take its `id` (`$ANON`) from `$API/6/publications/7/contributors`
   and send a new country without the type:
   `curl -X PUT -H "Authorization: Bearer $KEY" -H "Content-Type: application/json" -d '{"country":"DE"}' $API/6/publications/7/contributors/$ANON`
7. Reload, "Contributors", "Edit" on the "Anonymous" row.

**Expected**: step 6 answers 200, and step 7 shows "Germany" and
`ir1201c-anon@example.org`.

**Observed**: step 6 answers 200 with `"email": null, "country": null`;
step 7 shows the row still "Anonymous", and its "Email" and "Country"
empty. The same request with `"contributorType":"ANONYMOUS"` added, on a
second anonymous contributor added the same way, saves "Germany" and
keeps the email.

A person:

8. Read Dana Phillips (`$API/6/publications/7/contributors/13`) and send
   a new given name with the affiliations as read, without the type:

   ```
   curl -X PUT -H "Authorization: Bearer $KEY" -H "Content-Type: application/json" \
     -d '{"givenName":{"en":"Dana Test","fr_CA":""},
          "affiliations":[{"authorId":13,"id":8,"name":{"en":"University of Toronto","fr_CA":""},"ror":null,"rorObject":null}]}' \
     $API/6/publications/7/contributors/13
   ```
9. Reload, "Contributors", "Edit" on Dana Phillips.

**Expected**: step 8 answers 200, and step 9 shows "Dana Test" with the
family name, email, country and institution kept.

**Observed**: step 8 answers `400 {"email":["This field is required."]}`;
step 9 shows "Dana" and everything as it was. The same request with
`"contributorType":"PERSON"` added saves the new given name and keeps
the rest.

An organization on a published item (OJS article 17, publication 18;
OMP book 5, publication 5; OPS preprint 2, publication 2):

10. An API client adds an organization to the published version. The
    "Author" role's id is 1 in all three apps (a `GET` of any
    contributor lists it under `contributorRoles`):

    ```
    curl -X POST -H "Authorization: Bearer $KEY" -H "Content-Type: application/json" \
      -d '{"contributorType":"ORGANIZATION","organizationName":{"en":"ir1201c Published Group"},
           "email":"ir1201c-pub@example.org","country":"CA","contributorRoles":[1]}' \
      $API/17/publications/18/contributors
    ```

    It answers 200 with the new contributor's `id` (`$PUB`), and the
    article page (`…/article/view/17`; OMP `…/catalog/book/5`, OPS
    `…/preprint/view/2`) lists "ir1201c Published Group".
11. Send a new email alone, without the type and without affiliations
    (this organization has none):
    `curl -X PUT -H "Authorization: Bearer $KEY" -H "Content-Type: application/json" -d '{"email":"ir1201c-pub-new@example.org"}' $API/17/publications/18/contributors/$PUB`
12. Open the article page again.

**Expected**: step 11 answers 200 with the new email, and step 12 lists
"ir1201c Published Group".

**Observed**: step 11 answers the same 500 as step 3, and step 12
answers 500 with a blank page; the server log has
`Uncaught TypeError: PKP\author\Author::getFullName(): Return value must be of type string, null returned`.

## Cause

`PKPSubmissionController::removeIrrelevantContributorTypeData()`
(pkp-lib `api/v1/submissions/PKPSubmissionController.php`, line 2562)
takes the type from the request only:

```php
$contributorType = $params['contributorType'];
// … ($nulledMProp: every form locale mapped to null)
$typeFields = Author::CONTRIBUTOR_TYPE_FORM_FIELDS;
$selectedTypeField = Arr::pull($typeFields, $contributorType);
$dataToRemove = collect($typeFields)->flatten()->diff($selectedTypeField)->unique();
```

With the key missing, `$contributorType` is null, and `Arr::pull()`
with a null key returns the whole array of every type's fields instead
of one type's. `diff()` then compares field names with arrays (the
"Array to string conversion" warnings), removes none, and every field
of every type lands in `$dataToRemove`: the given, family, preferred
public and organization names, the email, the country, the ROR ID, the
URL, the biography and the affiliations. Each is set to null in the
request, a multilingual one in every locale. For the affiliations,
`editContributor()` then sets an empty list, and `author\DAO::update()`
deletes them in `Repo::affiliation()->saveAffiliations()`.

What follows depends on the stored type, because
`Repo::author()->validate()` reads it when the request has no type. The
"Persons require an email" check `pkp/pkp-lib#11972` added
([19ca682321](https://github.com/pkp/pkp-lib/commit/19ca6823215ebedddaf56b902473b4e28bc7a32e)) takes
the stored type, `PERSON`, and the request's email, now null, and
refuses the edit with 400. For an organization and an anonymous
contributor nothing refuses it. The schema requires `contributorType`,
but on an edit `ValidatorFactory::required()` checks only the required
keys the request sends, so a request without the key passes, and
`Repo::author()->edit()` saves the nulls.

An organization saved with no name then breaks every reader of its
name. `Author::getFullName()` is typed `string` and returns
`getLocalizedOrganizationName()` for an organization, now null. The
edit's own answer, the contributor's `GET`, the submission's `GET`
(the workflow's first request) and the item's public page all call it,
so each answers a `TypeError` 500. Pages that list the item print its
authors through `PKPPublication::getAuthorString()`, which calls
`getFullName()` for each contributor: OJS's `article_summary.tpl`
(issue tables of contents, search results), OMP's
`monograph_summary.tpl` (the catalog) and OPS's `preprint_summary.tpl`
(code, not walked).

`removeIrrelevantContributorTypeData()` came with contributor types, to
clear the other types' fields when a contributor's type changes. It was
written for the contributor form, which always sends the type.
`editContributor()` calls it before anything checks the type.

Reach:

- `editContributor()` on all three apps: the shared pkp-lib controller,
  no app override.
- `addContributor()` (`POST …/contributors`) calls the method the same
  way. An add without the type logs the same warnings, but the required
  check then refuses it with 400
  `{"contributorType":["This field is required."]}`, so nothing is
  stored (code).
- A published version can be edited on `main`
  (`Repo::submission()->canEditPublication()`), and its page then fails
  for an organization (walked).
- A type sent empty (`null`) is refused with 400
  `{"contributorType":["This field is required."]}` and changes nothing
  (walked). A type sent that is not one of the install's types is U41
  [A33](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U41-contributors-and-affiliations.md#a33),
  in [U41-A29's report](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/issues/U41-A29-contributor-unknown-credit-degree-server-error.md),
  whose fix adds `Rule::in(ContributorType::getTypes())`; the fix below
  does not reach it.
- Other writers of contributors (`Repo::author()->edit()` from the ORCID
  handling, the native import) do not go through this method (code).

## Proposed fix

Proposed: when the edit leaves out the type, use the contributor's
stored type, as `validate()` already does for its email check. This is
what the open PR `pkp/pkp-lib#13879` does, so the team can review and
merge that PR rather than apply the diff below. The PR gives
`removeIrrelevantContributorTypeData()` the stored type as a fallback:

```php
// editContributor()
$this->removeIrrelevantContributorTypeData($params, $submission, $submissionContext, $author->getData('contributorType'));

// removeIrrelevantContributorTypeData(…, ?string $currentContributorType = null)
// A missing type is reported by the validation when adding a contributor
$contributorType = $params['contributorType'] ?? $currentContributorType;
if ($contributorType === null) {
    return;
}
```

The diff tried here
([fix.diff](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/api-contributor-edit-without-type-empties-contributor/fix.diff))
puts the stored type into the request instead, in `editContributor()`:

```diff
         $params = $this->convertStringsToSchema(PKPSchemaService::SCHEMA_AUTHOR, $illuminateRequest->input());
+        // A request that leaves out the type keeps the contributor's own, as it keeps every other field it leaves out;
+        // a type sent empty is still refused by validate()
+        if (!array_key_exists('contributorType', $params)) {
+            $params['contributorType'] = $author->getData('contributorType');
+        }
```

How the two differ, from the code:

- **A type sent as `null`**: both still refuse it with 400. The diff
  leaves the `null` in the request. The PR clears fields by the stored
  type but also leaves `$params['contributorType']` as `null`, which
  `ValidatorFactory::required()` refuses because the key is present.
- **`addContributor()`**: the diff leaves it as it is (warnings, then
  the 400). The PR passes no stored type there, so an add without the
  type returns early, without the warnings, and gets the same 400.
- **The two ORCID checks**: the ORCID-disabled branch in
  `editContributor()` and the "orcidMustBeRemoved" check in
  `validate()` both run only when `isset($params['contributorType'])`.
  With the diff they now run on every edit that leaves out the type. A
  person is untouched, since `PERSON` may hold an ORCID iD. An
  organization or anonymous contributor that still holds an ORCID iD
  would lose it with ORCID off, or have the edit refused with ORCID on.
  The PR leaves the request alone, so neither check runs on such an
  edit. This was not walked.
- The PR also carries the fixes for
  [U41-A30](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/issues/U41-A30-api-contributor-edit-drops-affiliations.md)
  (affiliations kept when not sent) and
  [U41-A20](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/issues/U41-A20-add-contributor-refused-hidden-fields.md)
  (the other types' fields cleared in the publication's languages).

The PR is the better form: it changes only what the method clears, not
what the request carries. In both, the method clears only the fields
of types the contributor is not (an organization's given and family
names, for example), and the contributor already holds those empty.

With the diff applied on `main`, all three Expected results held in all
three apps. Three neighbours gave the same results with the diff in and
out: the form's own "Save" with a changed given name; an edit changing
a person's type to "Organization or group", which still cleared the
person's names; and an edit sending the type as `null`, refused with
400 and nothing changed. The PR's head was walked against the same
three cases on OJS on 2026-11-25 and fixed them.

**Alternatives**:

- Return early from `removeIrrelevantContributorTypeData()` when no
  type is sent. One line that also quiets `addContributor()`, but an
  edit sending another type's field would then store it.
- Refuse an edit without the type with a 400, as a person's edit is
  refused today. The edit leaves every other field it does not send
  unchanged, and the type would be the one exception.

**What goes with it**:

- A test of `editContributor()`: an edit with only an email keeps an
  organization's name, and an edit with only a given name keeps a
  person's email, country and affiliations.
- Optionally, an "Organizations require a name" check in
  `validate()` beside "Persons require an email", so that no edit can
  store an organization `getFullName()` cannot name; whether an edit
  that names the type can send the name empty was not tried.
- No data repair: `main` is not released, and an emptied contributor's
  old values survive only in an earlier version, where one exists.
- With the diff instead of the PR,
  [U41-A30](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/issues/U41-A30-api-contributor-edit-drops-affiliations.md)
  stays: an edit that leaves out the affiliations still removes them.

Small: a few lines in the shared controller, already written in an
open PR, and a test.

## Evidence

- Kept script:
  [walk.js](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/api-contributor-edit-without-type-empties-contributor/walk.js)
  with `lib.js` beside it, on an install freshly loaded from PKP's
  default test dataset (pkp/datasets 45d4a191, 2026-11-30). Modes
  `steps` (steps 1 to 9 with their controls), `published` (steps 10 to
  12) and `neighbour` (the fix's neighbours):
  `PROBE_FEATURE=<feature> node bin/probe.js all <walk.js> <mode>` after
  `npm run fleet-prep -- --feature <feature> --dataset <n> --reset`.
- Branch tips walked, on PostgreSQL: main OJS 36e281175d, OMP 627e18273,
  OPS f1d90ebc59 (pkp-lib 3e56836292 in all three, with
  `pkp/pkp-lib#11972`); stable-3_5_0 OJS 39e61ecc49, OMP ba0940440, OPS
  36393b60f6 (pkp-lib c0a2734ef7). MySQL not checked; nothing here
  depends on the database.
- 3.5 walked with `steps`: the "Add Contributor" form has no
  "Contributor Type", so steps 1 to 7 cannot be taken; step 8 answered
  200, saved "Dana Test" ("Alvin Test", "Diaga Test") and kept the rest.
  The code agrees: 3.5's `editContributor()` has no
  `removeIrrelevantContributorTypeData()` and its author schema no
  `contributorType`. 3.4 (pkp-lib 875733ba76, OJS 5562ca3959), code: no
  `contributorType` in `schemas/author.json`; `editContributor()` in
  `PKPSubmissionHandler.php` passes the request to
  `Repo::author()->edit()`, which merges it. 3.3 (pkp-lib 6ef2dd2cdb,
  OJS 93dbc583ca), code: no contributor routes in
  `PKPSubmissionHandler.inc.php`.
- Introduced: blame on `$contributorType = $params['contributorType'];`,
  on both calls of the method and on the `match` in
  `Author::getFullName()` gives 52d3a0f8e7, which added them; the GitHub
  API names `pkp/pkp-lib#11765` as its merged PR. The person's refusal
  comes from the "Persons require an email" check, blamed to
  19ca682321 (`pkp/pkp-lib#11972`, merged 2026-11-23 as d03b7729f6).
- Fix: `node bin/try-fix.js apply <fix.diff> ojs omp ops`, then `steps`,
  and `neighbour` with the diff in and after the revert.
- The PR: its patch read at head 8f429d1760 (2026-12-01).
  [edit-without-type.js](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/sync/pkp-lib-13879/edit-without-type.js)
  walked that head on OJS on 2026-11-25: the person, organization and
  anonymous edits without the type saved, a type sent `null` was refused.
  The ORCID comparison is a code read of `editContributor()` (the
  ORCID-disabled branch), `Repo::author()->validate()` and
  `ContributorType::getTypesWithOrcid()` (`PERSON` only).
- Listing pages, code: `PKPPublication::getAuthorString()` maps every
  contributor through `getFullName()`; OJS `article_summary.tpl` (used
  by `issue_toc.tpl` and `search.tpl`), OMP `monograph_summary.tpl` and
  OPS `preprint_summary.tpl` print it. Bundled plugins: none calls the
  contributors endpoint (a search of `plugins/` in the three apps).
- Upstream: `pkp/pkp-lib#13877` and its PRs read 2026-12-01; searched
  pkp/pkp-lib, pkp/ojs and pkp/ui-library for the contributor type, the
  organization's `getFullName()` error and
  `removeIrrelevantContributorTypeData`.
- Recovery from an earlier version, code: `Repo::publication()->version()`
  clones each author into new rows of the new version, so an edit of
  the latest version leaves the earlier versions' contributors as they
  were.
- Not driven: the listing pages; the public page after the
  organization's recovery; the add request without the type; the
  requests with an author's key; an organization holding an ORCID iD;
  an edit naming the organization type with an empty name; the PR on
  OMP and OPS; steps 10 to 12 on 3.5 (no contributor types).
  Third-party integrations were not searched for.
