<?php
/**
 * pkp-lib#13856 (XSLTransformer without LIBXML_NOENT): does any transform the
 * apps run give a different result? Loads XSLTransformer.php as committed at two
 * lib/pkp refs and runs the shipped inputs through both:
 *  - OMP's ONIX code lists: every locale's ONIX_BookProduct_Codelists.xml through
 *    lib/pkp/xml/onixFilter.xsl, for every list number in the file
 *    (ONIXCodelistItemDAO::_getCache);
 *  - OMP's native export of a publication format: a Product node through
 *    plugins/importexport/native/onixProduct2NativeXml.xsl
 *    (PublicationFormatNativeXmlFilter), with markup-like and non-ASCII text.
 * Usage: php xslt-output-diff.php <omp checkout> <base ref> <pr ref>
 * Prints one line per input and a final "identical: n/n".
 */
[$self, $omp, $baseRef, $prRef] = $argv + [null, null, null, null];
if (!$prRef) { fwrite(STDERR, "usage: php xslt-output-diff.php <omp> <base ref> <pr ref>\n"); exit(2); }
chdir($omp);

function loadVariant(string $ref, string $ns): string {
    $src = shell_exec('git -C lib/pkp show ' . escapeshellarg("$ref:classes/xslt/XSLTransformer.php"));
    if (!$src) { fwrite(STDERR, "cannot read XSLTransformer.php at $ref\n"); exit(2); }
    $src = str_replace('namespace PKP\xslt;', "namespace $ns;", $src);
    $src = str_replace('use PKP\config\Config;', '', $src);
    $src = str_replace('use PKP\file\FileManager;', '', $src);
    $src = "<?php namespace $ns; class Config { static function getVar(\$s, \$k) { return null; } } class FileManager { function fileExists(\$f) { return file_exists(\$f); } } ?>" . $src;
    $tmp = tempnam(sys_get_temp_dir(), 'xslt');
    file_put_contents($tmp, $src);
    require $tmp;
    unlink($tmp);
    $flags = [];
    preg_match_all('/->load(?:XML)?\([^)]*\)/', $src, $flags);
    echo "$ref: " . implode(' ', array_unique($flags[0])) . "\n";
    return "$ns\\XSLTransformer";
}

$A = loadVariant($baseRef, 'VBase');
$B = loadVariant($prRef, 'VPr');
echo 'libxml ' . LIBXML_DOTTED_VERSION . ', PHP ' . PHP_VERSION . "\n";

$total = 0; $same = 0;
function run(string $cls, array $params, $xml, int $xmlType, string $xsl): string {
    $t = new $cls();
    $t->setParameters($params);
    $t->setRegisterPHPFunctions(true);
    return (string) $t->transform($xml, $xmlType, $xsl, $cls::XSL_TRANSFORMER_DOCTYPE_FILE, $cls::XSL_TRANSFORMER_DOCTYPE_STRING);
}
function compare(string $label, string $a, string $b): void {
    global $total, $same;
    $total++;
    $ok = $a === $b && $a !== '';
    if ($ok) $same++;
    echo sprintf("%-60s %s (%d bytes)\n", $label, $ok ? 'same' : 'DIFFERENT', strlen($b));
}

foreach (glob('locale/*/ONIX_BookProduct_Codelists.xml') as $file) {
    preg_match_all('/<CodeListNumber>(\d+)<\/CodeListNumber>/', file_get_contents($file), $m);
    $lists = array_unique($m[1]);
    $diff = [];
    $bytes = 0;
    foreach ($lists as $n) {
        $a = run($A, ['listName' => $n], $file, 2, 'lib/pkp/xml/onixFilter.xsl');
        $b = run($B, ['listName' => $n], $file, 2, 'lib/pkp/xml/onixFilter.xsl');
        $bytes += strlen($b);
        if ($a !== $b || $a === '') $diff[] = $n;
    }
    $total++;
    if (!$diff) $same++;
    echo sprintf("%-60s %s (%d lists, %d bytes)\n", "$file onixFilter.xsl", $diff ? 'DIFFERENT lists ' . implode(',', $diff) : 'same', count($lists), $bytes);
}

$product = '<Product xmlns="http://ns.editeur.org/onix/3.0/reference"><RecordReference>x</RecordReference>'
    . '<DescriptiveDetail><ProductComposition>00</ProductComposition><ProductForm>BC</ProductForm>'
    . '<Measure><MeasureType>01</MeasureType><Measurement>21</Measurement><MeasureUnitCode>cm</MeasureUnitCode></Measure>'
    . '<CountryOfManufacture>CA</CountryOfManufacture></DescriptiveDetail>'
    . '<ProductSupply><SupplyDetail><Supplier><SupplierName>Café &amp; &lt;b&gt;Söhne&lt;/b&gt; &#169;</SupplierName></Supplier>'
    . '<Price><PriceAmount>10</PriceAmount><CurrencyCode>CAD</CurrencyCode></Price></SupplyDetail></ProductSupply></Product>';
compare('native export Product onixProduct2NativeXml.xsl',
    run($A, [], $product, 1, 'plugins/importexport/native/onixProduct2NativeXml.xsl'),
    run($B, [], $product, 1, 'plugins/importexport/native/onixProduct2NativeXml.xsl'));

echo "identical: $same/$total\n";
exit($same === $total ? 0 : 1);
