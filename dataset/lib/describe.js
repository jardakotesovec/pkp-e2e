/**
 * @file dataset/lib/describe.js
 *
 * The readable overview of an app's dataset, made from its script alone
 * (no install, no request): the setup stages, then one table row per
 * submission. Every stage carries a `story`, a plain-English description;
 * a stage that makes a submission also carries `submission: {author,
 * title, ends}` (the author's username, the title as submitted, the final
 * stage and status in the words of docs/process/dataset.md). A stage
 * without `submission` after the first one that has it continues the
 * submission before it (OJS's amwandenga-review…): its story joins that
 * row.
 *
 * The overview is committed as apps/<app>/README.md; build.js refuses to
 * build when that page differs from what this module makes now.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const LABEL = {ojs: 'OJS', omp: 'OMP', ops: 'OPS'};

/** "a", "a and b", "a, b and c". */
function and(items) {
    return items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

/** A username as the overview writes it. */
const user = (username) => `\`${username}\``;

/** The users of a setup list (each {username, role}) grouped by role, in their order: "`rvaca` (Journal manager); `dbuskins` and `sberardo` (Section editor)". */
function roster(users) {
    const roles = new Map();
    for (const u of users) roles.set(u.role, [...(roles.get(u.role) || []), user(u.username)]);
    return [...roles].map(([role, names]) => `${and(names)} (${role})`).join('; ');
}

/** A user's username by the full name the scripts pick them by. */
function usernameOf(users, fullName) {
    const u = users.find((x) => `${x.givenName.en} ${x.familyName.en}` === fullName);
    if (!u) throw new Error(`no user "${fullName}" in the setup's list`);
    return u.username;
}

/** Categories as the setup lists them ([title, path, parent title]): "Applied Science, Computer Science (under Applied Science), …". */
function categoryList(categories) {
    return and(categories.map(([title, , parent]) => (parent ? `${title} (under ${parent})` : title)));
}

const cell = (text) => String(text).replace(/\s+/g, ' ').replace(/\|/g, '\\|').trim();

/**
 * The setup stages and the submissions of a script, in build order. A
 * submission's ID is its place among the stages that make one: the app
 * numbers submissions as they are created, and the script creates them in
 * this order.
 */
function overview(script) {
    const setup = [];
    const submissions = [];
    for (const stage of script.stages) {
        if (!stage.story) throw new Error(`stage "${stage.name}" has no story`);
        if (stage.submission) {
            const {author, title, ends} = stage.submission;
            if (!author || !title || !ends) throw new Error(`stage "${stage.name}": its submission needs author, title and ends`);
            submissions.push({id: submissions.length + 1, author, title, ends, stories: [stage.story]});
        } else if (submissions.length) {
            submissions[submissions.length - 1].stories.push(stage.story);
        } else {
            setup.push(stage);
        }
    }
    return {setup, submissions};
}

/** The overview as Markdown (what `--describe` prints). */
function describe(app, script) {
    const {setup, submissions} = overview(script);
    const out = [];
    out.push(`# The ${LABEL[app]} dataset`);
    out.push('');
    out.push(
        `What \`node dataset/build.js ${app}\` builds on a fresh ${LABEL[app]} install, stage by stage: the setup, then ${submissions.length} ` +
            'submissions. A submission\'s ID is its place in the build order; "Ends in" is its stage and status at the end, ' +
            'as `docs/process/dataset.md` words them. Every password is the username twice (`admin`: `admin`). ' +
            '"Through the wizard" means the author went through the submission wizard\'s screens; ' +
            '"through the API path" means the submission was made in one go, the shortcut the Cypress data suite takes.',
    );
    out.push('');
    out.push('## Setup');
    out.push('');
    for (const stage of setup) out.push(`- **${stage.name}**: ${cell(stage.story)}`);
    out.push('');
    out.push('## Submissions');
    out.push('');
    out.push('| ID | Author | Title | Ends in | What it is |');
    out.push('|---|---|---|---|---|');
    for (const s of submissions) out.push(`| ${s.id} | ${user(s.author)} | ${cell(s.title)} | ${cell(s.ends)} | ${cell(s.stories.join(' '))} |`);
    return `${out.join('\n')}\n`;
}

/** The committed overview page: apps/<app>/README.md. */
function pagePath(app) {
    return path.join(__dirname, '..', 'apps', app, 'README.md');
}

/** The page as it should read: a one-line note, then the overview. */
function page(app, script) {
    return `_Generated from the scripts by \`node dataset/build.js ${app} --describe --write\`; do not edit._\n\n${describe(app, script)}`;
}

/** Whether the committed page reads as the scripts describe the dataset now. */
function pageIsCurrent(app, script) {
    const file = pagePath(app);
    return fs.existsSync(file) && fs.readFileSync(file, 'utf8') === page(app, script);
}

function writePage(app, script) {
    fs.writeFileSync(pagePath(app), page(app, script));
    return pagePath(app);
}

module.exports = {and, user, roster, usernameOf, categoryList, overview, describe, pagePath, page, pageIsCurrent, writePage};
