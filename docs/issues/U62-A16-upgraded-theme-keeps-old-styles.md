# Plugins: after a theme's "Upgrade", the public pages keep the replaced version's styles

- **Severity** medium
- **Effort** small
- **Kind** defect
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: OJS, OMP, OPS (code)
- **Introduced** no PR (a direct commit for PKP bug 8265, lib/pkp's first theme plugins) · [8898d6a190](https://github.com/pkp/pkp-lib/commit/8898d6a1903963fcbf797b49c5963448cc24c641) · 2013-09-17 · Alec Smecher (asmecher)
- **Upstream** none found (2026-12-01)
- **Tracked in** spec U62 [A16](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U62-plugins-management.md#a16)
- **Checked** 2026-12-01, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5

## Summary

A Site Administrator upgrades a theme that a journal uses with its
row's "Upgrade" and gets "Successfully upgraded to version 1.0.1.0",
so the journal's public pages should show the new version's styles at
their next load. Instead every public page of the journal (the home
page, About, an article and the rest) keeps the replaced version's
styles for every reader, and nothing on screen says so.

It happens with styles a theme builds from ".less" files. "Default
Theme" and PKP's own themes in the Plugin Gallery (Classic, Health
Sciences, Immersion, Pragma, Bootstrap 3) build their main stylesheet
that way.

## Impact

- **Lost**: the new release's styles, on every public page of every
  journal, press or server that uses the theme, until the cache is
  cleared.
- **Who**: Site Administrators who upgrade a theme that a journal uses,
  with the theme row's "Upgrade" (a journal's Settings › Website ›
  "Plugins", or Administration › Site Settings › "Plugins") or with the
  Plugin Gallery's "Upgrade"; and every reader of those journals,
  signed in or not.
- **Way round**: on screen, once known: Administration › "Delete
  Template Cache" (Site Administrator), or "Save" on "Appearance" ›
  "Theme" with nothing changed (a Journal Manager of any journal).
  Either one clears the compiled styles of every journal on the site at
  once, so one press is enough.

