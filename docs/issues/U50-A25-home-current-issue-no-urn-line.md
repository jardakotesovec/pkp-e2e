# The journal home page's "Current Issue" leaves out the issue's "URN:" line

- **Severity** low
- **Effort** small
- **Kind** defect
- **Affects**
  - main: OJS
  - 3.5: OJS
  - 3.4: OJS (code)
  - 3.3: OJS (code; the "DOI:" line is left out too)
- **Introduced** `pkp/ojs#940` for `pkp/pkp-lib#1390` · [39838858c8](https://github.com/pkp/ojs/commit/39838858c8c42b5ad32e43100319261780c82c6c) · 2016-07-22 · Nate Wright (NateWr)
- **Upstream** none found (2026-12-02)
- **Tracked in** spec U50 [A25](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U50-issues.md#a25)
- **Checked** 2026-12-02, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5

## Summary

The "Current Issue" block on a journal's home page shows the same
table of contents as the issue's own page, including the issue's
"DOI:" line. It leaves out the issue's "URN:" line, though the issue
has a URN and its own page shows it. The home page's copy of the table
of contents is never given the list of identifier plugins that the
URN line comes from.

It affects journals that assign URNs to issues with the "URN" plugin,
which ships with OJS. Readers who want the URN have to open the issue.
The default theme was checked; the articles listed in the block show
no URN on either page.

## Impact

- **Lost**: nothing stored. A reader of the home page does not learn
  that the issue has a URN.
- **Who**: visitors of the home page of a journal with URNs on for
  issues.
- **Way round**: open the issue's page from the block's issue title or
  the header's "Current", which shows the "URN:" line.

Low: the URN is one click away.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for OJS `main` (`publicknowledge`). Its
  Vol. 2 No. 1 (2015) waits under Issues › "Future Issues", and the
  "URN" plugin is off.

Steps:

1. Sign in as `dbarnes`.
2. Open Settings › Website › "Plugins" and tick "URN".
3. Press the "URN" row's arrow, then "Settings". Under "Journal
   Content" tick "Issues". Type `urn:nbn:de:0000-` in "URN Prefix",
   leave "URN Suffix" on "Use default patterns.", choose `urn:nbn:de` in
   "Namespace", type `https://nbn-resolving.de/` in "Resolver URL" and
   press "Save".
4. Open Issues › "Future Issues", press the arrow of "Vol. 2 No. 1
   (2015)" and "Publish Issue". The window offers "Assign the URN
   urn:nbn:de:0000-jpkjpk.v2i1 to this issue", ticked. Press "OK".
5. Sign out. Press "Current" in the header: the issue's page.
6. Open the journal's home page and read the "Current Issue" block.

**Expected.** The "Current Issue" block shows the issue's "URN:" line
above "Published:", as the issue's page does.

**Observed.** The issue's page reads:

```
Vol. 2 No. 1 (2015)
URN: https://nbn-resolving.de/urn:nbn:de:0000-jpkjpk.v2i1
Published: 2026-12-02
```

The home page's block reads:

```
Current Issue
Vol. 2 No. 1 (2015)
Published: 2026-12-02
View All Issues
```

With DOIs on for issues as well (a prefix set and "Issues" ticked on
Settings › Distribution › "DOIs"), the block shows the issue's "DOI:"
line and still no "URN:" line.

## Cause

`IssueHandler::setupIssueTemplate()` (OJS `pages/issue/IssueHandler.php`)
is documented as setting up "all the required variables for
frontend/objects/issue_toc.tpl to function properly", but it leaves one
out: `pubIdPlugins`, the identifier plugins whose lines `issue_toc.tpl`
prints (its `{foreach from=$pubIdPlugins …}` at line 60). `view()`
assigns the list itself after calling the method (lines 141–142).
`IndexHandler::index()` (`pages/index/IndexHandler.php` line 118), which
sets up the home page's block, calls the method and assigns nothing
more, so the loop there has no plugin and prints no line. The "DOI:"
line shows because the template reads it from the issue's own
`doiObject` (line 82), not from a plugin. `current()` also assigns the
list (lines 112–113), but it never calls the method: with a current
issue it redirects to `view()`, and its own list only reaches the "No
Current Issue" page, which prints no identifier.

Commit 39838858c8 ("Add DOI and pub IDs to issue table of contents")
moved the identifier lines from `pages/issue.tpl` into `issue_toc.tpl`.
The home page already included `issue_toc.tpl`, but the plugin list
stayed with the issue page's handler, so the home page has never shown
these lines.

Reach:

- The home page's "Current Issue" in the default theme: the "URN:"
  line, and the line of any other identifier plugin (seen in the
  browser for the URN).
- Main's new Eidos theme: its home page block `homepage-blocks/issue-toc.blade`
  includes `components/issue-toc.blade`, which loops over the same
  `$pubIdPlugins` (code, not tried).
- The "Just published" issue email. With "Send an email about this to
  all registered users." left ticked in step 4, the publish queues an
  `IssuePublishedNotifyUsers` job; once the job runs (the dataset's
  configuration runs queued jobs at the end of web requests),
  `dbarnes@mailinator.com` receives "Just published: Vol. 2 No. 1 (2015)
  of Journal of Public Knowledge". Its table of contents comes from
  `IssueEmailVariable::getIssueToc()`, which renders `issue_toc.tpl`
  through the same method, and it has no "URN:" line. With the fix in,
  it has.
- On 3.3 the DOI was an identifier plugin too, so the 3.3 home page's
  block leaves out the "DOI:" line as well (code).

## Proposed fix

Assign the plugin list inside `setupIssueTemplate()`, which promises
everything `issue_toc.tpl` needs, and drop the copy in `view()` that it
makes redundant
([fix.diff](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/home-current-issue-no-urn-line/fix.diff)):

```diff
--- a/pages/issue/IssueHandler.php
+++ b/pages/issue/IssueHandler.php
@@ -136,10 +136,6 @@
         } else {
             self::setupIssueTemplate($request, $issue, $journal);
             $templateMgr->assign('issueId', $issue->getBestIssueId());
-
-            // consider public identifiers
-            $pubIdPlugins = PluginRegistry::loadCategory('pubIds', true);
-            $templateMgr->assign('pubIdPlugins', $pubIdPlugins);
             $templateMgr->display('frontend/pages/issue.tpl');
             event(new UsageEvent(assocType: Application::ASSOC_TYPE_ISSUE, context: $journal, issue: $issue));
         }
@@ -354,6 +350,8 @@
             'currentContext' => $journal,
             'currentJournal' => $journal,
             'includeIssuePublishDate' => true,
+            // the issue's public identifiers (e.g. URN), listed by issue_toc.tpl
+            'pubIdPlugins' => PluginRegistry::loadCategory('pubIds', true, $journal->getId()),
         ]);
 
         $locale = Locale::getLocale();
```

The journal's ID is passed as `PKPPubIdPluginHelper` passes it, so the
email's queued job, whose request may carry no journal, still loads the
journal's enabled plugins. `PluginRegistry::register()` skips a plugin
already registered, so the second load registers no hook twice.

Tried on `main`: with it, the home page's block shows "URN:
https://nbn-resolving.de/urn:nbn:de:0000-jpkjpk.v2i1" above
"Published:", the issue's page shows the line once as before, and the
email's table of contents gains the line. On a current issue that holds
no URN (Vol. 1 No. 2 (2014) before step 4), neither page shows a "URN:"
line, with the fix in or out.

- **Alternatives**: assigning `pubIdPlugins` in `IndexHandler::index()`
  as `view()` does fixes the home page alone and leaves the email, and
  any later caller, with the same gap.
- **What goes with it**: no stored data changes. `current()` keeps its
  own assignment, which is harmless. On `stable-3_5_0` the method is
  `_setupIssueTemplate()` with the same signature, so the same line
  goes in by hand. On `stable-3_4_0` and `stable-3_3_0` it is
  `_setupIssueTemplate($request, $issue, $showToc = false)`, with no
  `$journal` parameter; its first line sets
  `$journal = $request->getJournal()`, so the same assignment works
  after it. A regression check: the home page's "Current Issue" shows
  the issue's "URN:" line.

Small: one assignment moved into the method that its template relies
on.

## Evidence

- Kept script:
  [`shared/playwright/checks/issues/home-current-issue-no-urn-line/walk.js`](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/home-current-issue-no-urn-line/walk.js)
  (helpers in `lib.js` beside it), run on an install freshly loaded
  from PKP's default test dataset:
  `PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js ojs shared/playwright/checks/issues/home-current-issue-no-urn-line/walk.js`
  (3.5: `PKP_E2E_LINE=stable-3_5_0` in front). It takes steps 1 to 6
  through the screens and then reads the "Just published" email sent to
  `dbarnes@mailinator.com`. `WALK=neighbour` in front runs the control
  alone: steps 1 to 3, then the home page and the current issue Vol. 1
  No. 2 (2014), which holds no URN.
- The DOI-and-URN control under Observed is the kept script of the
  companion report
  ([`issue-doi-link-ampersand-opens-other-address/walk.js`](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/issue-doi-link-ampersand-opens-other-address/walk.js),
  U50 A24): its issue has a DOI and a URN; the home page's block showed
  the "DOI:" line alone, the issue's page "URN:" then "DOI:", on main
  and 3.5.
- The fix, tried on main: the Steps with it in; the control with it in
  and with it out.
- Tips: main OJS
  [1ecda99591](https://github.com/pkp/ojs/commit/1ecda99591ab1ec80e585e1ff776796c56f4f815)
  (lib/pkp 371581be02); 3.5 OJS
  [39e61ecc49](https://github.com/pkp/ojs/commit/39e61ecc49d2512ea5fa735a22e7d57cbab19be7)
  (lib/pkp c0a2734ef7); 3.4 OJS
  [5562ca3959](https://github.com/pkp/ojs/commit/5562ca39593a382c713b6ff42f54720a860c2749)
  (lib/pkp 5b230850d8); 3.3 OJS
  [93dbc583ca](https://github.com/pkp/ojs/commit/93dbc583cab80752a632aa626299648929cd7034)
  (lib/pkp 53192a9bd9). Dataset pkp/datasets f1926a14 (2026-12-02),
  PostgreSQL, PHP 8.3. The fault does not depend on the database.
- 3.5: the Steps taken on its install gave the same Observed, and the
  email without a "URN:" line.
- Code reads: `pages/index/IndexHandler.php` (`index()`) and
  `pages/issue/IssueHandler.php` (`current()`, `view()`,
  `setupIssueTemplate()`) on main; `_setupIssueTemplate()` and its
  callers on `stable-3_5_0`, `upstream/stable-3_4_0` and
  `upstream/stable-3_3_0` (the home page's call at
  `pages/index/IndexHandler.php` line 80 and `IndexHandler.inc.php` line
  62, no `pubIdPlugins`); `templates/frontend/pages/indexJournal.tpl`
  includes `issue_toc.tpl` on all four; `article_summary.tpl` prints no
  identifier; `classes/mail/variables/IssueEmailVariable.php` on main
  and 3.5 (3.4 builds no table of contents into the email); Eidos
  `plugins/themes/eidos/templates/components/homepage-blocks/issue-toc.blade`
  and `components/issue-toc.blade` line 109.
- Introduced: in 39838858c8's parent, `indexJournal.tpl` already
  included `issue_toc.tpl` and only `IssueHandler` assigned
  `pubIdPlugins` (since 2011). The GitHub API names `pkp/ojs#940` as the
  commit's PR.
- Upstream: searched pkp/pkp-lib, pkp/ojs and pkp/ui-library for a URN
  missing from the home page's current issue, `pubIdPlugins` with
  `IndexHandler` or `setupIssueTemplate`; nothing about this fault.
- Not checked: Eidos in the browser; themes from the Plugin Gallery
  (Health Sciences, Manuscript and others).
