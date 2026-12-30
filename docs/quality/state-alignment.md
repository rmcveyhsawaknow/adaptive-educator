# Evaluating courses against state standards

How a course is evaluated for the state alignment report (#344). This comes after the [content review](content-review.md). The content review decides whether a course may be published. The evaluation says how well it teaches, and what it covers of the standards and tests of each state.

## Who evaluates

Four roles, each in its own agent session. None of them wrote, edited or reviewed the course.

**These are AI reviewers working in a role. They are not licensed teachers, professors or state officials.** Every result and every page built from it says so. A check by real teachers and academics comes on top (#360), and is recorded separately.

| Role                                 | Id          | Asks                                                 |
| ------------------------------------ | ----------- | ---------------------------------------------------- |
| Subject expert                       | `subject`   | Is it correct and deep enough?                       |
| Classroom teacher for the age band   | `teacher`   | Would it work with real learners?                    |
| Reviewer of curriculum and standards | `standards` | Is each named standard taught, practiced and tested? |
| Test specialist                      | `tests`     | Does it prepare for what state tests ask?            |

A reviewer gets the course folder, this page and, for the last two roles, the state files. They do not get the author's notes, the content review, the issues or the ratings of the other roles. Each role writes to its own folder.

Everyone may read the docs and code that decide what a lab does, such as `docs/environments/labs.md`, and may run a lab. The course folder alone does not show when a lab refuses a right move.

## Questions

| Id   | Role      | Question                                                                                                                                                                     |
| ---- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `S1` | subject   | Are the statements, answers, pictures and examples correct?                                                                                                                  |
| `S2` | subject   | Does it explain why something works, and not only how to do it?                                                                                                              |
| `S3` | subject   | Is it deep enough for the grade, with nothing important left out? Its skills and standards say what it promises. For a trade, compare with a public trade source and name it |
| `S4` | subject   | Do its words and methods hold up in later grades, or in the trade?                                                                                                           |
| `T1` | teacher   | Can a learner of this age follow it, given the listed prerequisites?                                                                                                         |
| `T2` | teacher   | Are the steps small enough, with practice before the assessment?                                                                                                             |
| `T3` | teacher   | Does feedback deal with the mistakes learners really make?                                                                                                                   |
| `T4` | teacher   | Do the labs teach something that only doing can teach? With several labs, the weakest decides                                                                                |
| `T5` | teacher   | Does the time fit? Work through each activity and compare with its `minutes`                                                                                                 |
| `C1` | standards | Is each named standard taught, practiced and tested? The rating follows from [the coverage](#coverage-of-a-standard)                                                         |
| `C2` | standards | Do the grade and the order fit where the standard sits? Using a standard from an earlier grade in a trade is fine when the course treats it as known                         |
| `C3` | standards | Is a standard taught that the course does not name? Look at the same framework, up to two grades below and one above. No rating, only a list                                 |
| `X1` | tests     | Do the tasks ask for the same thinking as the public blueprint or sample questions of the tests?                                                                             |
| `X2` | tests     | Do the kinds of answers prepare for the test, such as typed answers, several right answers or explaining?                                                                    |
| `X3` | tests     | Does the course's own assessment show who has learned each skill? Work out whether someone can pass while missing every question on one skill                                |

## The scale

One scale for all rated questions. The examples are for `T3`, feedback, and `S3`, depth.

| Rating   | Meaning                                                   | Example `T3`                                                                       | Example `S3`                                                  |
| -------- | --------------------------------------------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| 3 Strong | Does it well. Only small ideas for improvement            | Each common mistake has its own answer, which says what went wrong and what to try | Everything the skills name is there, with a hard case of each |
| 2 Sound  | Does it, with a gap that a teacher could fill             | Most common mistakes are named, some only get "not quite"                          | One case is missing, such as mixed numbers                    |
| 1 Weak   | Does it in part. A learner would miss something important | The first miss never says what went wrong                                          | A named skill is only shown, never worked through             |
| 0 Fails  | Does not do it, or mostly teaches something wrong         | Feedback is missing or teaches a mistake                                           | A named skill is absent                                       |
| `null`   | Cannot be judged, with the reason                         | There are no answers to give feedback on                                           |                                                               |

Rules for ratings:

- **Evidence for every rating.** Name the place in the course, such as `lessons/same-amount`, step `why-it-works`, and say what is there. For a gap, say where you looked.
- Start at 2. Go up or down only for a reason that the evidence shows.
- One wrong statement or answer key makes `S1` at most 1. A lab that refuses a right move or accepts a wrong one does the same for `S1` and `T4`. Say in the evidence whether the text or the lab is wrong. An unclear or misleading sentence that is not wrong makes `S1` 2.
- Every learner has to meet it. Steps that only some learners see, such as the `others` of a practice step, count as a bonus and never as the only teaching or practice.
- When only a part of a course has a state test, rate `X1` and `X2` for that part and name it. Use `null` when no part has one.
- `X1` and `X2` rest on the tests listed in the result. Compare at least three states that do not share a test. For `X2`, look at typed answers, several right answers and written reasons. One missing kind is a 2, two are a 1.
- Never rate from the title, the summary or the list of skills.
- Ratings of different questions are never added up or averaged into a score for a course.

## Coverage of a standard

The reviewer of curriculum reads each named standard at its source, splits it into the things it asks for, and answers three questions for each code: is it taught, practiced and tested?

- **Taught**: a lesson explains or shows it. An explanation that appears only after an answer does not count.
- **Practiced**: the learner does it and gets feedback, in a lesson or a lab. An open question without feedback does not count.
- **Tested**: an assessment item asks for it. Where a standard says "explain" or "justify", an item counts when the learner has to choose or find the reason, not only the result.
- Parts of a standard with their own code, such as 4.NF.B.3.a to d, get their own line. Examples in a standard ("e.g.") are not required.

| Coverage | Rule                                                                                                |
| -------- | --------------------------------------------------------------------------------------------------- |
| `full`   | Everything the standard asks for is taught, practiced and tested                                    |
| `part`   | At least one thing it asks for is taught, practiced or tested. Say in our own words what is missing |
| `none`   | It is only mentioned, or the course is only near the topic. The code should come off the course     |

`C1` is 3 when every named standard is `full`, 2 when each one is `full` or lacks a detail, 1 when a coded part or a main idea of a standard is absent, and 0 when a named standard has `none`.

A standard is judged for this course alone. Several courses can cover it together, and the report adds that up.

Do not copy the text of a standard into a result. [The standards map](../content/standards.md) says what may be quoted.

## From a course to a state

Ratings are not repeated for 51 places. A script joins the coverage of each code with the link between that code and the state's own standard (#350):

| Coverage in the course | Link to the state's standard | Result for the state |
| ---------------------- | ---------------------------- | -------------------- |
| `full`                 | Same                         | Covered              |
| `full`                 | Partly the same              | Partly covered       |
| `part`                 | Same or partly the same      | Partly covered       |
| `none`                 | Any                          | Not covered          |
| Any                    | No match                     | Not covered          |
| Any                    | Not checked                  | Not checked          |

"Not checked" is never counted as covered or as missing. A link by topic between two courses of study does not show that a learner will pass a test, and the report does not say that it does.

A practical course often names few coded standards. Compare it with the state's career and technical education standards where they exist. A state without a matching standard is a fact about the state, and no fault of the course.

### Where the links come from

`docs/quality/state-alignment/crosswalk/<state>.json` holds the links for math, English, science and social studies. `scripts/build-crosswalk.ts` builds all 51 files from the open knowledge graph of [Learning Commons](https://docs.learningcommons.org/knowledge-graph/datasets/standards-crosswalks.md) (version 1.18.0, December 2026, CC BY 4.0). It compares the texts of the standards and stores only their codes.

| Level       | Rule                                                                                                                                                                                               |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Same        | The grades overlap, and either nine tenths of the wording agree with nothing added, or Learning Commons lists the same small skills for both. When a standard has coded parts, they must agree too |
| Partly      | The grades are at most one apart, and six tenths of the wording or a fifth of the skills agree                                                                                                     |
| Not checked | Everything else. The script never says "no match", because two texts can ask for the same in other words. Only a reader can say that                                                               |

- Every link rests on the document named under `documents` and on that rule. Learning Commons lists skills for math in 48 places and for English in kindergarten to grade 2 in 12 places. All other links rest on the wording alone.
- Many English, science and social studies standards of states with their own wording are still "not checked". The reviewer of curriculum reads those that a course names, together with the course.
- Computer science, arts and practical skills have no open data, so they are "not checked" everywhere until a reviewer reads them.
- `standards` counts what the state asks for in each grade. `total` is higher than the number of codes where a state uses one code for several standards, as Maine does in social studies. `repeated` lists those codes.
- Two reviewers who did not write the script judged 566 links from all 51 places in December 2026. 12 claimed too much and 158 claimed too little. The script was corrected for the patterns they found, and links after the correction have not been judged again. Five of the 12 are still there: three "same" that should be "partly", because Learning Commons lists the same skills for both (Arkansas HSN.CN.A.1, Oklahoma HSN.CN.A.2, West Virginia 7.SP.C.8.c), and two "partly" that name a standard with little in common (Mississippi WHST.11-12.1.a, Wyoming 4.NF.C.7).
- They found 84 of 88 standards in the official documents of 40 places. Arizona, Kentucky, Maine, Michigan, New York, Virginia and Nevada could not be compared, because their sites could not be read.

For some subjects the linked document is not the newest one in our [state facts](../content/states.md), because a new one has been adopted since or takes effect later: Idaho and Indiana social studies, Indiana, Louisiana, North Carolina, South Dakota and Utah math, Louisiana, Montana, North Carolina, Ohio, Oregon and Tennessee English, Oklahoma, Ohio and Tennessee social studies, and Florida, Virginia and Washington science. Washington math and English still link to the Common Core. In the other direction, Maryland and Minnesota math, Kentucky English and Oklahoma science already link to the new document. Say in the report which document was used.

### What a reviewer reads

For the standards that a group of courses names, a reviewer reads the links the script left open. The results are in `docs/quality/state-alignment/read/<group>.json`: for each state, set and code a level and the state's codes. Here `none` is allowed, because somebody read the state's list and found nothing that fits. A pair that is in neither place is "not checked", for example where the open data has only headings (Kansas and Maine social studies, Wisconsin science). For math and English the reader got the likeliest standards and not the whole list, so a `none` there is weaker. The script wins where both have a link.

### The numbers for each state

`node scripts/build-coverage.ts` joins the evaluations with the links and writes `content/standards/coverage/<state>.json` for the page about the states ([fields](../content/states.md)). Run it after an evaluation is added and after a course is published. It uses only published courses whose evaluation fits the course as it is now, and no results of the trial. A code that a state uses for several standards counts as partly covered at most.

To add a new version, download `nodes.jsonl` and `relationships.jsonl` from Learning Commons and run `node scripts/build-crosswalk.ts <folder>`.

## When roles disagree

1. Every role finishes its ratings before anyone compares them.
2. A lead who did not write the course compares them. It is a disagreement when one role calls something correct, taught or tested and another says it is not, or when two ratings that rest on the same place are two or more steps apart.
3. Each of the two roles reads the other's evidence and the place in the course again, and keeps or changes its rating with a reason.
4. If they still disagree, both views go in the result and the lower rating stands. The lead does not average or pick a winner by taste.
5. A question of fact is settled by a source. If no source settles it, it becomes an issue.

## Mistakes

Use the levels of the [content review](content-review.md#how-serious): "stops release", "fix first" and "can wait". When two roles give the same mistake different levels, the more serious one stands. Mistakes and gaps become issues for the team that owns the place, usually Content, and Environments when the lab equipment is at fault. The reviewers do not edit the course.

Check a serious mistake a second time, in the code or by playing the lab, before filing it.

## After a correction

A result is out of date as soon as its course changes. When the corrections have passed the content review, each role judges the course again. The reviewer gets the first result of their own role and the full list of changes, reads in full every file that changed, and looks for new mistakes that came with the corrections. A rating goes up only for a reason in the course as it is now. Do this once, after all planned corrections of a group, and then run `node scripts/build-coverage.ts` again.

## Sources

- Subject experts open the sources of facts that carry safety or that they doubt. The content review has opened all of them.
- A page read through a tool that sums it up may be old or shortened. Check exact numbers twice, and say when a page could not be opened. Name it under `notCompared`, and never fill the gap from memory.
- Use the test for the current school year and standards. An older sample may be used when it says which standards it follows and these are still in force.

## The result

One file for each course in `docs/quality/state-alignment/courses/<course-id>.json`. `npm test` checks its form, that every question has an answer and evidence, that each place named exists, and that every standard of the course has a coverage.

A place is written `<folder>/<file>#<id>`, such as `lessons/same-amount#two-strips`. Leave out `#<id>` for a whole file, and write `course` for `course.json`. A picture is `media/<file name>`, and an interactive example `examples/<file name>`.

| Field                   | Meaning                                                                                                                                           |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `course`, `fingerprint` | From `npm run check:reviews`. When the course changes later, its result is out of date. The report says so, and the course needs a new evaluation |
| `guide`                 | The date of this page. `trial` stood for the two results made with its first draft                                                                |
| `reviewers`             | For each role, `ai` or `person`, and the date                                                                                                     |
| `ratings`               | Question, rating, evidence with places, and what to improve                                                                                       |
| `coverage`              | Code, `full`, `part` or `none`, where it is taught, practiced and tested, and what is missing                                                     |
| `alsoTeaches`           | The answer to `C3`                                                                                                                                |
| `tests`, `notCompared`  | The state tests that were compared, and those that could not be, each with an official link                                                       |
| `mistakes`              | Place, what is wrong, how it shows, and the level                                                                                                 |
| `disagreements`         | Both views, and how it ended                                                                                                                      |
| `issues`                | Links to the issues that were filed                                                                                                               |

## The report

[How our courses fit the standards of each state](state-alignment/report.md) sums up all results and has a page for each state. A script writes it. Run it again after an evaluation, after courses were published, and after a change to the state facts:

```sh
node scripts/build-coverage.ts
node scripts/build-state-report.ts
```

`npm test` fails when the pages do not say what the data says.

## The yearly check

States change standards, tests and rules for graduation every year, most of them before the school year starts. Do this every December, or when somebody reports a change.

1. Run `npm run content:old -- --links`. It lists the facts that are older than a year or will be in two months, and opens every link once. That takes a few minutes. Without `-- --links` it only looks at the dates.
2. Links it calls **gone** need a new address. Links it **could not check** answered with an error or refused a script. Open them by hand.
3. Read the official page of each old fact again, by the rules in [Facts about each state](../content/states.md). Correct what changed, and set `checked` to the day you read it, also when nothing changed. Never change a date without reading the page.
4. When a state has new standards, list both versions, with `until` on the old one. The courses are still compared with the old one until step 5 is done. Add the state and subject to `OLDER` in `scripts/build-coverage.ts`, so that the page says so, and take them out after step 5.
5. For new standards of a state, get the new version of the open data and run `node scripts/build-crosswalk.ts <folder>` ([where the links come from](#where-the-links-come-from)).
6. Run `node scripts/build-coverage.ts` and `node scripts/build-state-report.ts`, also when only dates changed. Then run `npm run content:check` and `npm test`, and open State standards for one state that changed.

State standards shows a notice for each state with facts older than a year. It goes away when they have been read again.

## Results by group

| Group                   | Results                                     | Courses           |
| ----------------------- | ------------------------------------------- | ----------------- |
| Kindergarten to grade 2 | [What was found](state-alignment/k-2.md)    | 26, December 2026 |
| Grades 3 to 5           | [What was found](state-alignment/3-5.md)    | 44, December 2026 |
| Grades 6 to 8           | [What was found](state-alignment/6-8.md)    | 52, December 2026 |
| Grades 9 to 12          | [What was found](state-alignment/9-12.md)   | 50, December 2026 |
| Trades                  | [What was found](state-alignment/trades.md) | 31, December 2026 |

## What the trial changed

On 2026-12-27 four agent sessions tried a first draft on [Fractions](state-alignment/courses/fractions.json) and [Measurement and hand tools](state-alignment/courses/measure-and-build.json). Both courses had passed their content review. The panel still found a lab that refuses a correct mark, and assessments that can be passed without one of the skills (#362, #363).

The draft did not say what counts as practiced or tested, how a wrong lab check is rated, or how `C1` follows from the coverage. `T4` asked two questions at once. These rules came out of that. Both courses were evaluated again with their wave by the rules of this page.