Medium: the upgrade looks done and is not, silently, but one press on
screen repairs it for the whole site. A theme release that fixes a
broken or unreadable page would keep that page broken, with no sign,
until someone presses it; a case like that met in the field would argue
for high.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main` (OJS, OMP or OPS); the journal,
  press or server `publicknowledge`, which uses "Default Theme".
- The web server can write the application's `cache/` folder, as on
  any working install (where it cannot, every style is compiled afresh
  on each page load and the fault does not show).
- Two packages of a small theme built on "Default Theme", each a
  `.tar.gz` of one folder `ir1201a/`, on the computer.
  [lib.js](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/upgraded-theme-keeps-old-styles/lib.js)
  builds them (`buildPackages(dir)`); by hand, `tar -czf <file> ir1201a`
  in the folder's parent.
  - `ir1201a-1.0.0.0.tar.gz`, folder `ir1201a/` with four files.

    `version.xml`:

    ```xml
    <?xml version="1.0" encoding="UTF-8"?>
    <!DOCTYPE version SYSTEM "../../../lib/pkp/dtd/pluginVersion.dtd">
    <version>
        <application>ir1201a</application>
        <type>plugins.themes</type>
        <release>1.0.0.0</release>
        <date>2026-12-01</date>
        <lazy-load>1</lazy-load>
        <class>Ir1201aThemePlugin</class>
    </version>
    ```

    `index.php`:

    ```php
    <?php
    require_once __DIR__ . '/Ir1201aThemePlugin.php';
    return new \APP\plugins\themes\ir1201a\Ir1201aThemePlugin();
    ```

    `Ir1201aThemePlugin.php`, the theme, which adds one style of its
    own to "Default Theme":

    ```php
    <?php
    namespace APP\plugins\themes\ir1201a;

    use PKP\plugins\ThemePlugin;

    class Ir1201aThemePlugin extends ThemePlugin
    {
        public function init()
        {
            $this->setParent('defaultthemeplugin');
            $this->addStyle('ir1201astyle', 'styles/ir1201a.less');
        }

        public function getDisplayName()
        {
            return 'ir1201a Theme';
        }

        public function getDescription()
        {
            return 'ir1201a Theme, version 1.0.0.0.';
        }
    }
    ```

    `styles/ir1201a.less`, a red bar across the top of every page:

    ```less
    @ir1201aColour: #c00000;
    body { border-top: 9px solid @ir1201aColour; }
    .ir1201a-v1-0-0-0 { color: @ir1201aColour; }
    ```
  - `ir1201a-1.0.1.0.tar.gz`: the same folder with
    `<release>1.0.1.0</release>` (and "1.0.1.0" in the description),
    and a green bar:

    ```less
    @ir1201aColour: #008000;
    body { border-top: 9px solid @ir1201aColour; }
    .ir1201a-v1-0-1-0 { color: @ir1201aColour; }
    ```

Steps:

1. Sign in as `admin`.
2. Open Settings › Website
   (`/index.php/publicknowledge/management/settings/website`) and its
   "Plugins" tab.
3. Press "Upload A New Plugin", press "Upload File", choose
   `ir1201a-1.0.0.0.tar.gz` and press "Save". The notice reads
   "Successfully installed version 1.0.0.0".
4. Tick the "ir1201a Theme" row's box under "Theme Plugins". The notice
   reads "The plugin "ir1201a Theme" has been enabled."
5. Open the "Appearance" tab and its "Theme" tab, choose "ir1201a
   Theme" under "Theme" and press "Save".
6. In a private browser window, open the home page
   (`/index.php/publicknowledge`). A red bar runs across the top of the
   page.
7. Back on Settings › Website › "Plugins", press the "ir1201a Theme"
   row's arrow, then "Upgrade". In the "Upgrade Plugin" window, press
   "Upload File", choose `ir1201a-1.0.1.0.tar.gz` and press "Save".
8. In a new private browser window, open the home page again, then
   "About", then one published item: on OJS the article "Signalling
   Theory Dividends" (`/index.php/publicknowledge/article/view/1`), on
   OMP the book "Bomb Canada and Other Unkind Remarks in the American
   Media" (`/catalog/book/5`), on OPS the preprint "The Facets Of Job
   Satisfaction: A Nine-Nation Comparative Study Of Construct
   Equivalence" (`/preprint/view/2`).

**Expected**: step 7 puts 1.0.1.0's styles in force. Step 8 shows the
green bar on every page.

**Observed**: step 7 closes the window with the notice "Successfully
upgraded to version 1.0.1.0", and the server logs no error. The
plugin's folder holds 1.0.1.0 and its version record reads 1.0.1.0.
Step 8 shows the red bar on the home page, About and the item. The
page links the theme's style as
`/index.php/publicknowledge/$$$call$$$/page/page/css?name=ir1201astyle`;
that address still returns the styles compiled from 1.0.0.0 (they
contain the `.ir1201a-v1-0-0-0` selector), with a `Last-Modified` time
of step 6's first page load.

Then "Save" on "Appearance" › "Theme" with nothing changed, and the
home page in a new private window: the green bar, and the address
returns the styles compiled from 1.0.1.0 (`.ir1201a-v1-0-1-0`).

## Cause

`PageHandler::css()` (`lib/pkp/controllers/page/PageHandler.php`, line
76) serves a theme's `.less` style from a compiled copy in the
application's `cache/` folder. It compiles the style only when that
file is missing (line 114) and otherwise sends the file as it is. The
file's name comes from `PKPTemplateManager::getCachedLessFilePath()`
(`PKPTemplateManager.php`, line 591): the context's ID, the style's
name and a checksum of the base URL, `cache/1-ir1201astyle-<n>.css`.
Nothing in the name changes when the theme's files do, so the copy
stays in force until something deletes it.

`PKPTemplateManager::clearCssCache()` (line 1813) deletes every
`cache/*.css` file, for every context of the site. It runs when a
context or the site saves its theme (`PKPContextController::editTheme()`,
`PKPSiteController::editTheme()`), when an edit changes a context's
theme (`PKPTemplateManager::clearThemeTemplateCache()`), and on
Administration › "Delete Template Cache"
(`AdminHandler::clearTemplateCache()`). `PluginHelper::upgradePlugin()`
(`lib/pkp/classes/plugins/PluginHelper.php`, line 281) deletes the
plugin's folder, copies the new release's files in, runs its
`upgrade.xml` when it has one and records the new version (line 341),
but does not call it. The next page load is served the copy compiled
from the replaced release.

The fault is as old as the shared library's theme plugins. The first
ones
([8898d6a190](https://github.com/pkp/pkp-lib/commit/8898d6a1903963fcbf797b49c5963448cc24c641),
2013) compiled a theme's LESS into a stylesheet kept in `cache/` and
rebuilt only when missing, while the upload form's upgrade
(`UploadPluginForm::_upgradePlugin()`, older still) already replaced a
plugin's files without touching it. Later changes moved both pieces
and kept the gap: a cached file per theme
([66757c8e44](https://github.com/pkp/pkp-lib/commit/66757c8e44e3e2a3da5fca913b4b19afb72dd1af),
2013), the upgrade moved into `PluginHelper`
([2af7328276](https://github.com/pkp/pkp-lib/commit/2af732827661dd5ccfe9e698954593c2b60b0c8a),
2014), and the cache moved into `getCachedLessFilePath()` with the 3.0
theme API
([f83f899c7d](https://github.com/pkp/pkp-lib/commit/f83f899c7de85c56360a5ade345d9824d1a2a1f9),
2016).

Reach:

- The row's "Upgrade" on Settings › Website (walked, the three apps),
  and on Administration › Site Settings › "Plugins", which posts the
  same form to the same `upgradePlugin()` (code).
- The Plugin Gallery's "Upgrade": `PluginGalleryGridHandler::installPlugin()`
  calls the same `upgradePlugin()` (code; the gallery's list does not
  load on the test installs).
- Every journal, press or server using the theme, and the site when
  the site uses it: each has its own compiled copy (the context ID in
  the name), and none is deleted (code).
- PKP's gallery themes: Classic, Health Sciences, Immersion, Pragma and
  Bootstrap 3 each register their main stylesheet from a `.less` file
  with `addStyle()` (read from their GitHub repositories' default
  branches), so an upgrade of any of them meets the fault. They are
  themes of their own, not built on "Default Theme"; a style a theme
  adds as a plain `.css` file is linked as it is and follows the
  upgrade (`ThemePlugin::addStyle()`).
- Styles a plugin builds for the `PageHandler::getCompiledLess` hook are
  cached under the same name and go stale on that plugin's upgrade the
  same way (code).
- The application's own upgrade (`php tools/upgrade.php upgrade`) on an
  install upgraded in place, read in the code and not walked: the new
  release's "Default Theme" styles, and those of any bundled theme, are
  served from the copies compiled before the upgrade until the cache is
  cleared. No app's `upgrade.xml` calls `clearCssCache()` on main, 3.5
  or 3.4, and the upgrade clears only the data cache
  (`Installer::clearDataCache()`). OJS's last call ran only on an
  upgrade from 3.0.1 and went with the 3.0 upgrade scripts
  ([29597c6c8b](https://github.com/pkp/ojs/commit/29597c6c8b66d7dfcc835011a650a91e641f1b0e),
  2021).

## Proposed fix

In `PluginHelper::upgradePlugin()`, delete the compiled styles once the
upgrade has succeeded, the way a theme save does in
`PKPContextController::editTheme()`
([fix.diff](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/upgraded-theme-keeps-old-styles/fix.diff)):

```diff
+use APP\core\Application;
 use APP\install\Install;
 use APP\install\Upgrade;
+use APP\template\TemplateManager;
@@ upgradePlugin()
-        return $this->extractPlugin($path, $originalFileName, function (string $pluginFolder) use ($category, $plugin): Version {
+        $pluginVersion = $this->extractPlugin($path, $originalFileName, function (string $pluginFolder) use ($category, $plugin): Version {
@@
             }
         });
+
+        // Styles compiled from the replaced version's LESS files are served from cache/*.css until cleared
+        TemplateManager::getManager(Application::get()->getRequest())->clearCssCache();
+        return $pluginVersion;
     }
```

The call sits after `extractPlugin()` returns, outside the `try` whose
`catch` deletes the new release's files: an error while clearing (a
file another request deleted first) then cannot remove a release whose
version is already recorded. It runs only when the upgrade succeeded,
since a refused or failed upgrade throws before it. It clears for every
plugin, not only themes, because a generic plugin's styles built
through `PageHandler::getCompiledLess` are cached the same way. Each
copy is rebuilt at its next request, as after a theme save.

Tried on `main` in OJS, OMP and OPS, with the call in this place:
step 7 gives the same notice and leaves no compiled copy of the
theme's style in `cache/`, and step 8 shows the green bar on the home
page, About and the item. As a neighbour check, with the fix applied
and with it removed: after step 6, step 7 with the installed
`ir1201a-1.0.0.0.tar.gz` again is refused ("Plugin already installed,
and is newer than the version available in the gallery.") before any
file is touched, and the compiled copy and the red bar stay as they
were.

**Alternatives**:

- Put the theme's version in the compiled file's name
  (`getCachedLessFilePath()`): it would also cover the application's
  upgrade and files replaced by hand, but the method knows only the
  style's name, not which theme registered it, and old copies would
  pile up in `cache/`. A larger change for the same result on screen.
- Ask theme authors to ship an `upgrade.xml` with
  `<code function="clearCssCache" />`: every theme would have to know
  it, and OMP's `APP\install\Upgrade` has no such method.
- Clear only when the category is `themes`: misses the
  `getCompiledLess` styles above.

**What goes with it**:

- Not covered: the application's upgrade (Reach) and a release whose
  files are put in place by hand and recorded with
  `lib/pkp/tools/installPluginVersion.php`. The same call at the end of
  a successful run of the shared installer, `Installer::postInstall()`,
  would cover the application's upgrade on all three apps; not tried,
  since no walk here upgrades the application.
- The stylesheet's address does not change with the release, so a
  returning reader's browser may still show its own copy for a while
  after the fix (a guess: the walks used fresh browsers);
  `pkp/pkp-lib#4841` (open) asks for addresses that change with a
  theme's assets.
- Backport: on 3.5 and 3.4 `upgradePlugin()` has no gallery check
  before `return $this->extractPlugin(` (`PluginHelper.php`, line 179 on 3.5, 180 on 3.4),
  so the diff's second hunk needs its context adjusting; the change is
  the same. On 3.3, which has no `extractPlugin()`, add
  `import('classes.template.TemplateManager');` beside the file's other
  imports and put the `clearCssCache()` call before
  `return $pluginVersion;` at the end of `upgradePlugin()`
  (`PluginHelper.inc.php`, line 230), as 3.3's own
  `Upgrade::clearCssCache()` makes it.

Small: a few lines in one shared class, following the theme save's
pattern, tried on the three apps.

## Evidence

- By hand: the Steps above, with the two packages built by
  [lib.js](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/upgraded-theme-keeps-old-styles/lib.js)
  (`buildPackages(dir)` writes `pkg/ir1201a-1.0.0.0.tar.gz` and
  `pkg/ir1201a-1.0.1.0.tar.gz` under `dir`).
- Kept script:
  [walk.js](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/upgraded-theme-keeps-old-styles/walk.js),
  run on a dataset fleet reset first, per app:
  `bin/app-lock.sh shared ojs -- env PROBE_FEATURE=issues-ir1201a PROBE_AGENT=ir1201a node bin/probe.js ojs shared/playwright/checks/issues/upgraded-theme-keeps-old-styles/walk.js`
  (`neighbour` as the last argument runs the fix's neighbour check
  alone; `PKP_E2E_LINE=stable-3_5_0` in front for 3.5). Besides the
  Steps it reads the compiled file in `cache/`, walks the way round
  ("Save" on "Appearance" › "Theme"), and at its end chooses "Default
  Theme" again, deletes the theme through its row and removes
  `plugins/themes/ir1201a`.
- Walked on PostgreSQL (the default dataset, pkp/datasets `45d4a191`,
  2026-11-30), as `admin` on `publicknowledge`, signed-out readers in
  fresh browsers: `main` OJS `36e281175d`, OMP `627e18273`, OPS
  `f1d90ebc59` (lib/pkp `3e56836292`); `stable-3_5_0` OJS `39e61ecc49`,
  OMP `ba0940440`, OPS `36393b60f6` (lib/pkp `c0a2734ef7`). The
  compiled file's time did not change across step 7.
- Code reads, 3.4: lib/pkp `stable-3_4_0` `875733ba76`, the same
  `PageHandler::css()` cache check (line 111) and an `upgradePlugin()`
  with no `clearCssCache()` (`PluginHelper.php`, line 178); OJS
  `stable-3_4_0` `5562ca3959`, `upgrade.xml` without the call. 3.3:
  lib/pkp `stable-3_3_0` `6ef2dd2cdb`, the same cache check
  (`PageHandler.inc.php`, line 97) and `PluginHelper.inc.php`
  `upgradePlugin()` (line 176) with no call; OJS `stable-3_3_0`
  `93dbc583ca`, `upgrade.xml` calling it only from 3.0.1. OMP and OPS
  share lib/pkp.
- Introduced: at 8898d6a190 (2013-09-17, Alec Smecher, committed
  directly, no PR; `*8265*` is PKP's old bug tracker) a theme's LESS
  was compiled into the stylesheet kept in `cache/`, rebuilt when
  `file_exists()` failed (`PKPTemplateManager`, line 90), and
  `UploadPluginForm::_upgradePlugin()` existed (its 2012 move into
  lib/pkp is cca0be2b21). 66757c8e44 and 2af7328276 are also Alec
  Smecher's direct commits; f83f899c7d is Nate Wright's, merged in
  `pkp/pkp-lib#1586` by Alec Smecher on 2016-07-06. `clearCssCache()`
  came with e898924261 (2016-08-18); "Delete Template Cache" has
  called it since 693babd765 (`pkp/pkp-lib#2592`, 2017-09-25).
- Gallery themes, read 2026-12-01 on raw.githubusercontent.com:
  `pkp/classic`, `pkp/healthSciences`, `pkp/immersion` (`main`,
  `<Name>ThemePlugin.inc.php`), `pkp/pragma` (`PragmaThemePlugin.php`)
  and `pkp/bootstrap3` (`BootstrapThreeThemePlugin.php`), their
  `addStyle()` calls; which of their releases the gallery lists was not
  read.
- Upstream: searched pkp/pkp-lib, pkp/ojs, pkp/omp, pkp/ops and
  pkp/ui-library (theme upgrade css cache, clearCssCache, upgrade plugin
  stylesheet cache, theme upgrade styles not updated, upgradePlugin
  cache, getCachedLessFilePath, PluginHelper upgradePlugin, and others).
  Related, not the same fault: `pkp/pkp-lib#4841` (open) and
  `pkp/pkp-lib#8018` (closed, not planned) are about the browser's own
  copy after a theme's files change.
- Not driven: the Plugin Gallery's "Upgrade"; the site's own Plugins
  list and a site-wide theme; a theme in use by a second journal; the
  application's upgrade; 3.4 and 3.3. Unverified: the browser's own
  copy under "What goes with it".
