# Server administrator: the command-line plugin installer stops with a PHP fatal error on plugins that ship with the application

- **Severity** low
- **Effort** small
- **Kind** defect
- **Crash** server
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: OJS, OMP, OPS (code)
- **Introduced** `pkp/pkp-lib#2595` for `pkp/pkp-lib#2503` · [f87590eb0d](https://github.com/pkp/pkp-lib/commit/f87590eb0d5b0185c2cb76b10e7a43c2cbc2773a) · 2017-06-19 · Bozana Bokan (bozana)
- **Upstream** none found (2026-12-01)
- **Tracked in** spec U62 [A17](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U62-plugins-management.md#a17)
- **Checked** 2026-12-01, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5

## Summary

A server administrator runs the command-line tool
`lib/pkp/tools/installPluginVersion.php` on a plugin's "version.xml"
to install a version put in place by hand. On a plugin whose
"version.xml" names no class and whose folder has no "index.php" file,
the tool records the version and then fails before the plugin's
installation step, printing a PHP fatal error ("Class … not found")
and ending with an error status.

"Dublin Core 1.1 metadata" fails this way in every app, and "Crossref
Manager Plugin" on a journal and a preprint server. Read from their
files, a journal's "Usage event" and "Review Report" and a press's
"Monograph Report" and "Review Report" fail the same way. The Plugins
lists load these plugins without trouble. An administrator who updates
one of them by hand cannot finish the update with the tool.

## Impact

- **Lost**: today, nothing beyond the run itself. The skipped
  installation step registers filters for Dublin Core and Crossref and
  site settings for "Usage event"; the report plugins have none. Every
  current release of these plugins installs the same filters and
  settings as the release the application ships, so the step has
  nothing new to add (read in the code).
- **Who**: a server administrator with shell access who updates one of
  these plugins by hand. Crossref is the one released apart from the
  application.
- **Way round**: `php tools/upgrade.php upgrade` runs every plugin's
  installation step (read in the code, not walked). The Plugins list's
  "Upgrade" does not help once the tool has recorded the version: it
  refuses the same release as not newer (read in the code).

Low: no current release loses anything, and the failure is loud. A
release whose installation step adds a filter group, a table or an
email template would lose that addition when installed with the tool,
which would make it medium.

## Steps to reproduce

Preconditions:

- The default dataset, OJS, OMP or OPS `main`, on the server you have
  a shell on.

The tool is run on the plugin's files as the application ships them.
A newer release whose `version.xml` also names no class fails the same
way.

1. Sign in as `admin` and open Settings › Website › "Plugins". Under
   "Metadata Plugins", "Dublin Core 1.1 metadata" is listed and ticked.
2. On the server, in the application's root folder, run
   `php lib/pkp/tools/installPluginVersion.php plugins/metadata/dc11/version.xml`,
   then `echo $?`.
3. (OJS, OPS) Run the same on Crossref:
   `php lib/pkp/tools/installPluginVersion.php plugins/generic/crossref/version.xml`.
   [3.5: on OJS this one ends without error; its `version.xml` there
   names `<class>CrossrefPlugin</class>`.]
4. Reload Settings › Website › "Plugins".

**Expected**: each command ends with no output and exit status 0,
having recorded the version and run the plugin's installation step.

**Observed** (PHP 8.3): each command stops after recording the
version, with exit status 255:

```
PHP Fatal error:  Uncaught Error: Class "\APP\plugins\metadata\dc11\" not found in /…/lib/pkp/tools/installPluginVersion.php:81
Stack trace:
#0 /…/lib/pkp/tools/installPluginVersion.php(108): InstallPluginVersionTool->execute()
#1 {main}
  thrown in /…/lib/pkp/tools/installPluginVersion.php on line 81
```

For Crossref the class reads `"\APP\plugins\generic\crossref\"`. After
the reload (step 4) the list shows both plugins as before.

The same command on "Web Feed Plugin", whose `version.xml` names
`<class>WebFeedPlugin</class>`, and on "Default Theme", which has an
`index.php`, ends with exit status 0.

## Cause

`InstallPluginVersionTool::execute()` (`lib/pkp/tools/installPluginVersion.php`)
writes the version with `VersionDAO::insertVersion()`, then loads the
plugin on its own. It includes the folder's `index.php` when there is
one; otherwise it builds the class name from the descriptor alone:

```php
$fqcn = '\\APP\\' . strtr($pluginVersion->getProductType(), '.', '\\') . '\\' . $pluginVersion->getProduct() . '\\' . $pluginVersion->getProductClassName();
$plugin = new $fqcn();
```

`<class>` is optional in `version.xml` (`pluginVersion.dtd`), and
`getProductClassName()` is then empty, so the name ends in `\` and
`new` fails. The application never loads a plugin that way:
`PluginRegistry::instantiatePlugin()`, behind the Plugins lists and
every request, tries the namespaced `<Product>Plugin` class named after
the folder, then the folder's `index.php`. It passes the stored class
name only as an `instanceof` check.

The tool has never followed the registry's convention. Its plugin
loading came with `pkp/pkp-lib#2595` (2017), which only included
`index.php`. Dublin Core 1.1 never had one, so the tool has failed on
it since. On 2023-01-27 `f28fb8f76c` ("Support FQCN-based plugins")
added a first `<class>` path, used only when `<class>` held a full
namespaced name, and `8d57e935ec` ("Assemble FQCN from version
descriptor") replaced it with the name built above. Neither added the
registry's fallback, so neither changed the fault, only its message.
The 2023 wrapper removals deleted the `index.php` of more shipped
plugins, which now fail too: OJS `24687661e0` ("Removed plugin
wrappers from plugins that follow the pattern") and crossref-ojs
`33ab5bac3c` (`pkp/pkp-lib#8800`).

Reach:

- The plugins that ship with no `<class>` and no `index.php`: OJS
  `metadata/dc11`, `generic/crossref`, `generic/usageEvent`,
  `reports/reviewReport`; OMP `metadata/dc11`,
  `reports/monographReport`, `reports/reviewReport`; OPS
  `metadata/dc11`, `generic/crossref` (checked in the files on `main`;
  Dublin Core and Crossref walked). A third-party plugin written the
  same way fails the same. On OJS's 3.5 branch, crossref-ojs
  `04eeef7` ("Add missing class element", 2025-04-02) gave Crossref a
  `<class>`; `main` and OPS lack it.
- On 3.4 the same lines. On 3.3 the tool only includes `index.php`, so
  it stops at `$plugin->getName()` on `false` instead (both read in the
  code).
- No other code builds a plugin class from `version.xml`. The upload
  and "Upgrade" paths (`PluginHelper`) and the application's own
  install and upgrade load plugins through `PluginRegistry` (checked in
  the code).
- For a newer release, the row the tool writes before failing is the
  new version, marked current, and its installation step never ran
  (read in the code).
- Whether that loses anything today (read in the code): an installation
  step's filters go in through `FilterHelper::installFilterGroups()`,
  which skips a group already installed. Dublin Core's filter
  configuration has not changed since 2022. Each line's Crossref
  submodule is at its crossref-ojs branch tip, or differs from it in no
  XML file. On `stable-3_5_0` Crossref's last filter change (2025-03-20)
  only rewrote existing groups' output schema. The peer review filter
  group that `main`'s Crossref adds (`bef89cb`) ships with `main`
  itself. "Usage event" is not released on its own.

## Proposed fix

Load the plugin through the registry instead of building its class
name. Install it only when it registered, and let a failed load end
with a message and a non-zero exit status
([fix.diff](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/command-line-plugin-installer-fatal-error/fix.diff),
for `main` and `stable-3_5_0`):

```diff
-        $pluginPath = dirname($this->_descriptor);
-        if (file_exists($wrapperName = "{$pluginPath}/index.php")) {
-            // Old-style (non-FQCN) plugin class name
-            $plugin = include($wrapperName);
-        } else {
-            // Expect a wrapper-less plugin in a namespace.
-            $fqcn = '\\APP\\' . strtr($pluginVersion->getProductType(), '.', '\\') . '\\' . $pluginVersion->getProduct() . '\\' . $pluginVersion->getProductClassName();
-            $plugin = new $fqcn();
+        // Load the plugin the way the application does (PluginRegistry: the namespaced
+        // <Product>Plugin class, else the folder's index.php), from the folder the application
+        // loads it from, so a plugin whose version.xml names no <class> loads here too.
+        $pluginName = $pluginVersion->getProduct();
+        try {
+            $plugin = PluginRegistry::loadPlugin($matches[1], $pluginName);
+        } catch (Throwable $e) {
+            error_log($e->getMessage());
+            $plugin = null;
         }
-        if ($plugin && is_object($plugin)) {
-            PluginRegistry::register($matches[1], $plugin, $pluginPath);
+        // loadPlugin() also returns a plugin whose register() refused it: install only a registered one.
+        $plugin = $plugin ? PluginRegistry::getPlugin($matches[1], $plugin->getName()) : null;
+        if (!$plugin) {
+            error_log("Unable to load the plugin \"{$pluginName}\" from plugins/{$matches[1]}/{$pluginName}.");
+            return false;
         }
-        $plugin = PluginRegistry::getPlugin($matches[1], $plugin->getName());
 …
 $tool = new InstallPluginVersionTool($argv ?? []);
-$tool->execute();
+exit($tool->execute() ? 0 : 1);
```

`PluginRegistry::loadPlugin()` is the lookup the application itself
uses, so a plugin the tool installs is one the application can load;
the OJS pub-id export grids already call it for one plugin. The
`getPlugin()` check covers a plugin whose `register()` refuses, the
case of `pkp/pkp-lib#9384`, which today ends in a fatal error at
`getInstallMigration()`. The `try` covers a product name the registry
refuses (`/^[a-z0-9]+$/i`), which throws before `instantiatePlugin()`'s
own `try`. The last line makes every `false` from `execute()` exit 1,
the existing "Invalid type" refusal included.

Tried on `main` (OJS, OMP, OPS). With the fix in, both commands of the
Steps end with exit status 0 and no output, and the list is unchanged.
"Web Feed Plugin" and "Default Theme" exit 0 with the fix in and out.
A `version.xml` for a plugin `ir1201b-missing` that has no folder
fails with today's fatal error and exit 255. With the fix it prints
`Invalid product name "ir1201b-missing"` and the new "Unable to load
the plugin" line, and exits 1.

What the fix does not cover: the tool now loads the plugin from
`plugins/<category>/<application>`, the folder the application loads
it from, and no longer from the folder of the `version.xml` given. A
descriptor elsewhere, or one whose `<application>` differs from its
folder's name, installs the plugin in `plugins/` of that name, or
fails with the message. Before, it included that folder's
`index.php`, for a plugin the application itself would not load.

**Alternatives**:

- Fall back to `ucfirst($product) . 'Plugin'` when `<class>` is empty.
  It fixes these plugins but keeps a second copy of the registry's
  lookup, which can drift again as it did in 2023.
- Add `<class>` to each shipped `version.xml`, as crossref-ojs did on
  its 3.5 branch. It fixes only the plugins touched, not third-party
  plugins written to the convention.

**What goes with it**:

- Optionally, load the plugin before `insertVersion()`, so a plugin
  that cannot be loaded leaves the recorded version as it was. This is
  not in the tried diff, because a plugin's `register()` could then
  see the old version row.
- Backport: the diff applies as written to `stable-3_5_0`. On
  `stable-3_4_0` the same change works (its `PluginRegistry::loadPlugin()`
  does the same lookup), but that file's include line differs, so it
  has its own patch,
  [fix-3_4.diff](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/command-line-plugin-installer-fatal-error/fix-3_4.diff)
  (checked to apply, not tried). 3.3's loader includes only
  `index.php` and would need the change written for it.

Small: one block and the exit line in one tool, following the
registry's own loader.

## Evidence

- Kept script:
  `shared/playwright/checks/issues/command-line-plugin-installer-fatal-error/walk.js`,
  with `lib.js` beside it. It signs in as `admin`, reads the Plugins
  list, runs the tool in the app's root folder against the install's
  own configuration (`PKP_CONFIG_FILE`), and reads the list again; its
  `neighbour` mode runs the tool on `generic/webFeed`, `themes/default`
  and the missing plugin's descriptor alone. On a dataset install,
  reset first:
  `npm run fleet-prep -- --feature issues-ir1201b --dataset 2 --reset`,
  then
  `bin/app-lock.sh shared ojs,omp,ops -- env PROBE_FEATURE=issues-ir1201b PROBE_AGENT=ir1201b node bin/probe.js all shared/playwright/checks/issues/command-line-plugin-installer-fatal-error/walk.js [neighbour]`;
  3.5 with `PKP_E2E_LINE=stable-3_5_0` in front of both, feature
  `issues-ir1201b-3_5`, `PROBE_RUN=r35`.
- Walked on PostgreSQL, PHP 8.3.36, the default dataset (pkp/datasets
  `45d4a191`), as `admin` on `publicknowledge`:
  - `main`: OJS `36e281175d`, OMP `627e18273`, OPS `f1d90ebc59`, each
    lib/pkp `3e56836292`. Observed as written on all three.
  - `stable-3_5_0`: OJS `39e61ecc49`, OMP `ba0940440`, OPS
    `36393b60f6`, each lib/pkp `c0a2734ef7`. Dublin Core failed on all
    three and Crossref on OPS with the same message (line 81). OJS's
    Crossref (3.0.0.0, with `<class>`) ended with exit status 0.
- Fix trial on `main`, OJS, OMP, OPS:
  `node bin/try-fix.js apply …/fix.diff ojs omp ops`, the install
  reset, the walk and the `neighbour` mode; then `revert`, the install
  reset, and the `neighbour` mode again.
- Code reads:
  - The tool's history in lib/pkp: `f87590eb0d` (PR `pkp/pkp-lib#2595`,
    merged 2017-06-20) added the plugin loading; `f28fb8f76c` and
    `8d57e935ec` (2023-01-27; the API names no PR for `8d57e935ec`)
    as in the Cause; later commits reformatted it. OJS's `dc11` was
    added in 2010 (`5cf91ef5e4`) without an `index.php`, and its
    `version.xml` has never named a class.
  - The plugins without `<class>` and `index.php`: every
    `plugins/*/*/` of each app on `main` and `stable-3_5_0`; with
    `git ls-tree` on `upstream/stable-3_4_0` (OJS `5562ca3959`, OMP
    `1234b7fed`, OPS `ae94f46ceb`: Dublin Core in all three, OJS's
    resolver, DataCite and usage event, OMP's monograph report) and
    `upstream/stable-3_3_0` (OJS `93dbc583ca`, OMP `b94ac30df`, OPS
    `5489f8f980`: Dublin Core in all three).
  - The tool on `origin/stable-3_4_0` (lib/pkp `875733ba76`): the
    same logic as `main`, with `include("{$pluginPath}/index.php")` and
    an `installEmailTemplateData` block; `loadPlugin()` and
    `_instantiatePlugin()` do the registry's lookup. On
    `origin/stable-3_3_0` (lib/pkp `6ef2dd2cdb`):
    `@include("$pluginPath/index.php")`, then `$plugin->getName()`.
  - The installation steps: `Plugin::register()` hooks
    `updateSchema`, `installSiteSettings`, `installEmailTemplates` and
    `installFilters` on `Installer::postInstall`. `Installer`'s
    constructor loads every plugin, which is how
    `tools/upgrade.php upgrade` (`UpgradeTool::upgrade()`) runs them
    all.
    `PluginHelper::upgradePlugin()` refuses a package whose version is
    not newer than the recorded one (`manager.plugins.installedVersionNewer`).
  - Crossref: each submodule pointer against `origin/main` and
    `origin/stable-3_5_0` of crossref-ojs (OJS and OPS), and the log of
    `filter/filterConfig.xml` and `version.xml` on each.
- Upstream search 2026-12-01, pkp/pkp-lib, pkp/ojs, pkp/omp, pkp/ops,
  pkp/ui-library, pkp/crossref-ojs: `installPluginVersion`,
  `InstallPluginVersionTool`, `getProductClassName`, "class not found",
  "install plugin version tool fatal". `pkp/pkp-lib#9384` (closed) is
  another failure of the same tool, a plugin whose `register()`
  refused under maintenance; `pkp/pkp-lib#13693` (open) is about the
  tool's email template locales. Neither is this fault.
- Not driven: a newer release put in the folder by hand (the checkouts
  stay as fetched); `tools/upgrade.php upgrade` as the way round; the
  Plugins list's "Upgrade" after the tool; the 3.4 patch. 3.4 and 3.3
  not walked. MySQL not checked; the fault does not depend on the
  database.
