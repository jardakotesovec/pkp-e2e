<?php
// Helper of upgrade-key.js (spec U28, incidentals row INC1202): mints a one-click reviewer key on a
// loaded 3.4 database with OJS/OMP 3.4's own code, as 3.4's request email does
// (EditorAction::createMail(): AccessKeyManager::createKey(context id, reviewer id, review id,
// (numWeeksPerReview + 4) * 7)), after turning "One-click Reviewer Access" on the way 3.4's Review
// Setup form stores it (the context's `reviewerAccessKeysEnabled`, ContextDAO::updateObject()). Then
// it validates the key the way 3.4's ReviewerHandler::authorize() does (generateKeyHash(), then
// validateKey()), the control that the link worked before the upgrade. Prints one JSON line.
//   PKP_CONFIG_FILE=<a config naming the loaded 3.4 database> php8.2 mint-34.php <3.4 app root> <review id>
require $argv[1] . '/tools/bootstrap.php';

use APP\core\Application;
use PKP\db\DAORegistry;
use PKP\security\AccessKeyManager;

class MintAccessKey34 extends \PKP\cliTool\CommandLineTool
{
    public function execute()
    {
        $reviewId = (int) $this->argv[0];
        $reviewAssignmentDao = DAORegistry::getDAO('ReviewAssignmentDAO');
        $reviewAssignment = $reviewAssignmentDao->getById($reviewId);
        if (!$reviewAssignment) {
            fwrite(STDERR, "no review assignment {$reviewId}\n");
            exit(2);
        }
        $submission = \APP\facades\Repo::submission()->get($reviewAssignment->getSubmissionId());
        $contextDao = Application::getContextDAO();
        $context = $contextDao->getById($submission->getData('contextId'));

        $settingBefore = (bool) $context->getData('reviewerAccessKeysEnabled');
        $context->setData('reviewerAccessKeysEnabled', true);
        $contextDao->updateObject($context);

        $expiryDays = ($context->getData('numWeeksPerReview') + 4) * 7;
        $accessKeyManager = new AccessKeyManager();
        $key = $accessKeyManager->createKey($context->getId(), $reviewAssignment->getReviewerId(), $reviewAssignment->getId(), $expiryDays);
        $valid = $accessKeyManager->validateKey($context->getId(), $reviewAssignment->getReviewerId(), $accessKeyManager->generateKeyHash($key));

        echo json_encode([
            'version' => Application::get()->getCurrentVersion()->getVersionString(),
            'contextId' => $context->getId(),
            'contextPath' => $context->getPath(),
            'settingBefore' => $settingBefore,
            'reviewId' => $reviewAssignment->getId(),
            'submissionId' => $reviewAssignment->getSubmissionId(),
            'reviewerId' => $reviewAssignment->getReviewerId(),
            'expiryDays' => $expiryDays,
            'key' => $key,
            'validatedBy34' => $valid ? ['accessKeyId' => $valid->getId(), 'userId' => $valid->getUserId(), 'assocId' => $valid->getAssocId(), 'expiry' => $valid->getExpiryDate()] : null,
        ]) . "\n";
    }
}

(new MintAccessKey34(['mint-34.php', $argv[2]]))->execute();
