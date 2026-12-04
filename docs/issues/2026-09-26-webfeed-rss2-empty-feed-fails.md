# A journal, press or preprint server with nothing published yet cannot be followed through its RSS 2.0 feed: the link shows a blank page

- **Severity** medium
- **Effort** small
- **Kind** regression
- **Crash** server
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS (code; the same template)
  - 3.4: none (code; the channel date still goes through `date_format`)
  - 3.3: none (code; no channel date without a date to print)
- **Introduced** `pkp/webFeed#19` · [8d18563d0f](https://github.com/pkp/webFeed/commit/8d18563d0fce94fd6b2031fd6ddc0f34a291a621) · 2026-07-02 · Antti-Jussi Nygård (ajnyga); on 3.5 the same change as [2780559e3a](https://github.com/pkp/webFeed/commit/2780559e3a1404785b713e767495a2388be8a11c) (no PR)
- **Upstream** `pkp/pkp-lib#13689` (open)
- **Tracked in** spec U18 [A1](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U18-web-feeds.md#a1)
- **Checked** 2026-09-25 and 2026-09-26 (walked on `main`); the Cause's code re-read at `main` on 2026-12-04 (the commits in Evidence)
- **Model** claude-opus-5-5

## Summary

The RSS 2.0 feed of a journal, press or preprint server with nothing
published yet fails on the server. A visitor who presses "RSS2 logo" in
the "Latest publications" box gets a blank page with no tab title,
where the Atom and RSS 1.0 links give a feed with no items.

A journal whose feed lists its current issue meets the same failure for
as long as it has no published issue, even with articles published.
The failure lasts until the first publication (or the first issue), and
the Atom and RSS 1.0 links work meanwhile.

## Impact

- **Lost**: nothing stored. A visitor sees an empty page with no
  message; a feed reader that subscribes early gets a server error
  instead of an empty feed it would check again later, and may refuse
  the subscription. The journal's staff get no warning.
- **Who**: every visitor or feed reader that follows the RSS 2.0 link of
  a new journal, press or preprint server, on every load, until the
  first item is published; on a journal whose feed is set to "Display
  items in current published issue.", until its first issue is
  published, however many articles it publishes outside an issue.
- **Way round**: the Atom and RSS 1.0 links of the same box.

Medium: the RSS 2.0 feed fails only until the first publication, and two
of the three feed links work in the meantime. It would be high if it
lasted past the first publication.

## Steps to reproduce

Preconditions:

- The default dataset, OJS, OMP or OPS `main`. Its `publicknowledge`
  has published items, so the steps need a second context with none.
- As `admin`, a new journal (press, preprint server) named "Sea
  Letters", created under Administration › "Hosted Journals" ("Hosted
  Presses", "Hosted Servers") with its "Enable this … to appear
  publicly on the site" box ticked, with nothing published.
- In "Sea Letters", its "Latest publications" box placed: Settings ›
  Website › "Appearance" › "Setup", "Sidebar", "Web Feed Plugin", then
  "Save".

1. Signed out, open the journal's home page,
   `/index.php/{journal}`. The sidebar shows "Latest publications" with
   three links, "Atom logo", "RSS2 logo" and "RSS1 logo".
2. Press "RSS2 logo". The address is
   `/index.php/{journal}/gateway/plugin/WebFeedGatewayPlugin/rss2`.
3. Go back and press "Atom logo".

**Expected**: step 2 shows an RSS 2.0 document for "Sea Letters" with no
items, as step 3 does in Atom.

**Observed**: step 2 shows a blank page with an empty tab title. The
server answers 500 with an empty body (sent as `application/rss+xml`)
and logs (PHP 8.3):

```
PHP Fatal error:  Uncaught TypeError: date(): Argument #2 ($timestamp) must be of type ?int, string given in …/cache/t_compile/…rss2.tpl.php:69
```

Step 3 shows the Atom feed of "Sea Letters" with no entry, its
`<updated>` the time of the request. "RSS1 logo" downloads `rss.rdf`, a
channel with no items. The three apps behave the same.

The current-issue case, OJS only: in a journal "Tide Notes" with one
article published outside any issue and no published issue, sign in as
its Journal Manager, open Settings › Website › "Plugins", expand "Web
Feed Plugin", press "Settings", choose "Display items in current
published issue." and press "OK" ("Your changes have been saved.").
Signed out, the Atom feed then has no entry, and the RSS 2.0 address
answers 500 with the same log line.

## Cause

`templates/rss2.tpl` of the Web Feed plugin, the channel's `<pubDate>`
(lines 42–43):

```smarty
{capture assign="latestDate"}{$latestDate|strtotime}{/capture}
<pubDate>{$smarty.const.DATE_RSS|date:$latestDate}</pubDate>
```

`WebFeedGatewayPlugin::fetch()` sets `$latestDate` to the current
issue's publication date or, failing that, to the first listed
submission's `lastModified`. With nothing to list both are missing and
`$latestDate` is `null`. `strtotime(null)` gives `false`, `{capture}`
turns that into the empty string, and `date(DATE_RSS, '')` throws the
`TypeError`, which ends the response with a 500 after the content type
was set.

Before [8d18563d0f](https://github.com/pkp/webFeed/commit/8d18563d0fce94fd6b2031fd6ddc0f34a291a621)
the line was `{$latestDate|date_format:$smarty.const.DATE_RSS}`, whose
Smarty/Carbon formatter reads `null` as now. The change moved the
channel and item dates to PHP's `date()`.

Reach:

- the Atom template still uses `date_format` for its `<updated>`, which
  is why Atom answers (checked in the code and on screen);
- the item `<pubDate>` uses the same pattern, but a listed item always
  has a publication date (checked in the code);
- OJS, OMP and OPS share the plugin (walked on all three).

## Proposed fix

A proposal; the team decides. Not tried.

Print the channel `<pubDate>` only when there is a date, by wrapping
the two lines in `{if $latestDate}…{/if}`. `<pubDate>` is optional in
RSS 2.0. One template, no other effect.

- **Alternatives**: give the feed a date in the plugin, as Atom
  effectively does: `$latestDate ??= Core::getCurrentDate();` after the
  fallback in `fetch()`. It keeps every channel dated, costs one line,
  and also covers the Atom and RSS 1.0 templates should they move off
  `date_format`; but it dates an empty feed with the time of the
  request.
- **What goes with it**: the same change on `stable-3_5_0`, which
  carries the same template; a test that opens the RSS 2.0 feed of a
  context with nothing published.

Small: one template, two lines, and a test.

## Evidence

- Kept script: [shared/playwright/checks/U18/reports/rep.js](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/U18/reports/rep.js),
  phases `seed,a1,a1issue`:
  `PROBE_FEATURE=U18 PROBE_AGENT=rep node bin/probe.js <ojs|omp|ops> shared/playwright/checks/U18/reports/rep.js`.
  It creates its own contexts (the "Sea Letters" and "Tide Notes" of
  the Steps) and places the box through its seed, on the campaign's
  installs rather than the default dataset.
- Walked 2026-09-25 (two runs per app) and 2026-09-26 on `main`: OJS
  `d9b567efec`, OMP `187f0f40d`, OPS `61cd158ce3`, lib/pkp
  `76a315591b`, the Web Feed plugin `7436935`, PostgreSQL. Each RSS 2.0
  request answered 500, `application/rss+xml`, body length 0, with the
  log line above; Atom 200 with no entry; RSS 1.0 `rss.rdf` with no
  item.
- The Steps' preconditions are written against the default dataset at
  this conversion (2026-12-04); the walks used contexts the script
  created, not ones made through "Hosted Journals".
- The introducing change: `git blame` on `templates/rss2.tpl` gives
  lines 42–43 to `8d18563d0f` (Antti-Jussi Nygård, 2026-06-27), merged
  by `pkp/webFeed#19` on 2026-07-02 (merged by asmecher; the PR links
  no issue). Its diff replaces `date_format:$smarty.const.DATE_RSS`
  with `strtotime` and `date`.
- Re-read 2026-12-04 at the Web Feed plugin's `main`,
  [69054b9bce](https://github.com/pkp/webFeed/commit/69054b9bce22cff553b7686c8ec47e8a8b0ead97):
  `templates/rss2.tpl` lines 42–43 and `WebFeedGatewayPlugin::fetch()`
  (lines 79–97) unchanged. No open PR on pkp/webFeed.
- 3.5, code only: the plugin on `stable-3_5_0` (`3eec193` in OJS,
  `cd16aa3` in OMP and OPS) carries the same change as `2780559` ("Use
  a valid date format in rss2 pubDate"); its `rss2.tpl` lines 42–43 and
  `fetch()` read the same. Not driven. `pkp/pkp-lib#13689` reports the
  500 on the released OJS 3.5.0-6.
- 3.4, code only: `rss2.tpl` on `stable-3_4_0` prints
  `{$latestDate|date_format:$smarty.const.DATE_RSS}`. 3.3, code only:
  OJS prints the channel date only `{if $issue->getDatePublished()}`,
  OMP's channel has no `<pubDate>`, OPS uses `date_format`.
- The before side was not driven; it rests on the pre-change line.
- Unverified: whether a feed reader refuses the subscription.
