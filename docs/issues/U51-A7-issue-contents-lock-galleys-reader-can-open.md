# An issue's table of contents shows a padlock on galleys that editors, the article's author or a former subscriber under "Partial expiry" can open

- **Severity** low
- **Effort** medium
- **Kind** regression
- **Affects**
  - main: OJS
  - 3.5: OJS
  - 3.4: OJS (code)
  - 3.3: OJS (code)
- **Introduced**
  - the editorial roles: [687f30bda5](https://github.com/pkp/ojs/commit/687f30bda504fb092c951d58043869eaeebd66bc) (no pull request) · 2016-07-22 · Alec Smecher (asmecher)
  - "Partial expiry": `pkp/ojs#554` (the 3.0 reader interface) · [7b726d89f6](https://github.com/pkp/ojs/commit/7b726d89f6f2db9e4a6cc5aa030bab872336dd44) · 2015-08-05 · Alec Smecher (asmecher)
  - the article's author: not traced; this page never checked authors
    (the Kind rests on the two cases above, which showed right in OJS
    2.x)
- **Upstream** `pkp/pkp-lib#8175` (open), covering the editorial roles only
- **Tracked in** spec U51 [A7](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U51-subscriptions.md#a7)
- **Checked** 2026-12-01, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5

Update 2026-12-01: readers with a paid "Association Membership" are no
longer listed among the users this page misleads. On `main`, 3.5 and
3.4 a separate fault refuses members every galley
([pkp-e2e#1111](https://github.com/jardakotesovec/pkp-e2e/issues/1111)),
so this page's padlock does not mislead them; the Cause keeps members
for 3.3 only. The proposed fix now skips the per-article checks for
users who can open every galley, and keeps articles from other issues
locked in "Latest Publications".

## Summary

On a journal that requires subscriptions, an issue's table of contents
shows a padlock, and a screen reader announces "Requires Subscription",
on galley links that some users open when they press them:

- Editorial staff without a subscription (journal managers, editors,
  section editors, assistants such as copyeditors, and subscription
  managers) see every article's and the "Full Issue"'s links locked.
- The author of an article sees that article's links locked.
- On a journal set to "Partial expiry", a former subscriber keeps access
  to the issues published while the subscription ran. The table of
  contents still shows those issues' "Full Issue" locked, and an
  article whose own date falls inside the subscription too.

## Impact

- **Lost**: nothing; every galley named above opens when pressed.
- **Who**: editorial staff and authors on any subscription journal, and
  former subscribers on a journal set to "Partial expiry". It shows on
  the issue's page and on the current issue on the journal's home page.
- **Way round**: editors and authors can open the article's own page,
  which shows them the article's links without the padlock. The former
  subscriber has no such page for the "Full Issue": only pressing the
  link shows it opens.

Low: the wrong padlock costs a click, not access.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main`: OJS, `publicknowledge`. Its
  journal is open access and its issue "Vol. 1 No. 2 (2014)" is
  published with "The Signalling Theory Dividends" (author
  `amwandenga`) and "Antimicrobial, heavy metal resistance and plasmid
  profile of coliforms…", each with a "PDF". Both articles carry the
  date the dataset was built as their publication date, which is after
  2025-12-31, the end date of the subscription created in step 7.
- The dataset has no payments, no subscription and no "Full Issue"
  galley; steps 1 to 8 set them up.

As `dbarnes`:

1. Settings › Distribution › "Access": choose "The journal will require
   subscriptions to access some or all of its contents." and press
   "Save".
2. Issues › "Back Issues" › "Vol. 1 No. 2 (2014)" › "Edit" › "Access":
   choose "Subscription" under "Access Status" and press "Save".
3. In the same window, "Issue Galleys" › "Create Issue Galley": label
   "PDF", upload a PDF, "Save".
4. Settings › Distribution › "Payments": tick "Enable", choose "US
   Dollar" and "Manual Fee Payment", type "Pay by cheque" in "Manual
   Payment Instructions", "Save". (The subscription screens are on the
   "Payments" page, which the side menu shows only while payments are
   on.)
5. "Payments" › "Subscription Policies": fill "Name", "Email address"
   and "Mailing Address" (required), choose "Partial expiry", "Save".
6. "Subscription Types" › "Create New Subscription Type": "Online
   Year", currency USD, cost 40, format "Online", duration 12,
   "Individual", "Save".
7. "Individual Subscriptions" › "Create New Subscription": find and
   choose `ccorino`, type "Online Year", status "Active", start date
   2025-01-01, end date 2025-12-31, "Save".
8. Issues › "Back Issues" › "Vol. 1 No. 2 (2014)" › "Edit" › "Issue
   Data": type 2025-06-01 in "Date Published", "Save". The issue now
   dates from inside the subscription; its articles keep their own,
   later date.

Reading the issue as each user:

9. Open "Archives", then "Vol. 1 No. 2 (2014)". Look at the two
   articles' "PDF" links and the "Full Issue" "PDF".
10. Press "The Signalling Theory Dividends"'s "PDF", then (back on the
    issue's page) the other article's "PDF", then the "Full Issue" "PDF".
11. Open "The Signalling Theory Dividends" and look at its "PDF" link.
12. Sign out and repeat steps 9 and 10 as `dbuskins` (Section editor),
    `mfritz` (Copyeditor), `amwandenga` (the article's author, who also
    repeats step 11), `ccorino`, `zwoods` (a Reader with no
    subscription), and signed out.

**Expected.** A link the user can open shows its file icon, without
"Requires Subscription": for `dbarnes`, `dbuskins` and `mfritz` every
link; for `amwandenga` "The Signalling Theory Dividends"'s "PDF"; for
`ccorino` the "Full Issue" "PDF". Links the user cannot open keep the
padlock: every link for `zwoods` and the signed-out visitor.

**Observed.** On the issue's page every user sees the same three links:

```
Full Issue:                        PDF   (padlock; screen reader: "Requires Subscription")
The Signalling Theory Dividends:   PDF   (padlock; screen reader: "Requires Subscription")
Antimicrobial, heavy metal …:      PDF   (padlock; screen reader: "Requires Subscription")
```

Pressed, the links open as Expected says:

- `dbarnes`, `dbuskins` and `mfritz`: both articles' PDFs and the "Full
  Issue" open in the PDF viewer ("View of The Signalling Theory
  Dividends", "View of Vol. 1 No. 2 (2014)").
- `amwandenga`: his article's PDF opens; the other article and the
  "Full Issue" lead to "Subscriptions".
- `ccorino`: the "Full Issue" opens; both articles lead to
  "Subscriptions".
- `zwoods`: every link leads to "Subscriptions"; signed out, every link
  leads to the Login page.

At step 11 the article's own page shows `dbarnes` and `amwandenga` its
"PDF" with the file icon, without the padlock.

## Cause

The table of contents decides one access flag for the whole issue in
`IssueHandler::setupIssueTemplate()` (`pages/issue/IssueHandler.php`,
lines 417 to 453):

```php
$subscribedUser = $issueAction->subscribedUser($user, $journal);
…
'hasAccess' => !$subscriptionRequired ||
    $issue->getAccessStatus() == Issue::ISSUE_ACCESS_OPEN ||
    $subscribedUser || $subscribedDomain ||
    ($user && $completedPaymentDao->hasPaidPurchaseIssue(…))
```

`article_summary.tpl` (line 95) uses that flag for every article's
links, and `issue_toc.tpl` for the "Full Issue" links. It is narrower
than the checks that decide whether a galley opens:

- `IssueAction::subscribedUser()` admits the editorial roles and the
  article's authors through `Repo::submission()->canPreview()` only
  when it is given a submission. It checks "Partial expiry" only when
  it is given an issue or a submission. The table of contents passes
  neither, so the flag asks for a current subscription alone.
- `IssueHandler::userCanViewGalley()` opens a "Full Issue" galley for
  `allowedIssuePrePublicationAccess()` (manager, section editor,
  assistant, subscription manager) and for
  `subscribedUser($user, $journal, $issueId)`, which compares the subscription with the
  issue's publication date under "Partial expiry".
- The article page's `ArticleHandler::view()` passes the article to
  `subscribedUser()`: the roles, the article's authors and the
  article's own date under "Partial expiry", and a paid "Purchase
  Article". `ArticleHandler::userCanViewGalley()` admits the same
  users through its own `canPreview()` call.

`setupIssueTemplate()` also computes `issueExpiryPartial` and
`articleExpiryPartial`, but no template reads them. OJS 2.x's table of
contents read them; the 3.0 reader interface (7b726d89f6) replaced that
template and dropped them. In 687f30bda5 the pre-publication check in
`subscribedUser()` was put behind `$publishedArticle &&` to avoid a null
article. Before that, a call without an article still admitted the
editorial roles, so the table of contents showed them no padlock.

Reach:

- The issue's page (seen in the browser) and the current issue on the journal's home
  page (`IndexHandler` calls `setupIssueTemplate()`; code).
- A Subscription Manager without a subscription: the same path (code;
  the dataset has none).
- A former subscriber under "Partial expiry" whose article is dated
  inside the subscription: that article's links are also locked here
  and open when pressed (code; not walked, since both of the dataset's
  articles are dated after the subscription).
- A reader who bought one article: its links stay locked here, since
  the flag counts only an issue purchase (code; no payment completes on
  a test install).
- A reader with a paid "Association Membership", on 3.3 only: while
  the journal sets a membership fee and the member's
  `dateEndMembership` is in the future, both download handlers open the
  galleys, and neither this page nor the article page checks it
  (code). Later versions refuse members whatever this page shows
  ([pkp-e2e#1111](https://github.com/jardakotesovec/pkp-e2e/issues/1111)):
  on `main` and 3.5 both handlers read a date the user no longer
  loads; on 3.4 the article handler does the same, and the issue
  handler calls `User::getSetting()`, which 3.4's `User` no longer has,
  so a signed-in reader without a subscription who presses a "Full
  Issue" while an issue or membership fee is set gets a fatal error
  (code; `pkp/pkp-lib#11138`, fixed from 3.5).

## Proposed fix

Decide the table of contents' links with the checks the galleys
themselves use
([fix.diff](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/issue-contents-lock-galleys-reader-can-open/fix.diff)).
In `IssueHandler::setupIssueTemplate()`, the "Full Issue" flag follows
`IssueHandler::userCanViewGalley()`, and for a user who cannot open
every galley a per-article map follows `ArticleHandler::view()`; the
map replaces the unread partial-expiry block. `article_summary.tpl`
reads the map where it is set.

```php
// Every galley of the issue
$fullAccess = $issueAction->allowedIssuePrePublicationAccess($journal, $user) ||
    $issueAction->subscribedUser($user, $journal) ||
    $issueAction->subscribedDomain($request, $journal) ||
    ($user && $completedPaymentDao->hasPaidPurchaseIssue($user->getId(), $issue->getId()));
// The "Full Issue" galleys
'hasAccess' => !$subscriptionRequired ||
    $issue->getAccessStatus() == Issue::ISSUE_ACCESS_OPEN ||
    $fullAccess ||
    $issueAction->subscribedUser($user, $journal, $issue->getId()) ||
    $issueAction->subscribedDomain($request, $journal, $issue->getId())
// Each article's galleys
if ($subscriptionRequired && !$fullAccess) {
    foreach ($issueSubmissions as $issueSubmission) {
        $articleAccess[$issueSubmission->getId()] =
            $issueAction->subscribedUser($user, $journal, $issue->getId(), $issueSubmission) ||
            $issueAction->subscribedDomain($request, $journal, $issue->getId(), $issueSubmission) ||
            ($user && $completedPaymentDao->hasPaidPurchaseArticle($user->getId(), $issueSubmission->getId()));
    }
}
```

```smarty
{assign var="hasArticleAccess" value=$hasAccess}
{if isset($articleAccess)}
    {assign var="summaryArticleId" value=$article->getId()}
    {assign var="hasArticleAccess" value=0}
    {if isset($articleAccess.$summaryArticleId) && $articleAccess.$summaryArticleId}
        {assign var="hasArticleAccess" value=1}
    {/if}
{/if}
```

Tried on `main`: each user's links matched Expected, every press
landed as before, and `zwoods` and the signed-out visitor still saw
every link locked and were refused.

**Alternatives**

- Let `subscribedUser()` admit the roles again without a submission:
  fixes the editors, not the author or "Partial expiry", and changes a
  method other callers and the `IssueAction::subscribedUser` hook rely
  on.
- Read `articleExpiryPartial` in the template, as 2.x did: covers
  "Partial expiry" only.

**What goes with it**

- Cost: the map is built only for a user who cannot open every galley
  (no editorial role, current subscription, institutional access or
  paid issue), as the block it replaces was. Per article it asks, until
  one answers yes: `canPreview()`, a role query and an author
  stage-assignment query; an individual-subscription query, and under
  "Partial expiry" one more per publication of the article; one or two
  institutional-subscription queries (by domain, then by address), and
  under "Partial expiry" one or two more; a paid-article query. The
  `IssueAction::subscribedUser` and `IssueAction::subscribedDomain`
  hooks fire once per article. The role query gives the same answer
  for every article, and `allowedIssuePrePublicationAccess()` has
  already asked it before the loop. Hoisting it means asking only the
  author's stage assignment in the loop, a copy of half of
  `canPreview()`; the diff does not do that.
- "Latest Publications" on the home page (main only) shows the same
  template for articles of any issue, next to the current issue. The
  map holds only the current issue's articles, so the diff locks every
  other article there for a user without full access. Without that, a
  former subscriber whose subscription covered the current issue's date
  would see older articles unlocked and be refused when pressing them.
  That list still shows the padlock to an article's author and to a
  former subscriber whose subscription covered the article; it needs
  its own per-article check, left out. A reader who bought the current
  issue sees older articles there unlocked and is refused, as today.
  Search results hide galleys, so they are not touched.
- `subscriptionExpiryPartial`, `issueExpiryPartial` and
  `articleExpiryPartial` are no longer assigned; no template reads
  them. A theme with its own `article_summary.tpl` keeps the padlock
  until it reads `articleAccess`.
- Backport: `fix.diff` does not apply to 3.5 (`git apply --check` fails
  on both files). On 3.5, 3.4 and 3.3 the method is
  `_setupIssueTemplate()`, and `subscribedUser()` / `subscribedDomain()`
  take an article ID, not a submission (`main` changed that in
  0131f1cc30, `pkp/pkp-lib#13003`): the map passes
  `$issueSubmission->getId()`. 3.5's `article_summary.tpl` docblock
  differs by one line. 3.3's file is `IssueHandler.inc.php`.
- The test: an end-to-end check that on a restricted issue's page a
  Section Editor without a subscription sees no padlock.

Medium: two files, but a theme that overrides `article_summary.tpl`
must follow the new `articleAccess` to show the right padlock, and the
team must weigh the per-article queries on a public page.

## Evidence

- The Steps as a Playwright script:
  [walk.js](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/issue-contents-lock-galleys-reader-can-open/walk.js)
  (helpers in
  [lib.js](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/issue-contents-lock-galleys-reader-can-open/lib.js)),
  run with `PROBE_FEATURE=issues PROBE_AGENT=walk node bin/probe.js ojs shared/playwright/checks/issues/issue-contents-lock-galleys-reader-can-open/walk.js`.
  For each user it records every link's text, computed icon and
  screen-reader text on the issue's page, and where the presses land.
- The fix was tried on 2026-12-01: `node bin/try-fix.js apply shared/playwright/checks/issues/issue-contents-lock-galleys-reader-can-open/fix.diff ojs`,
  the walk on a freshly loaded `main` install with `PROBE_RUN=fix`,
  then `node bin/try-fix.js revert …` and the walk again without it.
  `zwoods` and the signed-out visitor are the neighbour the fix must
  leave locked.
- The Steps were taken in a browser on PostgreSQL, each install freshly
  loaded from pkp/datasets
  [45d4a191](https://github.com/pkp/datasets/commit/45d4a191fb4ae4b1d1614a9b3c625e94208fec12)
  (2026-11-30; both articles dated 2026-11-25), on 2026-12-01: `main`
  OJS 36e281175d (lib/pkp 3e56836292) and `stable-3_5_0` OJS
  39e61ecc49 (lib/pkp c0a2734ef7), with the same result at every step.
- Not walked: "Latest Publications" (the dataset has one published
  issue, so the list holds no article from another issue), a former
  subscriber whose article is dated inside the subscription, a bought
  article, and members on 3.3. Each rests on the code read named in
  the Cause.
- How the commits were found:
  `git log -S 'articleExpiryPartial' -- templates` ends at 7b726d89f6, which deleted the 2.x
  `templates/issue/issue.tpl` line
  `{if (… || ($subscriptionExpiryPartial && $articleExpiryPartial.$articleId))}`;
  `git log -G` on the guarded pre-publication check in
  `classes/issue/IssueAction.inc.php` ends at 687f30bda5 ("Fix null
  article object issue"). 82a94f79dd (2022, `pkp/pkp-lib#5299`) later
  replaced the check with `canPreview()` under the same guard.
- Related upstream: `pkp/pkp-lib#11874` and `#11894` (closed, fixed for
  3.5) were the institutional-address case of the same flag, and
  `#12291` added the issue to the flag's `subscribedDomain()` call.
- 3.4 and 3.3, by code, read from pkp's branches fetched on
  2026-12-01: OJS `stable-3_4_0` at 5562ca3959 (lib/pkp 875733ba76) and
  `stable-3_3_0` at 93dbc583ca (lib/pkp 6ef2dd2cdb).
  `_setupIssueTemplate()` calls `subscribedUser($user, $journal)` (3.4
  line 397, 3.3 line 357) and computes the unread partial-expiry flags;
  `subscribedUser()` checks the roles only with an article
  (`canPreview()` on 3.4, `allowedPrePublicationAccess()` on 3.3);
  `article_summary.tpl` uses `$hasAccess` (3.4 line 94, 3.3 line 88).
- The membership date, by code: 3.3 reads `dateEndMembership` with
  `User::getSetting()` in both `userCanViewGalley()` methods. 3.4's
  `IssueHandler::userCanViewGalley()` (line 291) calls `getSetting()`,
  which 3.4's `User`, `Identity` and `DataObject` do not define, and
  its `ArticleHandler` reads `getData()`; `main` and 3.5 read
  `getData()`, and their `lib/pkp/schemas/user.json` has no
  `dateEndMembership`. `pkp/pkp-lib#11138` is on `main` (59896b5714)
  and 3.5 (ed7ec323a8), not on `stable-3_4_0`.
