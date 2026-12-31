# Closing a standards gap

How one line of [the ledger](state-alignment.md#the-ledger) becomes a standard that is covered in full. Every team that works on [M19 or M20](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1516) does it this way. The skill `close-standards-gap` walks an agent through the same steps.

## The loop

| Step        | Who                                           | What                                                                                                     | Done when                                                         |
| ----------- | --------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| 1. List     | Content                                       | `npm run standards:gaps -- tx math 4 --missing`                                                          | You have every open line and what each course lacks               |
| 2. Choose   | Content                                       | The smallest change that closes the most lines ([below](#the-smallest-change))                           | Each line has a course and a place, or a reason why not           |
| 3. Write    | Content                                       | Teach, practice and test what is missing                                                                 | `npm run content:check`, `content:lint` and the course tests pass |
| 4. Review   | A session that did not write it               | [Content review](content-review.md#after-a-change) of what changed                                       | The fingerprint in the review is the new one                      |
| 5. Evaluate | Four roles that neither wrote nor reviewed it | [The evaluation](state-alignment.md#after-a-correction) of the changed courses, once for the whole group | The result in `courses/` fits the course as it is now             |
| 6. Count    | The session that evaluated                    | `node scripts/build-coverage.ts`, then `node scripts/build-state-report.ts`                              | The line is `full`, and `npm test` passes                         |

Between steps 3 and 5 the standards of a changed course are `waiting` or `written`, and the counts are lower. So change all courses of one list together, and evaluate them together.

## Several teams at once

- **One lane for each grade band**, by the `gradeBand` of the course. A team changes only courses of its band, so no course has two teams. Where a course of another band is the best place for a line, write that on the issue of that band.
- **Small groups.** Write about ten courses, have them reviewed and evaluated, and read what stayed open before you start the next ten.
- **Only the session that evaluated builds the counts.** A pull request with courses leaves `content/standards/coverage/` and `docs/quality/state-alignment/` alone. Otherwise every two pull requests conflict.
- **Claim each course** with a comment on the issue of its subject and band.

## The smallest change

Look at the status of the line, then take the first row that fits.

| Status       | First look                                        | Then                                                                                                                                              |
| ------------ | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `waiting`    | Is an evaluation already planned?                 | Ask for one. Write nothing                                                                                                                        |
| `written`    | Is an evaluation already planned?                 | The same. Another team has just written it                                                                                                        |
| `deepen`     | Which course lacks the least? `--missing` says it | Add exactly that to this one course. Nearly always it is a practice item or a test item, and seldom a new lesson                                  |
| `no-course`  | Does a course teach the standards next to it?     | A new lesson there. A new course only when several such lines belong together                                                                     |
| `state-adds` | Is it a general skill, or about the state?        | A general skill goes into the course that covers the shared standard. What is about the state goes into a [supplement](#what-only-one-state-asks) |
| `both`       | The same as `deepen` and `state-adds`             | Do both in one change                                                                                                                             |
| `state-only` | The same question                                 | The same answer                                                                                                                                   |
| `unlinked`   | Can the document of the state be read?            | Two readers, by [the guide](state-alignment.md#reading-for-the-ledger)                                                                            |

One course has to cover all of a standard. Two halves in two courses stay `part`.

Take lines from the top of `gaps/work.json` first when the goal is all states. Take the list of the state when the goal is one state.

## What "covered in full" takes

An evaluator splits the standard into the things it asks for. For **each** of them, for **every** learner:

1. **Taught** in a lesson, before it is asked. An explanation after an answer does not count.
2. **Practiced** with feedback, in a lesson or a lab. An item in `others`, which only some learners get, does not count. One check in each lesson still needs an easier and a harder item in `others`, because the course tests ask for them. So the item that everybody gets carries the standard, and `others` only fit it to the learner.
3. **Tested** in the assessment, in the learner's own answer. Where the standard says explain or justify, the learner has to find the reason.

The gaps found in December 2026 were nearly all of these kinds:

| What was missing                                                 | What closes it                                                                                     |
| ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Practice only in `others`, the items that only some learners get | Make the item one that everybody gets, or add one                                                  |
| The test asks the result, never the reason                       | An item in which the learner chooses the reason, the picture or the equation that shows why        |
| The test stays in the easy range, such as multiples of 10        | One practice item and one test item at the full range of the standard                              |
| One of several named things left out, such as pounds and ounces  | Teach it in one step, practice it, test it                                                         |
| Drawing or making something is only described                    | A `set`, `place` or `mark` step in the lab where the learner does it and the app checks the result |
| Only the harder direction, or only the easier one                | The other direction, in practice and in the test                                                   |

## Before the review

[The pilot](state-alignment/pilot.md) lost time on these. No test sees the ones marked with a star.

- **Would an evaluator call it full?** In the first round half of the lines stayed open, for three reasons: the learner chose a finished drawing and never made one, practice stood only in `others`, or nobody asked for the reason. Check each line for all three.
- **Minutes.** Small additions pile up in one lesson. Add up the minutes of each lesson in the plan, and split a lesson that grows past the length in [the authoring guide](../content/authoring.md).
- **Minutes of a test.** Every line adds a question, and four tests of the pilot grew to 35 to 39 minutes. Half of our tests for K-2 take at most 11 minutes, for grades 3 to 5 at most 23, for grades 6 to 8 at most 30 and for grades 9 to 12 at most 40. Where a test would grow far past that, let one question do the work of two, or make two tests with the lessons before each. One question can ask for a result and another line's reason at the same time.
- **New labs and tasks.** They needed the most mending in the pilot. Play each one three ways: right, with a wrong result, and with everything in one place. The wrong ways must not pass. When the goal allows any order, put the steps in one stage, or name the order in the goal.
- **Number of questions.** The summary of a test names it. Change it with the test.
- **The same question twice.** \* A test item must not repeat a lesson item with the same answer.
- **Pictures.** \* Look at each changed picture at phone size: text that runs out of it, labels that do not fit the shape.
- **Picture of a lab.** After a change of a lab, run `npm run labs:pictures -- <course>.<lab>`.
- **A new skill** needs questions in the placement bank of its subject and grade band (`content/banks/`), and lists only shared standards. Targets and state codes stand in `course.json` alone.

## Naming standards

- Name a standard in `course.json` only when the course teaches **and** tests all of it. Otherwise leave it off, and the evaluator records it under `alsoTeaches`.
- What several states ask and no shared set has is a [target](state-alignment.md#our-own-targets): `{ "framework": "target", "code": "math/order-decimals" }`. What one state alone asks has the state's code: `{ "framework": "state.tx.math", "code": "111.6.b.10.B" }`.
- Read the standard at its source, not only our note in the ledger. The note is a few words long. Never copy the text into the repository.

## What only one state asks

- **A general skill** that happens to be in one state's list, such as profit in Texas, is good for every learner. It goes into a normal course, which names the state's code.
- **About the state itself**, such as its history, constitution or rivers, goes into a supplement that only learners of that state see. Supplements are not built yet ([#1560](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1560)). Until then, leave these lines open and say so.

## Rules that always hold

- Nobody reviews or evaluates what they wrote, and nobody reviews and evaluates the same change.
- A change never makes a course easier to pass. Added test items are counted in the pass rule.
- Sources, reuse and reading level follow [the authoring guide](../content/authoring.md). OpenStax and other pages that bar AI use are never opened.
- Any change to a safety text, a hazard or a safe setting of a trades course needs the owner's sign-off again. Leave such a line open and list it, rather than wait with the others.
- What needs another person to judge is a [helper task](state-alignment.md#standards-that-need-another-person). [Authoring](../content/authoring.md#a-task-for-a-helper) says how to write one.
- What needs equipment that no lab has is an issue for Environments. Go on with the other lines.
- A line that cannot be closed gets a reason on the issue. No line disappears.

## What goes on the issue at the end

The list before and after, by status. For each line that is still open, the reason. How many agent sessions and minutes each step took, the number of new lessons, labs, practice items and test items, and what went wrong, so that the next team does not repeat it.
