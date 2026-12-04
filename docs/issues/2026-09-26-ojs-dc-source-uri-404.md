# An article page tells indexers its journal lives at an address that answers "404 Not Found"

- **Severity** medium
- **Effort** small
- **Kind** regression
- **Affects**
  - main: OJS
  - 3.5: OJS (code)
  - 3.4: none (code; the address takes the journal as its context)
  - 3.3: none (code; the same)
- **Introduced** `pkp/ojs#4146` for `pkp/pkp-lib#699` · [2c65b53000](https://github.com/pkp/ojs/commit/2c65b530009ed8876cbc18a6979a21d4930e0949) · 2024-04-16 · jyhein (jyhein)
- **Upstream** none found (2026-12-04)
- **Tracked in** spec U20 [OJS1](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U20-search-engine-metadata-and-analytics.md#ojs1)
- **Checked** 2026-09-26; the Cause's code re-read at `main` on 2026-12-04
- **Model** claude-opus-5-5

## Summary

An index reading an article page's "DC.Source.URI" expects the
journal's home page address. It gets the journal's address with the
journal's path repeated after it, such as
`https://example.org/index.php/journal/journal`, which answers "404 Not
Found".

No reader sees it, and nobody is told: the value sits in the page's
header, for indexing services and harvesters that read Dublin Core.
The only way round is turning the "Dublin Core Indexing Plugin" off.

Every article of every journal with that plugin on carries it, and the
plugin is on for a new journal. A press's book pages give the press's
home page correctly.

## Impact

- **Lost**: a correct link from each article back to its journal, in
  the Dublin Core metadata. An index that links an article to its
  journal, or groups articles by that address, gets a dead link or an
  address that matches no other record. Nothing is lost on the
  journal's own pages.
- **Who**: indexing services and harvesters that read Dublin Core, on
  every article page of every journal with the "Dublin Core Indexing
  Plugin" on.
- **Way round**: none on screen, short of turning the plugin off.

Medium: one metadata field is wrong on every article, silently; the
article pages and the other tags are right. It would be high if an
index that matters to journals relied on this field.

## Steps to reproduce

Preconditions:

- A fresh OJS install with its default languages.
- A journal "Tide Notes" (the "Dublin Core Indexing Plugin" ticked under
  Settings › Website › "Plugins", as it is for a new journal) with a
  published issue "Vol. 1 No. 1 (2025)" and in it a published article
  "Tidal Patterns".

1. Signed out, open the journal's home page and press "Tidal Patterns".
2. Open the page's source (the browser's "View Page Source") and find
   `DC.Source.URI`.
3. Open the address it names.

**Expected**: in step 2 the tag names the journal's home page,
`http://{host}/index.php/{journal}`, and in step 3 that page opens.

**Observed**: in step 2, beside the correct article address:

```html
<meta name="DC.Identifier.URI" content="http://{host}/index.php/{journal}/article/view/21">
<meta name="DC.Source" content="Tide Notes">
<meta name="DC.Source.URI" content="http://{host}/index.php/{journal}/{journal}">
```

In step 3 the server answers 404 with a page that holds only the
heading "404 Not Found" (no journal header, an empty tab title). The
server logs the request as `[404]` and nothing else.

Control: the journal's home page `http://{host}/index.php/{journal}`
answers 200 ("Tide Notes").

## Cause

`APP\plugins\generic\dublinCoreMeta\DublinCoreMetaPlugin::articleView()`
(OJS `plugins/generic/dublinCoreMeta/DublinCoreMetaPlugin.php`, line
188):

```php
$templateMgr->addHeader('dublinCoreSourceUri', '<meta name="DC.Source.URI" content="' . $request->getDispatcher()->url($request, PKPApplication::ROUTE_PAGE, null, $journal->getPath(), urlLocaleForPage: '') . '"/>');
```

`Dispatcher::url()` takes
`($request, $shortcut, $newContext, $handler, …)`, so the journal's path lands in the handler slot, after the current
journal: `{journal}/{journal}`, a page handler that does not exist.

Commit `2c65b53000` rewrote the call from
`$request->url($journal->getPath())`, where the path was the context
argument and the address was the home page. The change was for
showing the language in the addresses of multilingual journals.

Reach:

- OMP's copy of the plugin passes the press's path as `$newContext`
  and is correct (walked: the press's home page, 200).
- OPS has no Dublin Core plugin.

## Proposed fix

A proposal; the team decides. Not tried.

Move the path to the context slot, as OMP's copy does:

```diff
-        $templateMgr->addHeader('dublinCoreSourceUri', '<meta name="DC.Source.URI" content="' . $request->getDispatcher()->url($request, PKPApplication::ROUTE_PAGE, null, $journal->getPath(), urlLocaleForPage: '') . '"/>');
+        $templateMgr->addHeader('dublinCoreSourceUri', '<meta name="DC.Source.URI" content="' . $request->getDispatcher()->url($request, PKPApplication::ROUTE_PAGE, $journal->getPath(), urlLocaleForPage: '') . '"/>');
```

It keeps `urlLocaleForPage: ''`, the language-free address the
introducing change chose for metadata.

**Alternatives**: none worth a change of pattern; OMP already builds
the same tag this way.

**What goes with it**: the same line on `stable-3_5_0`, which carries
it. A check of the tag's address on an article page (spec U20's
Dublin Core table).

Small: one line in one OJS plugin, and a test.

## Evidence

- Kept script:
  [`shared/playwright/checks/U20/reports/rep.js`](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/U20/reports/rep.js),
  run as
  `PROBE_FEATURE=U20 PROBE_AGENT=rep node bin/probe.js ojs shared/playwright/checks/U20/reports/rep.js`
  with phases `seed,ojs1`. It builds its own scratch journal "Tide
  Notes" with the issue and article of the preconditions (the article
  was submission 21). The fix holds when the opened `DC.Source.URI`
  answers 200 with the journal's home page.
- Walk 2026-09-26 on OJS `d9b567efec` (lib/pkp `76a315591b`),
  PostgreSQL: the tags quoted above; the address answered 404 with an
  empty title, one console line "Failed to load resource: the server
  responded with a status of 404 (Not Found)", and the server log only
  the `[404]` request line; the home page answered 200. The same day a
  second walk saw the same 404 on another scratch journal, and OMP's
  tag naming the press's home page, 200.
- Code re-read 2026-12-04: OJS `main`
  [`6de0514a75`](https://github.com/pkp/ojs/commit/6de0514a7514d71b310001cc2d2a3df69c5ba4ee),
  line 188 unchanged, blamed to `2c65b53000` (jyhein, 2024-04-16),
  brought in by merge `072fea3a70` of `pkp/ojs#4146` (2024-04-25). OMP
  `main` `6175a0c00`, line 150, passes `$press->getPath()` as the
  context. OJS's `ore` branch (`9f18cd1d46`) carries the same line as
  `main` (read only).
- 3.5 by code: `stable-3_5_0` OJS `7cf6c9c60f` contains `2c65b53000`
  and carries the same line (184). Not driven.
- 3.4 and 3.3 by code: `stable-3_4_0` (line 169) and `stable-3_3_0`
  (line 128) build the tag with `$request->url($journal->getPath())`,
  the home page.
- The "before" side was not driven; it rests on the diff.
