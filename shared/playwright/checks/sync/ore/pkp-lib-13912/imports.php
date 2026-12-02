<?php
// Kept check of the PR review of pkp/pkp-lib#13912 on `ore` (pkp-lib#13932, ojs#6150): every class, interface,
// trait or enum a plugin's PHP files import (`use` lines, and the classes, interfaces and traits it extends,
// implements or uses), resolved with the install's autoloader. Prints one JSON line: the names that do not resolve,
// each with the files that import it. Run from the app root (any line); writes nothing.
// Usage: php imports.php <plugin dir, e.g. plugins/generic/crossref>
$root = getcwd();
define('INDEX_FILE_LOCATION', $root . '/index.php');
require $root . '/lib/pkp/includes/bootstrap.php';
$dir = rtrim($argv[1], '/');
$missing = [];
$checked = 0;
$it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($dir, FilesystemIterator::SKIP_DOTS));
foreach ($it as $file) {
    if ($file->getExtension() !== 'php' || str_contains($file->getPathname(), '/tests/') || str_contains($file->getPathname(), '/vendor/')) {
        continue;
    }
    $src = file_get_contents($file->getPathname());
    preg_match_all('/^use\s+([A-Za-z0-9_\\\\]+)(?:\s+as\s+\w+)?;/m', $src, $m);
    foreach ($m[1] as $name) {
        $name = ltrim($name, '\\');
        if (!preg_match('/^(PKP|APP)\\\\/', $name)) {
            continue;
        }
        $checked++;
        if (!class_exists($name) && !interface_exists($name) && !trait_exists($name) && !enum_exists($name)) {
            $missing[$name][] = substr($file->getPathname(), strlen($dir) + 1);
        }
    }
}
echo json_encode(['plugin' => $dir, 'imports' => $checked, 'missing' => $missing], JSON_UNESCAPED_SLASHES), "\n";
