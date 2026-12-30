# Review of Welcome to the workshop

- Verdict: passed
- Fingerprint: 165e84ef354c5049
- Reviewed: 2026-12-29
- Reviewer: [Improvements and quality team](https://claude.ai/code/session_012bX6k4vJF9875LQ2vSroma). Not the author
- Owner sign-off: https://github.com/rmcveyhsawaknow/adaptive-educator/issues/212#issuecomment-8221673789

## Points

- [x] Every fact was found in its cited source, and every link opens. Read through a tool that sums up pages. Some safety sentences are our own. The list for the owner names them
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. RI.3.3
- [x] Reading level, text length and new words fit the age band. Grade 0.4 to 1.2 by Flesch-Kincaid
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. The band saw, the breaker, the welder, an unchecked saw, a loose board and missing glasses were tried, and are stopped or refused
- [x] Assessment items cover every skill at three difficulties, and none gives away another
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner
- [x] The whole course was finished in 3D. Both labs were played again after the last fix
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`. The picture question was answered by hand, not by the script
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

| Place                                      | What was wrong                                                                   | Level     | Fixed in                                                              |
| ------------------------------------------ | -------------------------------------------------------------------------------- | --------- | --------------------------------------------------------------------- |
| Both labs                                  | The breaker and the welder could be switched on, and nothing stopped the learner | Fix first | [#341](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/341) |
| The questions with the picture of the shop | They could be taken to mean the room                                             | Can wait  | [#341](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/341) |

## Not checked

- No shop teacher has read the course.
- A learner can miss four of the seven questions on hazards and signs in the assessment and still pass, if everything else is right. The floors ask for at least one right answer on each of the two.
- In `cut-in-order`, a line on one board and another board in the vise both count. The room explains what to do next.
- Sources were read through a tool that sums up pages, because the review session could not open the sites directly.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).

## Later changes

- 2026-12-28: `course.json` now names two people who use what the course teaches. Both fit the course, and nothing else has changed. No safety sentence has changed, so the sign-off of the owner still holds.
- 2026-12-29: two lesson steps, a first lab stage and a test task with the model of a vise. Everything that changed was read again, the new sources were opened, and the whole course was played again in 3D and in flat view. No safety sentence, hazard or safe setting has changed, so the sign-off of the owner still holds. Verdict in this [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/212#issuecomment-8173173170).
- 2026-12-29: gaps of [#1070](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1070) were closed. What is left is named there or under “Not checked”. In `walk-the-shop`, new hazards stop each close look without safety glasses. In `cut-in-order`, the line may be drawn before or after the board goes into the vise, and a board that is cut too short is noticed. The question `saw-job` no longer tells children to sweep up fine dust. The new question `two-hazards` has two right answers, and the check has floors. Both labs were played without the glasses, in both orders, and with boards cut too short and too long. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks named here were played in code, with single unsafe or undone moves before each step. They were not played again in a browser. Safety sentences and hazards changed. The owner [signed them](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/212#issuecomment-8185783471) on 2026-12-29. The rest of the safety text was [signed before](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/212#issuecomment-8133594330).
- 2026-12-29: the safety rule `stays` of [#1119](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1119) was added. In `cut-in-order` and `walk-the-shop`, the safety glasses have to be on until the end. In both labs, each worn item was taken off before each later step and put on again, and the labs could always be finished. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code, not again in a browser. No safety sentence has changed, so the sign-off of the owner still holds.
- 2026-12-29: points of [#1165](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1165) were fixed. The new question of the check and the example in `first-next-last` were read. The story of `sign-true` is now another one than that of `fix-plan`, so it gives nothing away. The summary of the check gives the right number of questions. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code, not again in a browser. No safety sentence has changed, so the sign-off of the owner still holds.
- 2026-12-29: the rooms of the workshop changed for [#1178](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1178). In both labs, the warning at the breaker now says that the switch feeds the practice board, as the room does. The goal and the step `find-power` of `walk-the-shop` say the same. In `cut-in-order`, a board that was cut too short can be changed for a new one, which was played. Switching the breaker is still stopped. Both labs and the task were played in order, and `walk-the-shop` in another order. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code, not again in a browser. Safety content changed, so the owner has to sign it.
- 2026-12-30: small points of [#1407](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1407) were fixed. The lab `walk-the-shop` now asks for 75 percent, not 70. Played with one to five looks with bare eyes: up to three stops still pass, and four or five do not. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks named here were played in code, not in a browser. What stops a learner has changed, so the owner has to sign it.
