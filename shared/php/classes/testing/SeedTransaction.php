<?php

/**
 * @file classes/testing/SeedTransaction.php
 *
 * Copyright (c) 2026 Simon Fraser University
 * Copyright (c) 2026 John Willinsky
 * Distributed under the GNU GPL v3. For full terms see the file docs/COPYING.
 *
 * @class SeedTransaction
 *
 * @brief Opens the transaction a scenario build runs in.
 *
 * On MySQL and MariaDB the build's transaction reads committed rows, as
 * PostgreSQL's does by default. Under their own default (repeatable read) a
 * DELETE that matches no row locks the gap at the end of the index until the
 * commit, and the app deletes before it inserts (an author's roles, a
 * context's settings): two workers seeding at once each hold that gap and
 * each wait on the other's insert, a deadlock on every busy run (the first
 * MySQL and MariaDB runs, 2026-11-12: sixteen first attempts and U65 S5/S6).
 * The app itself commits each statement on its own, so it never holds the
 * gap; only the build's long transaction does. The level is set for this one
 * transaction: the connection is persistent, and the requests under test
 * keep the database's default.
 */

namespace PKP\testing;

use Illuminate\Support\Facades\DB;

class SeedTransaction
{
    public static function begin(): void
    {
        if (in_array(DB::connection()->getDriverName(), ['mysql', 'mariadb'], true)) {
            DB::statement('SET TRANSACTION ISOLATION LEVEL READ COMMITTED');
        }
        DB::beginTransaction();
    }

    /**
     * Runs one step of a build outside its transaction, each statement
     * committing on its own as a request under test does, and resumes the
     * transaction after it. For a step whose app code runs a statement that
     * scans a whole table: on MySQL and MariaDB a request under test runs
     * that statement at the database's default (repeatable read), which
     * X-locks every row it passes, so a scan in a request waits on the rows
     * this build inserted and not yet committed, and the same scan in the
     * build then waits on the rows the request holds: a deadlock, and the
     * request, the lighter side, is rolled back (an OMP chapter save's
     * `update-chapter` answered 500 beside a build with files[] and
     * chapters[]: ci-triage "Flake watch", the U72 chapter-save deadlock). What the
     * build wrote before the step is committed by it, so a step that fails
     * leaves that part of the build behind (its tag keeps it apart).
     *
     * @template T
     *
     * @param callable(): T $step
     *
     * @return T
     */
    public static function outside(callable $step): mixed
    {
        $levels = DB::transactionLevel();
        while (DB::transactionLevel() > 0) {
            DB::commit();
        }
        try {
            return $step();
        } finally {
            for ($i = 0; $i < $levels; $i++) {
                $i === 0 ? self::begin() : DB::beginTransaction();
            }
        }
    }
}
