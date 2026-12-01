# An author's payment link gives a blank error page, or still collects the fee, after the journal stops payments

- **Severity** medium
- **Effort** small
- **Kind** defect
- **Crash** server
- **Affects**
  - main: OJS
  - 3.5: OJS
  - 3.4: OJS (code)
  - 3.3: OJS (code)
- **Introduced** `pkp/ojs#1624` for `pkp/pkp-lib#1816` · [a0be5199b0](https://github.com/pkp/ojs/commit/a0be5199b0b53ec26faafc7722b97f4eaf6906ae) · 2017-10-23 · Alec Smecher (asmecher); the membership page's crash: no PR, also for `pkp/pkp-lib#1816` · [4ac6daeac9](https://github.com/pkp/ojs/commit/4ac6daeac98ff7920a3a7a87c80ea6b6bea57cfc) · 2017-10-06 · Alec Smecher (asmecher)
- **Upstream** `pkp/pkp-lib#9033` (open PR, which would not fix this: it turns `PaymentManager::getPaymentForm()`'s `false` into an exception, still a server error, and leaves the pages that call it unchanged) (2026-12-01)
- **Tracked in** spec U52 [A3](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U52-payments-and-apcs.md#a3), [A9](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U52-payments-and-apcs.md#a9)
- **Checked** 2026-12-01, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5

Update 2026-12-01: on a journal that has only unticked "Enable", the
membership page also gives the blank page, from a different server
error (new step 10). The code shows that on a PayPal journal with
"Enable" unticked the author can still pay the fee, so the severity is
now medium. The fix is unchanged.

## Summary

A journal requests its publication fee from an author, then stops
taking payments. If it empties "Manual Payment Instructions" (or
PayPal's "Account Name"), the author's "Tasks" link and the link in the
"Payment Request Notification" email fail on the server with a blank
page. If it unticks "Enable" instead, the same links still ask for the
fee: with manual payment, "Send notification of payment" still emails
the journal, and with PayPal the author can still pay.

The author expects to be told that the fee is no longer due. The fee
no longer holds back publication, but a PayPal author can be charged a
fee the journal no longer collects, and the journal has to refund it
outside the journal's site. The request stays on the author's task
list, and nobody can clear it while payments are off.

The membership payment page (the journal's address followed by
"user/payMembership", reached only by typing it) gives the same blank
page to a signed-in user in two cases. One is a journal whose payments
were never set up, which is every journal until a manager sets them
up. The other is a journal that has unticked "Enable".

## Impact

- **Lost.** With PayPal and "Enable" unticked, the author can pay a
  fee the journal no longer collects (read in the code), and only a
  refund in PayPal undoes it. With manual payment nothing is lost: the
  journal gets a payment notice it cannot record in the journal's
  site.
- **Who.** An author asked for the publication fee, on a journal that
  then unticks "Enable" or empties its payment method's setting. The
  membership page reaches any signed-in user who types its address.
- **Way round.** The author can ignore the request; the article can be
  published without the fee. The editor cannot clear it: the
  workflow's "Payments" menu ("Publication Fee": "Waived", "Paid",
  "Unpaid") shows only while payments are on, and the task goes only
  once the fee is paid.

Medium: in a rarely met setup, a journal that requested a fee and then
stopped payments, PayPal can still charge the author a fee that is no
longer due, and only a refund outside the journal's site undoes it. It
would be low if no payment could go through.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main`: OJS. Payments are off in it.
- Submission 7, "Developing efficacy beliefs in the classroom", by
  `dsokoloff`, is in Review.

A journal whose payments are not set up:

1. Sign in as `dsokoloff`. Type the journal's address followed by
   `user/payMembership`
   (`/index.php/publicknowledge/en/user/payMembership`).

Requesting a fee:

2. Sign in as `dbarnes`. Open Settings › Distribution › "Payments",
   tick "Enable", choose "US Dollar" under "Currency" and "Manual Fee
   Payment" under "Payment Plugins", type "Pay by cheque ir1201h" in "Manual
   Payment Instructions" and press "Save".
3. Press "Payments" in the side menu, then the "Payment Types" tab.
   Type 50 in "Article Processing Charge" and press "Save".
4. Open submission 7's workflow and press "Accept Submission". On
   "Request Payment" choose "Request publication fee (50 USD)", press
   "Continue" to the last page and press "Record Decision".
5. Sign in as `dsokoloff`. On the dashboard press "Tasks", then the
   task "The publication fee is due for payment." The "Manual Fee
   Payment" page opens with "Fee" "50.00 (USD)". The "Payment Request
   Notification" email's link opens the same address
   (`/index.php/publicknowledge/en/payment/pay/1`).

The instructions emptied:

6. Sign in as `dbarnes`. Open Settings › Distribution › "Payments",
   empty "Manual Payment Instructions" and press "Save".
7. Sign in as `dsokoloff`. Press "Tasks" and the task again.

"Enable" unticked:

8. Sign in as `dbarnes`. Open Settings › Distribution › "Payments",
   type "Pay by cheque ir1201h" in "Manual Payment Instructions" again
   and press "Save". Untick "Enable" and press "Save".
9. Sign in as `dsokoloff`. Press "Tasks" and the task again, then
   "Send notification of payment".
10. Type the journal's address followed by `user/payMembership` again.

**Expected.** At steps 1 and 10, a redirect to the journal's home
page, as the subscription purchase addresses do when payments are not
set up. At steps 7 and 9, the page "Payment" with "A payment has been
requested, but the request has expired. Contact the Journal Manager
for details.", which the payment link already shows for a request that
does not exist; no payment page and no email to the journal.

**Observed.** At steps 1 and 7 the page is blank: the server answers
500 with an empty body and logs (PHP 8.3)

```
PHP Fatal error: Uncaught Error: Call to a member function display() on false in pages/user/UserHandler.php:438
PHP Fatal error: Uncaught Error: Call to a member function display() on false in pages/payment/PaymentHandler.php:77
```

At step 9 the task is still listed, and the payment page opens as at
step 5:

```
Manual Fee Payment
Title  Publication Fee
Fee    50.00 (USD)
Pay by cheque ir1201h
Send notification of payment
```

"Send notification of payment" shows "Payment Notification", "Payment
notification sent", "Continue", and the journal's principal contact
(`rvaca`) receives a "Manual Payment Notification" ("A manual payment
needs to be processed for the journal Journal of Public Knowledge and
the user "dsokoloff". The item being paid for is "Publication Fee".
The cost is 50 (USD).").

At step 10 the page is blank again, the server answers 500 and logs a
different error; no payment is stored:

```
PHP Fatal error: Uncaught Error: Typed property PKP\payment\Payment::$paymentId must not be accessed before initialization in lib/pkp/classes/payment/Payment.php:63
```

## Cause

`OJSPaymentManager::isConfigured()` says whether a journal takes
payments. It is true only when the chosen
method is set up and "Enable" is ticked (`paymentsEnabled`). A method
is set up when its plugin's `isConfigured()` says so: the manual
method needs "Manual Payment Instructions", PayPal needs "Account
Name".

`PaymentHandler::pay()` (`pages/payment/PaymentHandler.php`, lines 57
to 78) never asks it. It looks up the queued payment and calls
`$paymentManager->getPaymentForm($queuedPayment)->display($request)`.
`PaymentManager::getPaymentForm()`
(`lib/pkp/classes/payment/PaymentManager.php`, line 95) checks only
the plugin, so:

- with the method not set up, `getPaymentForm()` returns `false`, and
  `display()` on `false` is the fatal error;
- with "Enable" unticked, the plugin is still set up, so the form is
  returned and shown. Its "Send notification of payment", and PayPal's
  return, go to `PaymentHandler::plugin()` (lines 35 to 49), which also
  asks only the plugin.

`UserHandler::payMembership()` (`pages/user/UserHandler.php`, lines
425 to 439) has the same gap. It queues a membership payment and calls
`display()` on what `getPaymentForm()` returns, with no
`isConfigured()` check, and ignores what `queuePayment()` answers.
With the method not set up, `queuePayment()` refuses and
`getPaymentForm()` returns `false`: the fatal error at step 1.

With the method set up and "Enable" unticked, `queuePayment()`
(`lib/pkp/classes/payment/PaymentManager.php`, line 50) asks
`isConfigured()`, refuses and stores nothing, so the payment never gets
an id. `getPaymentForm()` asks only the plugin and still builds the
manual form, and `ManualPaymentPlugin::getPaymentForm()`
(`plugins/paymethod/manual/ManualPaymentPlugin.php`, line 154) reads
`$queuedPayment->getId()` for the form's notification link. Since PR
`pkp/pkp-lib#10877` for `pkp/pkp-lib#10834` (2025-02-12,
[9ad8c699ea](https://github.com/pkp/pkp-lib/commit/9ad8c699ea2e9fec240a1321655914440474e0c1))
typed `Payment::$paymentId` as an `int` with no default, reading it
before it is set is the fatal error at step 10. Before that change the
form was shown for a payment that was never stored, with an empty id in
its link; 3.4 and 3.3 still do that.

The publication fee itself is not the problem: the publish check,
`Repository::validatePublish()` (`classes/publication/Repository.php`,
line 146), asks `publicationEnabled()`, which needs `isConfigured()`,
so once payments stop an unpaid fee no longer blocks publishing. Every
other page that shows a payment form asks the manager first as well:
`purchaseSubscription()`, `payPurchaseSubscription()`,
`completePurchaseSubscription()` and `payRenewSubscription()` send the
user to the home page when `isConfigured()` is false, and
`ArticleHandler` and `IssueHandler` call `purchaseArticleEnabled()` or
`purchaseIssueEnabled()`, which call it. Before 4ac6daeac9,
`payMembership()` called `displayPaymentForm()`, which returned
`false` and showed an empty page without a fatal error.

Reach:

- **The author's task and the email's link** (seen in a browser): the
  only `payment/pay/{id}` links. Both are made when the fee is
  requested (`RequestPayment::requestPayment()`): the task's by
  `PKPNotificationManager::getNotificationUrl()`, the email's by
  `PaymentRequest::setupPaymentUrlVariable()`
  (`classes/mail/mailables/PaymentRequest.php`, lines 52 to 64).
- **The membership page** (seen in a browser): no template, theme or
  email links to it.
- **PayPal** (read in the code): an emptied "Account Name" makes
  `PaypalPaymentPlugin::isConfigured()` false, the same path as step 7.
  With "Enable" unticked, `pay()` shows `PaypalPaymentForm`, whose
  `display()` creates the payment at PayPal and sends the author there.
  On the way back, `plugin()` hands over to
  `PaypalPaymentPlugin::handle()`, which completes the purchase and
  calls `fulfillQueuedPayment()` without asking `isConfigured()`: the
  fee is charged and recorded as paid. On the membership page the same
  `display()` reads the never-stored payment's id first (line 75), and
  its `catch (\Exception)` does not catch the `Error`: the same failure
  as step 10, before anything reaches PayPal.
- **The author's task** (read in the code): it is deleted only with its
  queued payment (`QueuedPaymentDAO::deleteById()`, which
  `fulfillQueuedPayment()` calls once the fee is paid). The editor's
  "Payments" menu is built only when `publicationEnabled()`
  (`pages/workflow/WorkflowHandler.php`, line 117), and
  `BackendSubmissionsController::payment()` answers 404 otherwise. When
  it is shown, "Waived" records a new zero payment and leaves the
  requested one and its task in place.
- **OMP** (read in the code): its `PaymentHandler` has no `pay()`, and
  it has no membership; a press's file sales check `isConfigured()`
  first. OPS has no payments.

## Proposed fix

Ask the manager before showing the form, as every other caller does.
The recommendation reuses the two answers the code already gives when
there is nothing to pay: the "Payment" message page for a payment link
and the home page for a membership or subscription address; a message
of its own is an alternative below.
[fix.diff](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/payment-link-blank-page-when-payments-off/fix.diff):

```diff
--- a/pages/payment/PaymentHandler.php
+++ b/pages/payment/PaymentHandler.php
@@ -64,7 +64,7 @@
         $templateMgr = TemplateManager::getManager($request);
         $queuedPaymentDao = DAORegistry::getDAO('QueuedPaymentDAO'); /** @var QueuedPaymentDAO $queuedPaymentDao */
         $queuedPayment = $queuedPaymentDao->getById($queuedPaymentId = array_shift($args));
-        if (!$queuedPayment) {
+        if (!$queuedPayment || !$paymentManager->isConfigured()) {
             $templateMgr->assign([
                 'pageTitle' => 'common.payment',
                 'message' => 'payment.notFound',
--- a/pages/user/UserHandler.php
+++ b/pages/user/UserHandler.php
@@ -430,6 +430,9 @@
         $user = $request->getUser();
 
         $paymentManager = Application::get()->getPaymentManager($journal);
+        if (!$paymentManager->isConfigured()) {
+            $request->redirect(null, 'index');
+        }
 
         $queuedPayment = $paymentManager->createQueuedPayment($request, OJSPaymentManager::PAYMENT_TYPE_MEMBERSHIP, $user->getId(), null, $journal->getData('membershipFee'));
         $paymentManager->queuePayment($queuedPayment);
```

Tried on OJS `main`: the walk showed the Expected at steps 1, 7, 9 and
10, with no request failing and no email to the journal. On a journal
that takes payments, with the fix in and out alike, the task still
opened "Manual Fee Payment" with "Fee" "50.00 (USD)", the membership
address still opened "Manual Fee Payment" for the "Individual
Membership Fee", and an unknown request still showed the "Payment"
page.

- **Alternatives.**
  - Have `PaymentManager::getPaymentForm()` ask `$this->isConfigured()`
    instead of the plugin. That covers "Enable" for every caller, but
    `pay()` and `payMembership()` would still call `display()` on
    `false`; the handler check is needed either way. Throwing there
    instead (the Upstream PR) still ends in a server error.
  - Giving `Payment::$paymentId` a default of `null` would turn step
    10's error back into a form for a payment never stored, which
    cannot be paid.
  - A message of its own ("This journal is not taking payments") reads
    better than "the request has expired", at the cost of a new locale
    key in every language.
  - Checking in `PaymentHandler::plugin()` too would also refuse a
    "Send notification of payment" pressed on a manual payment page
    opened before "Enable" was unticked. But `plugin()` also receives
    PayPal's return for a payment the author approved there before,
    which must still be recorded, so it is left as it is. The check in
    `pay()` is what stops a new PayPal payment.
  - `membershipEnabled()` (payments set up and a membership fee above
    0) instead of `isConfigured()` in `payMembership()` would also
    stop a membership page with no fee. Whether the membership should
    be offered at all is an open product question (spec U52
    [A7](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U52-payments-and-apcs.md#a7)),
    so it is left to the team.
- **What goes with it.** Nothing stored changes, and no API or plugin
  hook is touched. The requested payment and the author's task are
  left in place on purpose: if the journal turns payments back on, the
  same link asks for the fee again. Until then the task leads to "A
  payment has been requested, but the request has expired. Contact the
  Journal Manager for details." Removing the tasks when payments stop
  would need a sweep of the journal's requested payments on save, and
  a new fee request if payments return; that is a product choice for
  the team. The same lines are on 3.5, 3.4 and 3.3 (3.3 in
  `.inc.php` files with tabs, so the diff needs re-making there). The
  test that would have caught it: an e2e check that a fee link opens
  no payment page once "Enable" is unticked or the method is not set
  up (spec U52, a **Planned** item).

Small: two checks in two page handlers, following the subscription
pages.

## Evidence

- The kept script takes the Steps:
  [walk.js](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/payment-link-blank-page-when-payments-off/walk.js),
  with its helpers in the same folder. Run it on an install freshly
  loaded from the default dataset:
  `PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js ojs shared/playwright/checks/issues/payment-link-blank-page-when-payments-off/walk.js`
  (`PKP_E2E_LINE=stable-3_5_0` in front for 3.5). `WALK_MODE=neighbour`
  in front runs the fix's neighbour alone: steps 2 to 5, then the
  membership address and `payment/pay/999999` on the journal that takes
  payments.
- The fix was tried with
  `node bin/try-fix.js apply shared/playwright/checks/issues/payment-link-blank-page-when-payments-off/fix.diff ojs`,
  the walk and the neighbour, then reverted and the neighbour walked
  again.
- Walked on OJS `main` and `stable-3_5_0` on 2026-12-01, PHP 8.3 and
  PostgreSQL; nothing here depends on the database. Both showed every
  Observed above, step 10 included. Datasets: pkp/datasets 45d4a191
  (2026-11-30).
- Tips: OJS `main` 36e281175d (pkp-lib 3e56836292), `stable-3_5_0`
  39e61ecc49 (pkp-lib c0a2734ef7), `stable-3_4_0` 5562ca3959 (pkp-lib
  875733ba76), `stable-3_3_0` 93dbc583ca (pkp-lib 6ef2dd2cdb).
- Code reads:
  - `PaymentHandler::pay()` and `plugin()`, `UserHandler::payMembership()`
    and the four subscription operations, `OJSPaymentManager::isConfigured()`,
    `PaymentManager::queuePayment()` and `getPaymentForm()`,
    `QueuedPaymentDAO::insertObject()` (the only place a payment gets its
    id) and the two payment plugins and their forms on each branch.
  - The PayPal path: `PaypalPaymentForm::display()`,
    `PaypalPaymentPlugin::handle()`, `OJSPaymentManager::fulfillQueuedPayment()`
    and `QueuedPaymentDAO::deleteById()`; the editor's "Payments" menu
    (`WorkflowHandler`, `SubmissionPaymentsForm`,
    `WorkflowPaymentDropdown.vue`) and
    `BackendSubmissionsController::payment()`.
  - Every `getPaymentForm(` and `queuePayment(` caller in OJS and its
    pkp-lib on `main`; `Repository::validatePublish()`;
    `PaymentRequest` and `RequestPayment`; OMP's
    `pages/payment/PaymentHandler.php`.
  - Blame of `pay()` through the PSR-12 reformat (665ed1f925); blame of
    `Payment.php` line 63 and `git log -L` of `$paymentId` (9ad8c699ea,
    whose PR the GitHub API names as `pkp/pkp-lib#10877`).
- Not driven: "Paypal Fee Payment" (it needs a PayPal account), so the
  charge with "Enable" unticked is read in the code only; the editor's
  "Payments" menu with payments off; publishing submission 7 once
  payments stopped (the publish check read in the code).
- Tracker search (2026-10-01, again 2026-12-01): pkp/pkp-lib, pkp/ojs
  and pkp/ui-library for a blank or failing payment page, payments
  disabled, manual payment instructions, membership payment errors,
  `payMembership`, `getPaymentForm`, `PaymentHandler`, "display() on
  false", "paymentId must not be accessed", "Typed property" Payment.
  The one related hit is in the Upstream bullet.
