---
name: close-standards-gap
description: Brings state standards from open to covered in full. Use it when asked to close gaps, reach 100 percent or raise coverage for a US state, subject and grade (such as "tx math 4") or for one shared standard (such as "4.NF.A.2"), and when working an issue of M19 or M20.
argument-hint: '<state> <subject> <grade> | <shared standard>'
model: claude-opus-5-6
---

# Close a standards gap

Asked for: $ARGUMENTS

You write content here. You do not review it and you do not evaluate it. Read first, in full: `docs/quality/closing-gaps.md`, "Coverage of a standard" in `docs/quality/state-alignment.md`, `docs/content/authoring.md` and `docs/content/schema.md`.

## 1. Get the list

- State, subject and grade: `npm run standards:gaps -- tx math 4 --missing`. Lines with `waiting` or `written` only need an evaluation. Do not write them again.
- One shared standard: find it in `docs/quality/state-alignment/gaps/work.json`. Then read `missing` in the evaluations of the courses that name it (`docs/quality/state-alignment/courses/<course>.json`).

Claim the issue with a comment before you change anything. When another session has claimed a course on your list, leave that course to it.

## 2. Plan before you write

Make a table with one row for each open line: status, what is missing, course, place, kind of change (item, test item, step, lesson, course). Use "The smallest change" of the guide. Then join rows: one new test item often closes three lines. Add up the new minutes of each lesson, and plan a split where a lesson gets too long.

Set these aside, each with its reason:

- it needs a supplement for one state (#1560)
- it touches a safety text, a hazard or a safe setting
- it needs equipment that no lab has (file an issue for Environments)
- the course would grow past its time (then plan a new course, and file its issue by the course template)

Post the table on the issue. Then go on without waiting.

## 3. Write

For each line, check that every thing the standard asks for is there for **every** learner:

- [ ] taught in a lesson before it is asked
- [ ] practiced with feedback in an item that everybody gets. `others` do not count, though one check in each lesson still needs them
- [ ] tested, at the full range the standard names
- [ ] the reason is asked where the standard says explain, justify or understand
- [ ] the item cannot be answered by guessing from the longest option, and wrong answers get feedback that is true for them

**When a person has to judge it** (a talk, a discussion, reading aloud, a longer text of the learner's own, working together): only the kinds in "Standards that need another person" of `docs/quality/state-alignment.md` may use a helper task.

- [ ] everything that the app can test is tested by the app, and the helper task holds only the rest
- [ ] it is a `helper` step at the end of a lesson of its own, written by "A task for a helper" in `docs/content/authoring.md`. See `content/courses/sample-fractions/lessons/tell-a-helper.json`
- [ ] the three to six points together hold everything that the standard asks for and the app has not tested
- [ ] what the standard names is marked `must`, so that a learner cannot finish without it

Such a line ends as `full-helper`, which counts and is shown in its own column. Join the lines of one course in one helper lesson where one talk or text fits them all, so that a family is not asked for ten tasks.

Read the course as a whole before you add to it. Keep its story, its names and its level. When you add test items, look at the pass rule again: the course must not become easier to pass.

Name a standard, target or state code in `course.json` only when all boxes are ticked.

Then run these, side by side where you can:

```sh
npm run content:check
npm run content:lint
npm run check
npx vitest run tests/content
```

Go through "Before the review" in `docs/quality/closing-gaps.md`: minutes, number of questions, repeated questions, pictures, placement bank.

Play each changed lesson, lab and test once in the browser, also with the keyboard only.

## 4. Hand over

- Pull request into `develop` with all courses of the list, `Refs #<issue>`. Say what changed in each course and which line it is meant to close.
- Add `review:needed` to the issue of each changed course. A session that did not write it reviews the change and updates the fingerprint.
- After the review, ask for the evaluation of the whole group at once (`docs/quality/state-alignment.md`, "After a correction"). Four roles do it that neither wrote nor reviewed.

## 5. Count

The session that evaluated runs:

```sh
node scripts/build-coverage.ts
node scripts/build-state-report.ts
npm run standards:gaps -- tx math 4 --missing
```

A line that is still open goes back to step 2 with what the evaluator wrote. After two rounds, stop and write down why it does not close.

End with a comment on the issue: the list before and after, a reason for each open line, how many sessions and minutes each step took, the number of new lessons, labs and items, and what went wrong.
