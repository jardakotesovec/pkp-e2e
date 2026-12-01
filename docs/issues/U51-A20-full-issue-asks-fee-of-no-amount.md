# A reader pressing a locked "Full Issue" is asked to pay an issue fee of no amount when only a membership fee is set

- **Severity** low
- **Effort** small
- **Kind** defect
- **Affects**
  - main: OJS
  - 3.5: OJS
  - 3.4: OJS (code)
  - 3.3: OJS (code)
- **Introduced** no PR (pkp bug 4169) · [a161d6c72b](https://github.com/pkp/ojs/commit/a161d6c72b4cb0ecfe2ce836a737f48b4bdaf590) · 2010-12-30 · michael-pkp (commit author)
- **Upstream** none found (2026-12-01)
- **Tracked in** spec U51 [A20](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U51-subscriptions.md#a20)
- **Checked** 2026-12-01, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5

Update 2026-12-01: a separate fault stops a paid "Association
Membership" from opening any galley on 3.4 and later
([its report](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/issues/U51-A33-paid-member-refused-restricted-galleys.md)). This report no longer counts on the membership
check to open the "Full Issue", the Summary names every signed-in
reader without a subscription, and "What goes with it" says how the two
fixes combine.

## Summary

On a subscription journal with an "Association Membership" fee and no
"Purchase Issue" fee, a signed-in reader without a subscription who
presses a locked "Full Issue" galley expects the "Subscriptions" page,
where an article galley in the same case leads. Instead they get the
payment method's page for a "Purchase Issue Fee" with no amount (with
the manual method: its payment instructions and "Send notification of
payment").

Pressing "Send notification of payment" tells the journal's contact
that a "Purchase Issue Fee" costing 0 is to be processed. Nothing is
charged or granted, and an article's galley still leads to
"Subscriptions".

## Impact

- **Lost:** the "Full Issue" galley's way to the "Subscriptions" page.
  Each press stores a pending payment of 0 in the `queued_payments`
  table, which no screen lists. The journal's contact gets an email
  only when the reader presses "Send notification of payment".
- **Who:** signed-in readers without a subscription, on a journal with
  payments enabled, an "Association Membership" fee and the "Purchase
  Issue" fee left empty or set to 0, every time they press a "Full
  Issue" galley.
- **Way round:** an article's galley leads to "Subscriptions", and the
  journal can set an issue fee. Neither helps a reader who already paid
  the membership: on 3.4 and later they are sent to this page too, and
  "Subscriptions" gives them nothing they paid for (Cause).

Low: nothing is granted, charged or lost, only a wrong page and a
pointless email. It would be medium if a reader had no other way to
the "Subscriptions" page.

## Steps to reproduce

Preconditions: PKP's default test dataset, OJS `main`. Set up through
the screens, signed in as `dbarnes`:

1. Settings › Distribution › "Access": choose "The journal will require
   subscriptions to access some or all of its contents." and press
   "Save".
2. Settings › Distribution › "Payments": tick "Enable", Currency "US
   Dollar", Payment Plugins "Manual Fee Payment", type any "Manual
   Payment Instructions", "Save".
3. "Payments" in the side menu › "Payment Types": "Association
   Membership" `7`, "Purchase Issue" and "Purchase Article" empty,
   "Save".
4. Issues › "Back Issues" › the arrow beside "Vol. 1 No. 2 (2014)" ›
   "Edit" › "Access": Access Status "Subscription", "Save".
5. Open the same issue's "Edit" again › "Issue Galleys" › "Create Issue
   Galley": label "PDF", upload any PDF file, "Save".

Steps:

1. Sign in as `ccorino` (a Reader with no subscription).
2. Open "Archives" › "Vol. 1 No. 2 (2014)" and press "PDF" under "Full
   Issue".
3. Press "Send notification of payment".
4. Back on the issue, press "PDF" under "Antimicrobial, heavy metal
   resistance and plasmid profile of coliforms…" (control).

**Expected.** As for the article in step 4, the "Subscriptions" page:
no issue fee is set, so there is nothing to buy for this issue.

**Observed.** Step 2 shows the "Manual Fee Payment" page:

```
Manual Fee Payment
Title   Purchase Issue Fee
<the manual payment instructions>
Send notification of payment
```

with no "Fee" line, and the `queued_payments` table now holds a
"Purchase Issue" payment of amount 0 for `ccorino`. Step 3 shows "Payment notification
sent", and the journal's contact (`rvaca@mailinator.com`) receives
"Manual Payment Notification":

```
A manual payment needs to be processed for the journal Journal of Public Knowledge and the user "ccorino". The item being paid for is "Purchase Issue Fee". The cost is 0 (USD).
```

Step 4 leads to the "Subscriptions" page. No request fails.

Control: with "Purchase Issue" `20` saved beside the membership fee,
step 2 shows the same page with "Fee 20.00 (USD)", which is right.

## Cause

[`IssueHandler::userCanViewGalley()`](https://github.com/pkp/ojs/blob/36e281175d624b98a653556e5aad53d4ef41dc97/pages/issue/IssueHandler.php#L289-L314)
enters its purchase branch on
`$paymentManager->purchaseIssueEnabled() || $paymentManager->membershipEnabled()`.
For a signed-in reader who has neither bought the issue nor a current
membership, its `else` always queues a `PAYMENT_TYPE_PURCHASE_ISSUE`
payment of `$journal->getData('purchaseIssueFee')` and shows the payment
form. With only a membership fee set, that fee is empty or 0, so the
payment is queued for 0 and the page has no amount. The rule it breaks:
a purchase is offered only while its fee is set. `purchaseIssueEnabled()`
(`purchaseIssueFee > 0`) says whether it is, and the `else` never asks
it.

The article side had the same `else` and was fixed in 2017:
[5918b34b09](https://github.com/pkp/ojs/commit/5918b34b0939893335a7e87dc8551f82bc6494f7)
("Check article purchases before queueing payment", for
`pkp/pkp-lib#2962` "Fix membership options") turned it into
[`elseif ($paymentManager->purchaseArticleEnabled())`](https://github.com/pkp/ojs/blob/36e281175d624b98a653556e5aad53d4ef41dc97/pages/article/ArticleHandler.php#L672),
so `ArticleHandler::userCanViewGalley()` falls through to the
"Subscriptions" page. The issue handler, written in
[a161d6c72b](https://github.com/pkp/ojs/commit/a161d6c72b4cb0ecfe2ce836a737f48b4bdaf590)
(2010) on the article handler's model, did not get the same change.

Reach:

- Payment methods: each gets the same queued payment of 0; only the
  manual method was driven. PayPal (code): `PaypalPaymentForm::display()`
  asks PayPal for a purchase of "0.00". What PayPal answers was not
  checked; if it refuses, the reader sees "A transaction error
  occurred. Please contact the journal manager for details."
- Members: on 3.4 and later the "current membership" half of the check
  reads `dateEndMembership`, which is always null there, so a reader
  who paid the membership reaches the same `else`
  ([A reader who has paid the "Association Membership" is refused restricted galleys like any other reader](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/issues/U51-A33-paid-member-refused-restricted-galleys.md)).
  That fault has its own cause and fix. On 3.3 a current member is let
  through (code).
- Stored data: the queued payments of 0 grant nothing, so nothing needs
  repair.
- Left out: in the same setup a signed-out visitor is sent to the Login
  page with "Subscription or issue purchase required…"
  (`payment.loginRequired.forIssue`). The `|| membershipEnabled()`
  condition selects that message, which offers an issue purchase the
  journal does not sell; the article handler's message does the same
  for articles. The recommended fix leaves that message as it is
  (Alternatives).

## Proposed fix

Proposal: give the issue handler the article handler's guard, so a
reader is sent to the payment page only while an issue fee is set and
otherwise falls through to the "Subscriptions" page
([fix.diff](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/full-issue-asks-fee-of-no-amount/fix.diff)):

```diff
                         if ($completedPaymentDao->hasPaidPurchaseIssue($userId, $issue->getId()) || (!is_null($dateEndMembership) && $dateEndMembership > time())) {
                             return true;
-                        } else {
+                        } elseif ($paymentManager->purchaseIssueEnabled()) {
                             // Otherwise queue an issue purchase payment and display payment form
```

It keeps what the branch is for, a reader who bought the issue still
opens the galley, and it leaves the two handlers alike.

Tried on `main`: with the fix, step 2 leads to the "Subscriptions"
page and no payment is queued. With an issue fee of 20 the fix changes
nothing: the page asks for "20.00 (USD)" and a signed-out visitor gets
the Login page, with the fix in and out.

**Alternatives:**

- Split the condition: enter the purchase branch on
  `purchaseIssueEnabled()` alone and check the membership before it.
  This also stops the signed-out visitor's Login page from offering an
  issue purchase (Cause, "Left out"): that visitor then gets
  `reader.subscriptionRequiredLoginText`. It moves more lines, among
  them the ones the membership fix rewrites, and the article handler
  would need the same change to stay alike. The team chooses between
  the two: the one-line fix for the payment page alone, or the split for
  the payment page and the Login message together. Not tried.
- Point the "Full Issue" links elsewhere in
  `templates/frontend/objects/issue_toc.tpl` when no issue fee is set.
  It leaves the handler queueing payments of 0 for anyone who opens the
  galley's address.

**What goes with it:**

- The diff applies to 3.5 as it stands. On 3.4 and 3.3 the line above
  reads `$user->getSetting('dateEndMembership', 0)` and 3.3's file is the
  tab-indented `pages/issue/IssueHandler.inc.php`, so the diff does not
  apply there; the same one-line change is made by hand.
- The fix proposed in
  [A journal restricting only PDFs shows its HTML galleys unlocked, then refuses them to readers without a subscription](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/issues/U51-A14-non-pdf-galley-shown-open-refused.md)
  touches the lines just above in the same method; the two diffs apply
  one after the other cleanly.
- The membership fix
  ([its report](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/issues/U51-A33-paid-member-refused-restricted-galleys.md))
  rewrites the membership check on the line just above. With both in, a
  paid member is let through before the new `elseif` and every other
  reader reaches it. The diff applied second needs its context updated;
  this change stays one line and does not depend on the membership fix.
- The guard: a U51 scenario with only a membership fee, a reader
  pressing a "Full Issue" galley and landing on "Subscriptions".

Small: one line in one handler and a short e2e scenario, and it can
land without the membership fix.

## Evidence

- Scripts: [`walk.js`](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/full-issue-asks-fee-of-no-amount/walk.js) (the steps) and [`neighbour.js`](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/full-issue-asks-fee-of-no-amount/neighbour.js) (an issue fee of 20 beside the membership fee), helpers in `lib.js` beside them, each after `npm run fleet-prep -- --feature <feature> --dataset <n> --reset`: `PROBE_FEATURE=<feature> PROBE_AGENT=<agent> node bin/probe.js ojs shared/playwright/checks/issues/full-issue-asks-fee-of-no-amount/walk.js` (3.5: `PKP_E2E_LINE=stable-3_5_0` in front of both).
- Fix: `node bin/try-fix.js apply shared/playwright/checks/issues/full-issue-asks-fee-of-no-amount/fix.diff ojs`, `walk.js` and `neighbour.js` (each after a reset), `revert`, `neighbour.js` again.
- Tips: OJS `main`
  [36e281175d](https://github.com/pkp/ojs/commit/36e281175d624b98a653556e5aad53d4ef41dc97)
  (lib/pkp 3e56836292); `stable-3_5_0`
  [39e61ecc49](https://github.com/pkp/ojs/commit/39e61ecc49d2512ea5fa735a22e7d57cbab19be7)
  (lib/pkp c0a2734ef7); `stable-3_4_0`
  [5562ca3959](https://github.com/pkp/ojs/commit/5562ca39593a382c713b6ff42f54720a860c2749);
  `stable-3_3_0`
  [93dbc583ca](https://github.com/pkp/ojs/commit/93dbc583cab80752a632aa626299648929cd7034).
  Dataset pkp/datasets 45d4a191 (2026-11-30), PostgreSQL; nothing here
  depends on the database.
- Code reads: `IssueHandler::userCanViewGalley()` and
  `ArticleHandler::userCanViewGalley()` on each line;
  `OJSPaymentManager::purchaseIssueEnabled()` and `membershipEnabled()`;
  the manual method's `paymentForm.tpl` (the "Fee" row only when an
  amount is set) and its `notify` handler. 3.4
  (`pages/issue/IssueHandler.php` L278–L302, the same `else`) and 3.3
  (`pages/issue/IssueHandler.inc.php` L236–L258, the same `else`); both
  lines' article handlers have the 2017 `elseif`.
- Introduced: `git log -S membershipEnabled()` on the issue handler; the
  blamed lines sit in the PSR-12 reformat 665ed1f925 (2021), and before
  it in a161d6c72b, "*4169* Issue galleys and purchase issue" (pkp's
  old bug tracker, no pull request). The article side's fix found with
  `git log -G 'elseif ?\(\$paymentManager->purchaseArticleEnabled'`;
  `pkp/ojs` lists no pull request for 5918b34b09.
- Upstream (searched 2026-10-01, again 2026-12-01; nothing new):
  `pkp/pkp-lib#11121` (open) is a
  server error on "Send notification of payment" on 3.4 and 3.5 with a
  fee set, which the walks here did not meet; `pkp/pkp-lib#4701`
  (closed) is about buying a membership. Neither is this fault.
- Code reads for the setup and PayPal: `purchaseIssueEnabled()` is
  `purchaseIssueFee > 0`, so a fee of 0 behaves as an empty one (walked
  with the box empty only); PayPal's `PaypalPaymentForm::display()`
  sends the queued amount formatted as "0.00".
- Not checked: what PayPal answers to a purchase of 0.00 (it needs the
  outside service).
