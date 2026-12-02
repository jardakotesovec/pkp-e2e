<?php
// Kept check of the PR review of pkp/pkp-lib#13912 (crossref-ojs#128, crossref-ops#85, the pointer bumps ojs#6148 and
// ops#1538): what the Crossref file carries for an abstract and for a reviewer's competing-interests statement, from
// stored HTML, built with the plugin's own export (validation off) and written to <outDir>/<case>.xml for
// validate.php. Run on a dataset fleet at the PR head and, on a fresh reset, at the base (the crossref submodule at
// its pointer): the same cases, compared file by file.
// Writes to the database: DOIs on (prefix 10.1234, "Articles" and "Peer Review"), Crossref chosen with a depositor,
// a DOI on the work's current version and on the review, the work's abstract (per case) and the review's statement,
// review method "Open" (per case). Reset the fleet after.
// Cases: the abstract ones (a*) on the work (OJS 17, OPS 2), the statement ones (c*, OJS only) on a completed review of
// OJS 10. A case's HTML is what the rich-text box stores (TinyMCE: paragraphs on lines of their own).
// --sweep: instead of the cases, every published work's own abstract as the dataset holds it (stored: the DOI settings and a DOI per work).
// Usage: PKP_CONFIG_FILE=<the fleet's config> php drive.php <app root> <contextPath> <outDir> [--sweep]
$root = $argv[1];
define('INDEX_FILE_LOCATION', $root . '/index.php');
chdir($root);
require $root . '/lib/pkp/classes/cliTool/CommandLineTool.php';

use APP\core\Application;
use APP\facades\Repo;
use Illuminate\Support\Facades\DB;
use PKP\plugins\PluginRegistry;
use PKP\submission\reviewAssignment\ReviewAssignment;

class Pr13912Drive extends \PKP\cliTool\CommandLineTool
{
    public const ABSTRACTS = [
        'a01-issue' => "<p>First paragraph with an <em>italic</em> word.</p>\n<p>Second paragraph.</p>",
        'a02-inline' => '<p>Line one<br>Line&nbsp;&nbsp;two with <strong>bold</strong>, <u>under</u>, H<sub>2</sub>O, x<sup>2</sup>, <b><i>both</i></b> and a <a href="https://example.org">link</a>.</p>',
        'a03-lists' => "<p>Intro:</p>\n<ul>\n<li>one</li>\n<li><em>two</em></li>\n</ul>\n<ol>\n<li>first\n<ol>\n<li>nested</li>\n</ol>\n</li>\n</ol>\n<p>Outro.</p>",
        'a04-styled-empty' => "<p><span style=\"color: #000;\">Styled</span> text</p>\n<p>&nbsp;</p>\n<p class=\"x\">After an empty one</p>",
        'a05-plain-legacy' => "Plain text, p < 0.05, AT&T,\nn<50 and two\n\nlines.",
        'a06-blocks' => "<h2>Background</h2>\n<p>Text.</p>\n<blockquote><p>Quoted.</p></blockquote>\n<table><tbody><tr><td>a</td><td>b</td></tr></tbody></table>",
        'a07-only-empty' => '<p>&nbsp;</p>',
        'a08-list-in-list' => "<ul>\n<li>\n<ul>\n<li>deep</li>\n</ul>\n</li>\n<li></li>\n</ul>",
        'a09-entities' => '<p>a &lt;b&gt; &amp; c &quot;q&quot; caf&eacute; &#8211; ü</p>',
        'a10-br-in-format' => '<p><strong>bold<br>still bold</strong> plain</p>',
        'a11-pre-script' => "<pre>code  kept?</pre>\n<p>x<script>alert(1)</script>y<img src=\"z.png\" alt=\"img\">z</p>",
        'a12-math-mixed' => '<p>E = mc<sup>2</sup>, <em>p</em>&lt;0.05, x<i>y</i>z</p>',
    ];

    public const STATEMENTS = [
        'c01-issue' => '<p><span style="color: #000;">I co-authored a paper with the <em>first</em> author.</span></p>',
        'c02-blocks' => "<p>One.</p>\n<p>Two:</p>\n<ul>\n<li>a</li>\n<li><strong>b</strong></li>\n</ul>",
        'c03-plain-legacy' => 'None & no <conflicts>, p < 0.05',
        'c04-only-empty' => '<p>&nbsp;</p>',
        'c05-link-sup' => '<p>Funded by <a href="https://x.org">X</a> (grant 10<sup>4</sup>).</p>',
    ];

