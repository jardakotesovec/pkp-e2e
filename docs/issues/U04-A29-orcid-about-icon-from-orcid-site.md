# The "What is ORCID?" page loads its ORCID iD icon from ORCID's web site, and shows a broken image where that site cannot be reached

- **Severity** low
- **Effort** small
- **Kind** defect
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OPS (code; OMP ships no ORCID plugin)
  - 3.3: OJS, OPS (code; OMP ships no ORCID plugin)
- **Introduced** `pkp/orcidProfile#57` for `pkp/pkp-lib#2818` · [1a4daf7949](https://github.com/pkp/orcidProfile/commit/1a4daf79497ccebb79d14d19e34143a190a4fe12) · 2018-12-20 · Nils Weiher (nils-stefan-weiher), in the ORCID Profile plugin; brought into pkp-lib unchanged by `pkp/pkp-lib#9818` for `pkp/pkp-lib#9771` ([c79f538c51](https://github.com/pkp/pkp-lib/commit/c79f538c51e8300366732f993edcd84fa18a18ff), merged 2024-06-21)
- **Upstream** none found (2026-12-01); `pkp/orcidProfile#230` (closed 2023-02-27) is an earlier time the same image broke on every install, when ORCID moved it; that fix updated the address and kept loading the image from ORCID's site
- **Tracked in** spec U04 [A29](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U04-orcid-integration.md#a29)
- **Checked** 2026-12-01, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5

## Summary

On a journal's, press's or preprint server's "What is ORCID?" page,
the sentence under "Where are ORCID iDs displayed?" ("…we display the
ORCID iD icon … alongside your name…") shows an image that every
reader's browser fetches from ORCID's web site (info.orcid.org) when the
page opens, signed in or out. The install has its own ORCID iD icon,
which the page does not use.

Where ORCID's web site cannot be reached, the sentence shows a broken
image followed by the words "iD icon". In the Arabic, Georgian,
Vietnamese and Norwegian Bokmål translations the image's address no
longer exists, so those readers see the broken image every time.

## Impact

- **Lost**: no data or work. Readers who cannot load the image see a
  broken one in place of the icon the sentence describes. Every reader's
  browser also sends ORCID's site their IP address and, as `Referer`,
  the install's address (not the page's), a request the page does not
  need. An IP address is personal data under the GDPR (CJEU, C-582/14,
  Breyer); whether this request needs a mention in a journal's privacy
  statement was not checked.
- **Who**: anyone who opens the page: authors who follow the "More
  about ORCID at …" link in the ORCID request emails, and visitors who
  type the address. It opens whether or not ORCID is set up. Readers of
  a journal shown in Arabic, Georgian, Vietnamese or Norwegian Bokmål
  always see the broken image; others see it behind a network or a
  browser extension that blocks info.orcid.org (which ones do in
  practice was not established).
- **Way round**: none for the reader. A journal manager on 3.5 or older
  can override the sentence with the Custom Locale plugin from the
  Plugin Gallery (not tried); the Gallery lists no release of it for
  `main` yet.

Low: no data or work is lost and the page's message gets across. A
ruling that such third-party requests need the reader's consent, or
ORCID moving the file again (see Upstream), would raise it.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main` (OJS; the same steps on OMP and
  OPS), context `publicknowledge`. Nothing to create.
- A Chromium-based browser with its developer tools open on the Network
  tab.

1. Signed out, open
   `http://<install>/index.php/publicknowledge/orcid/about`.
2. Under "Where are ORCID iDs displayed?", look at the sentence "To
   acknowledge that you have used your iD and that it has been
   authenticated, we display the ORCID iD icon … alongside your name on
   the article page of your submission and on your public user
   profile.", and at the Network tab's requests.
3. In the Network tab, right-click the request for
   `ORCIDiD_icon16x16.png` and pick "Block request domain"
   (`info.orcid.org`), as a network that cannot reach ORCID's web site
   would.
4. Reload the page.

**Expected**: the sentence shows the install's own ORCID iD icon, and
the page contacts no other host, so it looks the same whether ORCID's
web site can be reached or not.

**Observed**: at step 2 the icon is an image from ORCID's web site, the
page's only request to another host, sent with the install's origin as
`Referer`:

```
<img src="https://info.orcid.org/wp-content/uploads/2020/12/ORCIDiD_icon16x16.png" alt="iD icon" width="16" height="16" border="0">
GET https://info.orcid.org/wp-content/uploads/2020/12/ORCIDiD_icon16x16.png → 200
Referer: http://<install>/
```

At step 4 the image does not load: the sentence reads "we display the
ORCID iD icon [broken image] iD icon alongside your name…", a 62×20 box
holding the alt text, and the Console logs:

```
Failed to load resource: net::ERR_BLOCKED_BY_CLIENT.Inspector
```

## Cause

The sentence is the translated string `orcid.about.display`
(`lib/pkp/locale/en/user.po`), and the string itself holds the image: a
literal `<img src="https://info.orcid.org/wp-content/uploads/2020/12/ORCIDiD_icon16x16.png" …>`.
`lib/pkp/templates/frontend/pages/orcidAbout.tpl` prints it with
`{translate key="orcid.about.display"}` and no parameters.

`OrcidHandler::about()` (`lib/pkp/pages/orcid/OrcidHandler.php`)
already assigns `orcidIcon`, the inline SVG of an authenticated iD from
`OrcidManager::getIcon()` (`lib/pkp/templates/images/orcid.svg`, class
`orcid_icon`), and the template never uses it. The public pages that
show an authenticated iD print that `$orcidIcon`: the article page
(OJS), the book page (OMP), the preprint page (OPS), the editorial
masthead, the editorial history and the verification page. The article,
book and preprint pages print `$orcidUnauthenticatedIcon` for an iD that
is not authenticated. The sentence describes the authenticated-iD icon,
so `$orcidIcon` is the one it needs.

It started in the ORCID Profile plugin. Its first version of the string
(pkp/orcidProfile 3bd9954e, 2018-12-13) held a `{$orcidIcon}`
placeholder, but the template's `{translate}` passed no `orcidIcon`
parameter, so the placeholder could not be filled. 1a4daf7949
("Updated texts and added links to orcid.org for the about page")
replaced the placeholder with the image from ORCID's site instead of
passing the parameter.

The reach:

- The same `<img>` sits in the string's translations: 32 of the 59
  `user.po` files hold one (the rest have no such string and show the
  English). 21 point at the address above.
- The other 11 point at ORCID's older addresses. Fetched 2026-12-01 (not
  on screen): the seven of `el`, `fi`, `fr`, `hu`, `nl`, `pl` and
  `pt_BR` (`orcid.org/sites/default/files/images/orcid_16x16.png`) are
  redirected to the current image. The `ka`, `vi` and `nb_NO` addresses
  (`…/orcid_16x16(1).gif`) and the `ar` one (two addresses run
  together) answer 404.
- The app sets no `Referrer-Policy` header or `referrer` meta tag on the
  page, so the browser's default policy (`strict-origin-when-cross-origin`)
  sends the install's origin as `Referer`; seen in the walk.
- The ORCID request emails (`emails.orcidCollectAuthorId.body`,
  `orcidRequestAuthorAuthorization.body`, `orcidRequestUpdateScope.body`)
  also carry the image from info.orcid.org. An email has no install page
  to draw an inline icon from, so they are a separate question, left out
  here; checked in the code.

## Proposed fix

Put the placeholder back and fill it: in every `user.po`, replace the
`<img …>` tag in `orcid.about.display` with `{$orcidIcon}`, and have the
template's `{translate}` call pass the icon, with a 16×16 size of its
own. The fix, as tried:
[fix.diff](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/orcid-about-icon-from-orcid-site/fix.diff).

```diff
--- a/lib/pkp/templates/frontend/pages/orcidAbout.tpl
+++ b/lib/pkp/templates/frontend/pages/orcidAbout.tpl
 	<div class="description">
-		{translate key="orcid.about.display"}
+		{translate key="orcid.about.display" orcidIcon=$orcidIcon|replace:'<svg ':'<svg width="16" height="16" '}
 	</div>
```

```diff
--- a/lib/pkp/locale/en/user.po
+++ b/lib/pkp/locale/en/user.po
 "To acknowledge that you have used your iD and that it has been "
-"authenticated, we display the ORCID iD icon <img src=\"https://info.orcid."
-"org/wp-content/uploads/2020/12/ORCIDiD_icon16x16.png\" alt=\"iD icon\" width="
-"\"16\" height=\"16\" border=\"0\"> alongside your name on the article page "
+"authenticated, we display the ORCID iD icon {$orcidIcon} alongside your name on the article page "
```

and the same one-tag replacement in the other 31 translations that hold
an `<img>`. `{translate}` hands its extra parameters to `__()`, which
puts them in unescaped, so the SVG passes through as markup.

The size: `orcid.svg` has a `viewBox` and no `width` or `height`, so in
a theme without an `.orcid_icon` rule it would stretch to the width of
its paragraph, as it already does on the article page and the masthead
in such a theme. The `width`/`height` attributes keep it at the old
16×16 there. A theme's rule still wins over them: the default theme's
`.orcid_icon` (`lib/pkp/styles/orcid.less`) draws it at 24×24 with a
0.5em margin, the size it gives the icon beside a name. In the sentence
that makes its line a few pixels taller and reads well. An inline
`style` could force 16×16 everywhere, but would then override every
theme's own choice.

Tried on `main` in all three apps: with the fix in, the sentence shows
the install's icon (24×24 under the default theme, 16×16 with the
theme's rule left out) and the page makes no request to another host,
with ORCID's site reachable or blocked. The English and French (`fr_CA`)
pages read the same with the fix in and out apart from the icon (the
headings, the text and the "How should an ORCID iD be displayed."
link). Before the fix, the `fr_CA` page loaded the same image from
info.orcid.org.

**Alternatives**:

- Point the `<img>` at a copy of the icon on the install: the string has
  no way to know the install's address without a parameter anyway, and
  the install already ships the icon as the inline SVG the other pages
  use.
- Move the icon out of the sentence into the template: the icon sits
  mid-sentence, and splitting the string would break it for translators.

**What goes with it**:

- A translation that is not updated keeps its own `<img>` and behaves as
  today, so the translations can follow through Weblate. Updating them
  in the same change, as the diff does, also mends the four whose
  address answers 404.
- The SVG is `aria-hidden`, so a screen reader reads "we display the
  ORCID iD icon alongside your name", where it read the alt text "iD
  icon" before.
- No stored data: the strings are read from the `.po` files.
- 3.5: the diff applies as it stands (one hunk offset). 3.4 and 3.3:
  the same change belongs in pkp/orcidProfile (`templates/orcidAbout.tpl`
  and the `plugins.generic.orcidProfile.about.display` translations),
  whose `about()` already assigns `orcidIcon` too.
- The guard: an e2e check that the page draws the ORCID icon and
  requests nothing from another host (a **Planned** item in spec U04).

Small: one template line and a one-tag replacement per translation.

## Evidence

- Kept script:
  [walk.js](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/orcid-about-icon-from-orcid-site/walk.js)
  (helpers in `lib.js` beside it), on an install of PKP's default test
  dataset (pkp/datasets 45d4a191):
  `PROBE_FEATURE=<feature> PROBE_AGENT=<agent> node bin/probe.js all shared/playwright/checks/issues/orcid-about-icon-from-orcid-site/walk.js`.
  `MODE=nb` reads the English and `fr_CA` pages with nothing blocked, to
  compare them with the fix in and out. The script blocks info.orcid.org
  through the browser's request interception, the mechanism DevTools'
  "Block request domain" uses, which gives the Console message its
  `.Inspector` suffix. It also opens the page signed in as `dbarnes`
  with the block on: the same as signed out.
- Walked on `main` and `stable-3_5_0`, OJS, OMP and OPS, PHP 8.3 and
  PostgreSQL; the same on every app and both lines. The `Referer` and
  the absent `Referrer-Policy` were read on `main` with the fix out.
  The 16×16 size without the theme's rule was measured on a copy of the
  icon with its class removed; a theme without the rule was not
  installed, and the stretch of the SVG without a size is read from its
  markup, not measured.
- Tips: `main` OJS 36e281175d, OMP 627e18273, OPS f1d90ebc59, pkp-lib
  3e56836292; `stable-3_5_0` OJS 39e61ecc49, OMP ba0940440, OPS
  36393b60f6, pkp-lib c0a2734ef7 (the same string, template and
  `about()` as `main`, read in the code too).
- 3.4 and 3.3, in the code: the ORCID Profile plugin does this job
  there, read at its `stable-3_4_0` commits 894c2593e0 (OJS) and
  7d8c4e3c51 (OPS) and at 41864d3770 (3.3, OJS and OPS); the commits the
  apps' `stable-3_4_0` and `stable-3_3_0` branches point at were not
  available to read. Both have the `<img>` in
  `plugins.generic.orcidProfile.about.display` (3.4: the info.orcid.org
  address; 3.3 English: the older
  `orcid.org/sites/default/files/images/orcid_16x16.png`, which
  redirects to it), `orcidAbout.tpl` printing it without parameters,
  and `about()` assigning an unused `orcidIcon`. OMP's
  `stable-3_4_0` and `stable-3_3_0` have no `plugins/generic/orcidProfile`.
- Introduced: `git blame` of the string in pkp-lib stops at c79f538c51
  (its message names `pkp/pkp-lib#9771`; the PR is `pkp/pkp-lib#9818`,
  merged 2024-06-21, the commit authored 2023-10-06). In the plugin's
  history, `git log -S` finds the `{$orcidIcon}` placeholder added in
  3bd9954e and replaced by the remote image in 1a4daf7949, which the
  GitHub API places in `pkp/orcidProfile#57` ("Member API and author
  ORCID authorisation for stable-3_1_2. pkp-lib/#2818", merged
  2019-02-13).
- Custom Locale plugin: the Plugin Gallery's `plugins.xml` (read
  2026-12-01) lists releases for 3.3 (1.1.x), 3.4 (1.2.x) and 3.5
  (1.4.0.0), none for `main`. Overriding the string with it was not
  tried.
- Upstream: searched pkp/pkp-lib, pkp/orcidProfile, pkp/ojs and
  pkp/ui-library for the symptom's words, `orcid.about.display`,
  `ORCIDiD_icon16x16`, `orcid_16x16` and `orcidAbout`.
  `pkp/pkp-lib#13656` (open) touches `OrcidHandler::about()` to assign a
  page title, not the icon.
- Unverified: the other 30 translations on screen (their addresses were
  fetched with `curl -L`); which networks or browser extensions block
  info.orcid.org; any legal reading of the request beyond the GDPR's
  treatment of IP addresses.
