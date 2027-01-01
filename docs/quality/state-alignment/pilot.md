# The pilot: grade 4 math in Delaware and Texas

The first try of [the way to close a gap](../closing-gaps.md), on 31 December 2026 (issue #1532). Delaware teaches the shared standards. Texas has its own. The writers' and the evaluators' own reports are on [#1636](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1636).

## Result

| Open lines | Standards | At the start | After round 1 | After round 2 | Covered in full now |
| ---------- | --------- | ------------ | ------------- | ------------- | ------------------- |
| Delaware   | 37        | 17           | 8             | 3             | 34 (92%)            |
| Texas      | 53        | 43           | 21            | 9             | 44 (83%)            |

Two rounds closed 48 of the 60 open lines, four in five. The goal was 100 percent, or a reason for every line that stays open. These stay open:

- **No lab can do it yet** (#1638): 4.G.A.1 (drawing a ray), 4.MD.C.6 and Texas 7.D (making an angle of a given size).
- **One question or one lab step is missing:** 4.NF.C.7 and Texas 2.F, and Texas 1.D, 2.B, 5.B, 6.C, 8.B, 9.A and 9.B. The [evaluation](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1636#issuecomment-8261915493) says which. The team for grades 3 to 5 takes them with #1537.

One line, Texas 1.G, counts through a task that a helper checks. All others are covered in the app alone. The changes help every state: 26,324 standards were covered in full before, and 27,364 are now.

## What it took

| Step              | Round 1: 11 courses                                | Round 2: 9 courses                                |
| ----------------- | -------------------------------------------------- | ------------------------------------------------- |
| Plan and write    | about 36 minutes: 10 lessons, 2 labs, 3 test tasks | about 30 minutes: 4 lessons, 4 labs, 6 test tasks |
| Review            | about 15 minutes, by another session               | about 25 minutes, by another session              |
| Evaluate          | about 10 minutes, 3.6 million tokens               | about 10 minutes, 2.6 million tokens              |
| For each course   | 328,000 tokens for the evaluation                  | 291,000 tokens for the evaluation                 |
| Checks and merges | 10 to 15 minutes for each pull request             | the same                                          |

The tokens of writing and reviewing were not measured. The writers closed all kinds of gaps in batches, so there is no time for each cause. Practice for everybody and questions about the reason were quick and needed almost no mending. Labs and tasks needed the most. Review and checks took longer than writing.

A shorter evaluation in round 2 (changed places, open lines and a sample) saved only a tenth, because the changes were spread over whole courses. Courses with a few changed sentences took 115,000 tokens.

## What went wrong

- **Half of the lines were called closed too early in round 1.** The learner chose a finished drawing and did not make one, practice stood only in `others`, or nobody asked for the reason.
- **New material brought new mistakes.** Two that would stop a release passed the review of round 1, and three small ones that of round 2: the goal allowed any order, but the steps stood in stages. The evaluation found them all, so neither step can be left out.
- **Older results were too kind** in four places, two of them judged full twice before. Counts will drop here and there when courses are evaluated again.
- Lessons and tests grew too long. Four tests now take 35 to 39 minutes.

The guide and the skill now warn of each of these.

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

**Part 1 can be estimated from the pilot.** One round for about ten courses takes one writing session, one review and one evaluation, a little over an hour of work with the checks. Two rounds for each of 178 courses are about 35 such rounds: about 40 hours of work for one team, or about 10 hours for four teams side by side when nothing waits. The evaluations need about 110 million tokens, and writing and review come on top. Two rounds left one line in five open, so 50% is what this part reaches when the last fifth is closed as well. Without it, the count ends near 44%.

English is less certain than math. Of its 403 standards in this part, 186 are about writing or about speaking and listening. Many of those need a [helper task](../state-alignment.md#standards-that-need-another-person) at the end of a lesson, which the app can show since [#1558](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1558). Until a course has one, they stay open.

**Parts 2 to 4 cannot be estimated from the pilot**, only sized. The numbers here are assumptions, not measurements. At 10 new standards a course, part 2 is about 45 courses and part 3 about 490. At 20 a supplement, part 4 is about 1,500 supplements, more than half of them for the history and government of one state. All courses of today are 305.

## What follows from it

1. Do part 1 first, in the order of [the widest work](gaps.md#the-widest-work). It is the cheapest part and more than doubles the count for every state.
2. Then part 2, which fills English above all.
3. Decide on parts 3 and 4 by subject. Math, English and science targets fit into courses that exist. State history is a program of its own.
4. Plan two evaluations for each course, and a third for some.
