# A preprint server's RSS 1.0 feed names its publisher "Array"

- **Severity** low
- **Effort** small
- **Kind** regression
- **Affects**
  - main: OPS
  - 3.5: OPS (code; the same change)
  - 3.4: OPS (code; the same change)
  - 3.3: none (code; the publisher is left out on a server)
- **Introduced** `pkp/webFeed#14` for `pkp/pkp-lib#11795` · [85a7d803e9](https://github.com/pkp/webFeed/commit/85a7d803e9efa5daad7c8d39ab998e88413ae748) · 2025-09-15 · Kaitlin Newson (kaitlinnewson); on 3.5 `pkp/webFeed#13`, on 3.4 `pkp/webFeed#12`
- **Upstream** none found (2026-12-04)
- **Tracked in** spec U18 [OPS1](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U18-web-feeds.md#ops1)
- **Checked** 2026-09-25 and 2026-09-26 (walked on `main`); the Cause's code re-read at `main` on 2026-12-04 (the commits in Evidence)
- **Model** claude-opus-5-5

## Summary

A reader of a preprint server's RSS 1.0 feed expects the server's name
as the feed's publisher, the way a journal's feed names its "Publisher"
and a press's its "Press Publisher Name". It reads "Array", on every
preprint server.

No setting on screen changes the value. The Atom and RSS 2.0 feeds
carry no publisher and are not affected, and the server's own pages are
right.

## Impact

- **Lost**: the publisher field of the RSS 1.0 feed, which a feed
  reader or an aggregator that indexes the feed may show as the source.
  Nothing stored is lost, and nobody is told.
- **Who**: every reader of a preprint server's RSS 1.0 feed, on every
  load, on every server.
- **Way round**: none on screen.

Low: one field of one of the three feed formats, a value nothing in the
apps relies on. It would be medium if an aggregator were known to show
or index the feed's publisher.

## Steps to reproduce

Preconditions: the default dataset, OPS `main`, with the "Latest
publications" box placed: sign in as `dbarnes`, open Settings ›
Website › "Appearance" › "Setup", add "Web Feed Plugin" to "Sidebar"
and press "Save".

1. Signed out, open the server's home page,
   `/index.php/publicknowledge`.
2. In the sidebar box "Latest publications", press "RSS1 logo". The
   browser downloads `rss.rdf`
   (`…/gateway/plugin/WebFeedGatewayPlugin/rss`).
3. Open the downloaded file in a text editor.

**Expected**: the channel's publisher is the server's name, "Public
Knowledge Preprint Server".

**Observed**: the channel reads `<dc:publisher>Array</dc:publisher>`,
while its `<title>` and `<prism:publicationName>` carry the server's
name. The value is the same after the server's "Masthead" is saved and
when the feed is read in French.

Control: on a journal the same element carries the "Publisher" typed on
Settings › Journal › "Masthead", and on a press the "Press Publisher
Name"; with neither set the element is left out.

## Cause

`WebFeedGatewayPlugin::fetch()` of the Web Feed plugin (lines 122–126):

```php
'publisher' => match ($applicationIdentifier) {
    'ojs' => $context->getData('publisherInstitution'),
    'omp' => $context->getData('publisher'),
    'ops' => $context->getData('name'),
},
```

`publisherInstitution` and `publisher` are plain strings, but a
context's `name` is multilingual: `getData('name')` returns the
per-language array (`['en' => '…', 'fr_CA' => '…']`). `rss.tpl` prints
it as `{$publisher|strip|escape:"html"}`, and PHP turns the array into
the word "Array".

Before [85a7d803e9](https://github.com/pkp/webFeed/commit/85a7d803e9efa5daad7c8d39ab998e88413ae748)
the template read `publisherInstitution` for every app, which a server
does not have, so the element was left out. The change, made for
`pkp/pkp-lib#11795` (the press's publisher in exports), added the
server's name without choosing a language.

Reach: only the RSS 1.0 template prints `$publisher` (checked in the
code); OJS and OMP pass plain strings (walked).

## Proposed fix

A proposal; the team decides. Not tried.

Read the name in the visitor's language:

```diff
-                        'ops' => $context->getData('name'),
+                        'ops' => $context->getLocalizedName(),
```

The feed is already rendered in the request's language, and the
channel's title uses `getLocalizedName()` too.

- **Alternatives**: leave the publisher out for a server
  (`'ops' => null`), as before the change, if the server's name is not
  meant as its publisher; `prism:publicationName` carries the name
  already. The feed then has no publisher at all.
- **What goes with it**: the same line on `stable-3_5_0` and
  `stable-3_4_0`, which carry the same code; a test that reads
  `dc:publisher` in an OPS RSS 1.0 feed.

Small: one line in the plugin, and a test.

## Evidence

- Kept script: [shared/playwright/checks/U18/reports/rep.js](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/U18/reports/rep.js):
  `PROBE_FEATURE=U18 PROBE_AGENT=rep PHASES=seed,ops1 node bin/probe.js ops shared/playwright/checks/U18/reports/rep.js`.
  It creates its own server ("Sea Letters …") and places the box
  through its seed, on the campaign's installs rather than the default
  dataset: `rss.rdf` 200, `application/rdf+xml`, `dc:publisher`
  "Array".
- Walked 2026-09-25 (after a Masthead save, and in French) and
  2026-09-26 on `main`: OPS `61cd158ce3`, lib/pkp `76a315591b`, the Web
  Feed plugin `7436935`, PostgreSQL. The OJS and OMP RSS 1.0 feeds of
  contexts with no publisher set carried no `dc:publisher`; with one
  set, OJS's "Publisher" and OMP's "Press Publisher Name".
- The Steps are written against the default dataset at this conversion
  (2026-12-04); the walks used a server the script created.
- The introducing change: `git blame` on `WebFeedGatewayPlugin.php`
  gives lines 122–126 to `85a7d803e9` (Kaitlin Newson, 2025-09-09),
  "pkp/pkp-lib#11795 fix publisher metadata for omp and ops", merged by
  `pkp/webFeed#14` on 2025-09-15 (merged by bozana). Its diff adds the
  `publisher` match and switches `rss.tpl` from `publisherInstitution`
  to `$publisher`.
- Re-read 2026-12-04 at the Web Feed plugin's `main`,
  [69054b9bce](https://github.com/pkp/webFeed/commit/69054b9bce22cff553b7686c8ec47e8a8b0ead97):
  lines 122–126 unchanged, and `rss.tpl` still prints `$publisher`.
- 3.5, code only: the plugin on `stable-3_5_0` (`cd16aa3` in OPS)
  carries the same change as `2d71f68ee8` (`pkp/webFeed#13`);
  `WebFeedGatewayPlugin.php` lines 122–126 and `rss.tpl` read the same.
  3.4, code only: `stable-3_4_0` (`d786885`) carries it as `7bedfc3901`
  (`pkp/webFeed#12`), lines 119–123. 3.3, code only: OPS's `rss.tpl`
  prints `publisherInstitution` only when the server has one, which a
  server does not. Not driven.
- The before side was not driven; it rests on the pre-change template.