    public function execute()
    {
        [$path, $outDir] = $this->argv;
        $sweep = in_array('--sweep', $this->argv);
        @mkdir($outDir, 0777, true);
        $context = Application::getContextDAO()->getByPath($path);
        $app = str_starts_with(Application::get()->getName(), 'ojs') ? 'ojs' : 'ops';
        $root = dirname(INDEX_FILE_LOCATION);
        $contextDao = Application::getContextDAO();
        $context->setData('enableDois', true);
        $context->setData('doiPrefix', '10.1234');
        $context->setData('enabledDoiTypes', ['publication', 'peerReview']);
        $context->setData('registrationAgency', 'crossrefplugin');
        $contextDao->updateObject($context);
        $context = $contextDao->getById($context->getId());
        PluginRegistry::loadCategory('generic', true, $context->getId());
        $generic = PluginRegistry::getPlugin('generic', 'crossrefplugin');
        $generic->setEnabled(true);
        $generic->updateSetting($context->getId(), 'depositorName', 'Public Knowledge Project');
        $generic->updateSetting($context->getId(), 'depositorEmail', 'dbarnes@mailinator.com');
        PluginRegistry::loadCategory('importexport', true, $context->getId());
        $plugin = PluginRegistry::getPlugin('importexport', 'CrossrefExportPlugin');
        $out = ['app' => $app, 'crossref' => trim((string) @shell_exec('git -C ' . escapeshellarg("$root/plugins/generic/crossref") . ' rev-parse --short HEAD')), 'cases' => []];

        if ($sweep) {
            // Every work's own abstract, as the dataset holds it; nothing stored
            // Published works only (what is deposited), each current version given a DOI
            foreach (Repo::submission()->getCollector()->filterByContextIds([$context->getId()])->filterByStatus([\PKP\submission\PKPSubmission::STATUS_PUBLISHED])->getMany() as $submission) {
                $publication = $submission->getCurrentPublication();
                if (!$publication->getData('doiId')) {
                    Repo::publication()->edit($publication, ['doiId' => Repo::doi()->mintDoi($context)]);
                    $submission = Repo::submission()->get($submission->getId());
                }
                $out['cases']['w' . $submission->getId()] = $this->build($plugin, $context, [$submission], $plugin->getSubmissionFilter(),
                    "$outDir/w{$submission->getId()}.xml", '#<jats:abstract\\b.*?</jats:abstract>#s', ['stored' => $submission->getCurrentPublication()->getData('abstract')]);
            }
            echo json_encode($out, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE), "\n";
            return;
        }
        $workId = $app === 'ojs' ? 17 : 2;
        $publication = Repo::submission()->get($workId)->getCurrentPublication();
        if (!$publication->getData('doiId')) {
            Repo::publication()->edit($publication, ['doiId' => Repo::doi()->mintDoi($context)]);
        }
        foreach (self::ABSTRACTS as $case => $html) {
            $publication = Repo::publication()->get($publication->getId());
            Repo::publication()->edit($publication, ['abstract' => ['en' => $html, 'fr_CA' => $case === 'a01-issue' ? '<p>Premier <em>paragraphe</em>.</p><p>Second.</p>' : '']]);
            $out['cases'][$case] = $this->build($plugin, $context, [Repo::submission()->get($workId)], $plugin->getSubmissionFilter(), "$outDir/$case.xml",
                '#<jats:abstract\b.*?</jats:abstract>#s', ['stored' => $html]);
        }

        if ($app === 'ojs') {
            $ra = Repo::reviewAssignment()->getCollector()->filterBySubmissionIds([10])->getMany()->first(fn ($r) => $r->getDateCompleted());
            Repo::reviewAssignment()->edit($ra, ['considered' => ReviewAssignment::REVIEW_ASSIGNMENT_CONSIDERED, 'dateConsidered' => $ra->getDateCompleted(),
                'isReviewPubliclyVisible' => true, 'reviewMethod' => ReviewAssignment::SUBMISSION_REVIEW_METHOD_OPEN,
                'doiId' => $ra->getData('doiId') ?: Repo::doi()->mintDoi($context)]);
            foreach (self::STATEMENTS as $case => $html) {
                Repo::reviewAssignment()->edit(Repo::reviewAssignment()->get($ra->getId()), ['competingInterests' => $html]);
                $out['cases'][$case] = $this->build($plugin, $context, [Repo::reviewAssignment()->get($ra->getId())], $plugin->getPeerReviewFilter(), "$outDir/$case.xml",
                    '#<competing_interest_statement\b.*?</competing_interest_statement>#s', ['stored' => $html, 'reviewId' => $ra->getId()]);
            }
        }
        echo json_encode($out, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE), "\n";
    }

    private function build($plugin, $context, array $objects, string $filter, string $file, string $pattern, array $case): array
    {
        $warnings = [];
        set_error_handler(function (int $no, string $message, string $f, int $line) use (&$warnings) {
            $warnings[] = $message . ' (' . basename($f) . ':' . $line . ')';
            return true;
        });
        try {
            $errors = [];
            $xml = $plugin->exportXML($objects, $filter, $context, true, $errors);
            file_put_contents($file, $xml);
            preg_match_all($pattern, $xml, $m);
            $case['xml'] = $m[0];
            $case['file'] = $file;
        } catch (\Throwable $e) {
            $case['exception'] = get_class($e) . ': ' . substr($e->getMessage(), 0, 400) . ' at ' . basename($e->getFile()) . ':' . $e->getLine();
        } finally {
            restore_error_handler();
        }
        if ($warnings) {
            $case['warnings'] = array_slice(array_unique($warnings), 0, 5);
        }
        return $case;
    }
}

$tool = new Pr13912Drive(array_merge([$argv[0]], array_slice($argv, 2)));
$tool->execute();
