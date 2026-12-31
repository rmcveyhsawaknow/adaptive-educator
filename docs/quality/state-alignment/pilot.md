# The pilot: grade 4 math in Delaware and Texas

The first try of [the way to close a gap](../closing-gaps.md), on 31 December 2026 (issue #1532). Delaware teaches the shared standards. Texas has its own. The writers' and the evaluators' own reports are on [#1636](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1636).

## Result of the first round

|          | Standards | Open before | Open after | Covered in full |
| -------- | --------- | ----------- | ---------- | --------------- |
| Delaware | 37        | 17          | 8          | 29 (78%)        |
| Texas    | 53        | 43          | 21         | 32 (60%)        |

The goal was no open line without a reason. Every open line has its reason, but only two of them (Texas 1.D and 1.G) cannot be closed by a course. So a second round follows.

- The two lists came down to 35 shared standards and targets of our own, and to 12 lines in which Texas asks for something besides. The first round closed 18 of the 35.
- Two standards that counted before do not count any more, because the evaluators found the old results too kind. Expect more of these.
- The changes helped every state: 26,324 standards were covered in full before, 26,989 after.

## What it took

| Step              | Who                          | Time             | Tokens                             |
| ----------------- | ---------------------------- | ---------------- | ---------------------------------- |
| Plan and write    | 1 session, 11 courses        | about 36 minutes | not measured                       |
| Review            | 1 other session, 2 rounds    | about 15 minutes | not measured                       |
| Evaluate          | 16 reviewers in 4 roles      | about 10 minutes | 3.6 million, or 328,000 per course |
| Checks and merges | each pull request, by itself | 10 to 15 minutes | none                               |

The writers closed all kinds of gaps together, so there is no time for each cause. From most work to least: lines that no course taught (10 new lessons), things to make or draw (2 labs, 3 test tasks), questions about the reason, practice for everybody.

## What went wrong

- **Half of the open lines were judged closed too early.** The three common reasons: the learner chooses a finished drawing and does not make one, practice stands only in `others`, and nobody asks for the reason. The guide now names all three before the review.
- **Two mistakes that stop a release** came in with the new material and passed the review. Both were found in the evaluation. More material means more mistakes, so neither step can be left out.
- Lessons grew too long, tests named the old number of questions, and labels did not fit their pictures.

## The estimate for all states

What is left falls into four parts of very different size. The share is what all states together would reach after each part, counted from the ledger.

| Part                                                                   | What it is                            | Covered in full afterwards |
| ---------------------------------------------------------------------- | ------------------------------------- | -------------------------- |
| Today                                                                  |                                       | 21%                        |
| 1. Deepen courses for shared standards that are covered in part        | 887 standards in up to 178 courses    | 50%                        |
| 2. New lessons and courses for shared standards that no course teaches | 434 standards, most of them English   | 62%                        |
| 3. Targets that several states ask for and no shared set has           | 4,881 targets, half of them history   | 77%                        |
| 4. What one state alone asks for                                       | 29,766 standards, 59% of them history | 100%                       |

By subject, parts 1 and 2 bring math to 78%, English to 80%, science to 59% and social studies to 13%.

**Part 1 can be estimated from the pilot.** One round for 11 courses took one writing session, one review and one evaluation, a little over an hour of work with the checks. With two rounds for each course, 178 courses are 32 or 33 such rounds: about 40 hours of work for one team, or about 10 hours for four teams side by side when nothing waits. The evaluations alone need about 117 million tokens. The pilot closed half of its lines in the first round. If the second does the same, a quarter stays open and needs a third.

English is less certain than math. Of its 403 standards in this part, 186 are about writing or about speaking and listening. Many of those need a [helper task](../state-alignment.md#standards-that-need-another-person) at the end of a lesson, which the app can show since [#1558](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1558). Until a course has one, they stay open.

**Parts 2 to 4 cannot be estimated from the pilot**, only sized. The numbers here are assumptions, not measurements. At 10 new standards a course, part 2 is about 45 courses and part 3 about 490. At 20 a supplement, part 4 is about 1,500 supplements, more than half of them for the history and government of one state. All courses of today are 305.

## What follows from it

1. Do part 1 first, in the order of [the widest work](gaps.md#the-widest-work). It is the cheapest part and more than doubles the count for every state.
2. Then part 2, which fills English above all.
3. Decide on parts 3 and 4 by subject. Math, English and science targets fit into courses that exist. State history is a program of its own.
4. Plan two evaluations for each course, and a third for some.
