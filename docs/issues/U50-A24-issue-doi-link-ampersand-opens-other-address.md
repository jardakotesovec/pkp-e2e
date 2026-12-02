# A reader pressing an issue's DOI or URN link that holds "&" or "'" reaches another address

- **Severity** low
- **Effort** small
- **Kind** defect
- **Affects**
  - main: OJS
  - 3.5: OJS
  - 3.4: OJS (code)
  - 3.3: OJS (code; the issue's page only)
- **Introduced** `pkp/ojs#940` for `pkp/pkp-lib#1390` · [39838858c8](https://github.com/pkp/ojs/commit/39838858c8c42b5ad32e43100319261780c82c6c) · 2016-07-22 · Nate Wright (NateWr)
- **Upstream** none found (2026-12-02)
- **Tracked in** spec U50 [A24](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U50-issues.md#a24)
- **Checked** 2026-12-02, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5

## Summary

When an issue's DOI or URN holds an "&", the issue's "DOI:" or "URN:"
line shows it correctly, but its link sends `&amp;` to the resolver in
place of the "&". When the DOI holds a "'", the link's address stops
just before it, ends in "&", and the rest of the DOI never reaches the
resolver. Either way the reader who presses the link asks doi.org or
the URN resolver for an identifier other than the issue's.

This happens on the issue's own page and in the "Current Issue" part of
the journal's home page. The reader can copy the identifier from the
line's text instead.

## Impact

- **Lost**: the link to the issue's DOI or URN. For the DOI
  `10.1234/jpk.v2i1&x'y` the link asks for `10.1234/jpk.v2i1&amp;x&`.
  No journal can give a DOI that form on the DOIs page, which refuses
  "&" and "'", so the resolver answers that the DOI is not found rather
  than opening another work. The stored DOI and URN are right.
- **Who**: visitors of an OJS journal whose issue DOIs or URNs hold "&"
  or "'". The default DOI format, a random eight-character suffix,
  never holds them. They come from a custom suffix pattern that holds
  the character ("Custom pattern - (not recommended)" for DOIs, or the
  URN plugin's pattern), or from a pattern using `%i` on an issue whose
  "Number" holds it, such as a double issue numbered "1&2". OMP and OPS
  have no issue pages.
- **Way round**: copy the identifier from the line's text into the
  resolver.

Low: only the link fails, for identifiers that only a custom pattern
or an unusual issue number produces. Journals that number double
issues "1&2" under a `%i` pattern would meet it on every such issue,
which would make it medium.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for OJS `main` (`publicknowledge`). Its
  Vol. 2 No. 1 (2015) waits under Issues › "Future Issues"; DOIs are on
  for articles only, with no prefix, and the "URN" plugin is off.

Steps:

1. Sign in as `dbarnes`.
2. Open Settings › Distribution › "DOIs" › "Setup". Under "Items with
   DOIs" tick "Issues". Type `10.1234` in "DOI Prefix". Under "DOI
   Format" choose "Custom pattern - (not recommended)". Under "Custom
   DOI Suffix Pattern" type `jpk.v%vi%i.%a` in "Submissions" (required
   while articles get DOIs) and `jpk.v%vi%i&x'y` in "Issues". Press
   "Save".
3. Open Settings › Website › "Plugins" and tick "URN".
4. Press the "URN" row's arrow, then "Settings". Under "Journal
   Content" tick "Issues". Type `urn:nbn:de:0000-` in "URN Prefix".
   Under "URN Suffix" choose "Use the pattern entered below…" and type
   `jpk.v%vi%i&u` in its "for issues" box. Choose `urn:nbn:de` in
   "Namespace", type `https://nbn-resolving.de/` in "Resolver URL" and
   press "Save". (Choosing the pattern raises a script error in the
   browser's console, a separate known fault,
   [U44 A11](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U44-identifiers.md#a11);
   "Save" still stores the settings.)
5. Open Issues › "Future Issues", press the arrow of "Vol. 2 No. 1
   (2015)" and "Publish Issue". The window offers "Assign the URN
   urn:nbn:de:0000-jpk.v2i1&u to this issue", ticked. Press "OK".
6. Sign out and open the journal's home page. Under "Current Issue",
   compare the "DOI:" line's text with its link's address (the
   browser's "Copy link address", or the page source).
7. Press "Current" in the header. On the issue's page
   (`/index.php/publicknowledge/issue/view/2`) do the same for the
   "URN:" and "DOI:" lines.

The test prefixes `10.1234` and `urn:nbn:de:0000-` are unknown to the
real resolvers, so pressing a link gives "not found" whether or not the
fault is there; the link's address is what shows it.

**Expected.** Each link's address is the address its line shows:
`https://doi.org/10.1234/jpk.v2i1&x'y` and
`https://nbn-resolving.de/urn:nbn:de:0000-jpk.v2i1&u`.

**Observed.** The lines show "DOI: https://doi.org/10.1234/jpk.v2i1&x'y"
and "URN: https://nbn-resolving.de/urn:nbn:de:0000-jpk.v2i1&u". The
links' addresses differ, the same on the home page and the issue's
page:

```
DOI link address:  https://doi.org/10.1234/jpk.v2i1&amp;x&#039;y
URN link address:  https://nbn-resolving.de/urn:nbn:de:0000-jpk.v2i1&amp;u
```

In the page source:

```html
<a href="https://doi.org/10.1234/jpk.v2i1&amp;amp;x&amp;#039;y">
<a href="https://nbn-resolving.de/urn:nbn:de:0000-jpk.v2i1&amp;amp;u">
```

Pressed, the DOI link asks doi.org for `10.1234/jpk.v2i1&amp;x&`: the
`#` of `&#039;` starts the address's fragment, which the browser does
not send. The URN link asks for `urn:nbn:de:0000-jpk.v2i1&amp;u`.

## Cause

`templates/frontend/objects/issue_toc.tpl` (OJS) escapes each resolver
address twice. Both identifier blocks assign the address through
`|escape`, then print it through `|escape` again inside `href`:

```smarty
{* line 63 *} {assign var="resolvingUrl" value=$pubIdPlugin->getResolvingURL($currentJournal->getId(), $pubId)|escape}
{* line 70 *} <a href="{$resolvingUrl|escape}">
{* line 84 *} {assign var="doiUrl" value=$doiObject->getData('resolvingUrl')|escape}
{* line 90 *} <a href="{$doiUrl|escape}">
```

The link text, printed as `{$doiUrl}`, is escaped once and reads right.
The `href` is escaped twice, because Smarty's `escape` encodes an
existing entity again: "&" becomes `&amp;amp;` and "'" becomes
`&amp;#039;`.

The DOI's address comes from `lib/pkp/classes/doi/DAO.php` line 110,
which fills `resolvingUrl` from `Doi::getResolvingUrl()`. That method
passes the DOI through `_doiURLEncode()`, which percent-encodes `%`,
`"`, `#`, space, `<`, `>` and `{`, so those characters survive the
second escape; "&" and "'" are left to it. The URN plugin's
`URNPubIdPlugin::getResolvingURL()` encodes nothing, so a URN's "&" and
"'" meet the same fault.

The double escape is in every release since OJS 3.0.0. Commit
39838858c8 ("Add DOI and pub IDs to issue table of contents") moved the
identifier lines from `pages/issue.tpl` into `issue_toc.tpl` and
escaped the assigned value as well as the `href`; OJS 2.4.x printed the
`href` with one escape. The 2022 DOI rework (`pkp/pkp-lib#7014`,
81664e1421) copied the pattern into the new "DOI:" block.

Reach:

- The issue's page (by ID, by URL Path, "Current"): both lines, seen in
  the browser.
- The home page's "Current Issue": the "DOI:" line, seen in the
  browser. Its "URN:" line is missing altogether, a separate fault
  ([U50 A25](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U50-issues.md#a25)).
- The "Just published" issue email renders the same template. Its
  table of contents showed neither line when tried (the "URN:" line for
  the reason of U50 A25; why the "DOI:" line is missing was not
  traced). If the email ever shows either line, its link has this
  fault, and this fix covers it.
- The other templates that print a resolver address escape it once:
  OJS `article_details.tpl` (the article's DOI and other identifiers),
  OMP `chapter.tpl` and `monograph_full.tpl`, OPS
  `preprint_details.tpl` and `preprint_summary.tpl` (code). Main's new
  Eidos theme prints the identifier plugins' addresses once in
  `components/issue-toc.blade` and has no issue "DOI:" block (code).
- Not this fault, though of the same kind: an announcement's breadcrumb
  escapes its title twice in pkp-lib's `breadcrumbs_announcement.tpl`
  ([U12 A24](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U12-announcements.md#a24)),
  another file with another fix.

## Proposed fix

Drop the second `|escape` from both `href` attributes, so each prints
the value the `{assign … |escape}` already escaped. This is how
`article_details.tpl` prints the same kind of value
([fix.diff](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/issue-doi-link-ampersand-opens-other-address/fix.diff)):

```diff
--- a/templates/frontend/objects/issue_toc.tpl
+++ b/templates/frontend/objects/issue_toc.tpl
@@ -67,7 +67,7 @@
 					</span>
 					<span class="id">
 						{if $resolvingUrl}
-							<a href="{$resolvingUrl|escape}">
+							<a href="{$resolvingUrl}">
 								{$resolvingUrl}
 							</a>
 						{else}
@@ -87,7 +87,7 @@
 					DOI:
 				</span>
 				<span class="id">
-					<a href="{$doiUrl|escape}">
+					<a href="{$doiUrl}">
 						{$doiUrl}
 					</a>
 				</span>
```

Tried on `main`: with it, each link's address is the address its line
shows, escaped once in the page source (`&amp;x&#039;y`). A URN holding
`"` and `<` stays escaped once (`&quot;u&lt;v`), and a DOI in the
default format keeps the same link.

- **Alternatives**: assigning the raw address and escaping at each
  print (`{$doiUrl|escape}` in the text too) is safer to read but
  differs from every sibling template; it is worth doing in all of them
  at once, not here alone. Encoding "&" and "'" in `_doiURLEncode()`
  would change the DOI's printed text and every other reader of
  `resolvingUrl` (the REST API, exports), and would not reach URNs.
- **What goes with it**: no stored data changes. Third-party themes
  that override `issue_toc.tpl` keep the fault until they take the
  change. The diff applies as written on `stable-3_5_0` and
  `stable-3_4_0`. On `stable-3_3_0` the DOI is an identifier plugin,
  so only the plugin loop's line 70 changes there, from
  `{$doiUrl|escape}` to `{$doiUrl}`. A regression check: an issue whose
  DOI holds "&" and one whose DOI ends in "'", each link's address read
  on the issue's page and the home page.

Small: one escape removed from two lines of one template.

## Evidence

- Kept script:
  [`shared/playwright/checks/issues/issue-doi-link-ampersand-opens-other-address/walk.js`](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/issue-doi-link-ampersand-opens-other-address/walk.js)
  (helpers in `lib.js` beside it), run on an install freshly loaded
  from PKP's default test dataset:
  `PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js ojs shared/playwright/checks/issues/issue-doi-link-ampersand-opens-other-address/walk.js`
  (3.5: `PKP_E2E_LINE=stable-3_5_0` in front). It takes steps 1 to 7
  through the screens, reads each link's `href` as the browser holds it
  and the page source with a GET of the same address, and presses each
  link with doi.org and nbn-resolving.de answered by a stand-in, so the
  address the browser asks for is recorded; it also reads the "Just
  published" email sent to `dbarnes@mailinator.com`. `WALK=neighbour`
  in front runs the control alone: steps 1 to 5 with "DOI Format" left
  on "Default" and the URN pattern `jpk.v%vi%i"u<v`, then the issue's
  page.
- The fix, tried on main: the Steps with it in; the control with it in
  and with it out. With it in, the control's URN
  `urn:nbn:de:0000-jpk.v2i1"u<v` stood in the source as
  `…jpk.v2i1&quot;u&lt;v` and its link asked for
  `…jpk.v2i1%22u%3Cv`, the browser's encoding of the URN as stored;
  with it out the source held `&amp;quot;u&amp;lt;v`. The
  default-format DOI (a random suffix such as `10.1234/xqme9328`) had
  the same link both times.
- The only page script error in the runs is U44 A11's "Cannot read
  properties of null (reading '1')" in the URN settings window.
- Tips: main OJS
  [1ecda99591](https://github.com/pkp/ojs/commit/1ecda99591ab1ec80e585e1ff776796c56f4f815)
  (lib/pkp 371581be02); 3.5 OJS
  [39e61ecc49](https://github.com/pkp/ojs/commit/39e61ecc49d2512ea5fa735a22e7d57cbab19be7)
  (lib/pkp c0a2734ef7); 3.4 OJS
  [5562ca3959](https://github.com/pkp/ojs/commit/5562ca39593a382c713b6ff42f54720a860c2749)
  (lib/pkp 5b230850d8); 3.3 OJS
  [93dbc583ca](https://github.com/pkp/ojs/commit/93dbc583cab80752a632aa626299648929cd7034)
  (lib/pkp 53192a9bd9). Dataset pkp/datasets f1926a14 (2026-12-02),
  PostgreSQL, PHP 8.3. The fault is in a template, not the database.
- 3.5: the Steps taken on its install gave the same Observed.
- Code reads: `issue_toc.tpl` lines 63, 70, 84, 90 on main and
  `stable-3_5_0`, and the same lines in `upstream/stable-3_4_0`;
  `upstream/stable-3_3_0` lines 63 and 70 (the DOI is an identifier
  plugin there, whose `DOIPubIdPlugin::getResolvingURL()` runs the same
  `_doiURLEncode()`); the 3.3 home page lists no identifier, so only the
  issue's page shows the fault there. `lib/pkp/classes/doi/DAO.php`
  `fromRow()` and `Doi.php` `getResolvingUrl()`, `_doiURLEncode()`;
  `plugins/pubIds/urn/URNPubIdPlugin.php` `getResolvingURL()`; Eidos
  `plugins/themes/eidos/templates/components/issue-toc.blade` lines
  109–124. A search of every OJS, OMP, OPS and pkp-lib template for a
  variable assigned with `|escape` and printed with `|escape` again
  found only lines 70 and 90 here. The templates that print an issue's
  stored identifier are `issue_toc.tpl` and Eidos's `issue-toc.blade`
  alone; the DOIs page's refusal of "&" and "'" in a typed DOI is
  `PKP\doi\Repository::validate()`, line 176, `/[^-._;()\/A-Za-z0-9]/`.
- Introduced: `git log -S'href="{$doiUrl|escape}"'` on `issue_toc.tpl`
  finds 39838858c8 (tag `ojs-3_0_0-0` is its first release; its parent,
  3.0 development code, printed the `href` once in `pages/issue.tpl`, as
  `ojs-2_4_8-5`'s `templates/issue/viewPage.tpl` does). Today's lines
  blame to 81664e1421, which renamed the variable and added the DOI
  block in the same pattern. The GitHub API names `pkp/ojs#940` as the
  commit's PR.
- Upstream: searched pkp/pkp-lib, pkp/ojs and pkp/ui-library for an
  issue DOI link with "&" or "&amp;", `issue_toc` with `escape` and
  `doiUrl`, a DOI escaped twice; nothing about this fault.
- Not driven: an issue "Number" holding "&" (code: a pattern's `%i` is
  the number as typed); the real resolvers; third-party themes; Eidos.
- Unverified: how many journals number issues with "&" or use a
  custom pattern holding "&" or "'".
