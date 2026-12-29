# Review of Heat and cool a room

- Verdict: passed
- Fingerprint: fb7f7a5812f74ed1
- Reviewed: 2026-12-29
- Reviewer: [Improvements and quality team](https://claude.ai/code/session_012bX6k4vJF9875LQ2vSroma). Not the author
- Owner sign-off: https://github.com/rmcveyhsawaknow/adaptive-educator/issues/322#issuecomment-8193458442

## Points

- [x] Every fact was found in its cited source, and every link opens. Read through a tool that sums up pages. A few right facts go beyond their source. They are named in the [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/322#issuecomment-8170080289)
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. MS-PS1-4
- [x] Reading level, text length and new words fit the age band. Grade 1.7 to 2.1 by Flesch-Kincaid
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. Brushing the fins with the power on, and before looking if the unit stands still, were tried and are stopped
- [x] Assessment items cover every skill at three difficulties, and none gives away another. Questions for each skill, with two tasks
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner
- [x] The whole course was finished in 3D
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

| Place                           | What was wrong                                                | Level     | Fixed in                                                              |
| ------------------------------- | ------------------------------------------------------------- | --------- | --------------------------------------------------------------------- |
| `course.json`                   | MS-PS3-3 was named, but the learner designs and tests nothing | Fix first | [#845](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/845) |
| `off-and-staying-off`, `stored` | the advice on a leak did not name flames and sparks           | Fix first | [#845](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/845) |

The points that could wait are in the [first review](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/322#issuecomment-8168677019).

## Not checked

- Sources were read through a tool that sums up pages, because the review session could not open the sites directly.
- No heating and cooling technician has read the course.
- No industry example yet. It can wait, and belongs to a later change.
- In the lab, the learner switches the power off and looks, but does not lock the switch or try to start. The lesson and the goals of the lab and the task say what a real unit needs.
- The question `check-slow-heat` is close to `check-cooler` and `check-pipe`. It can wait.
- When the cut-off is switched on again after the very last step of the task, nothing says so. That needs a change in the engine, [#1076](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1076).
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).

## Later changes

- 2026-12-29: gaps of [#1070](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1070) were closed. What is left is named there or under “Not checked”. The task `check-cooling-task` now ends with a close look that counts only when the cut-off is off. In it and in the lab `the-room-that-stays-warm`, the look at the unit before the fins are brushed counts only with the power off, too. The lab no longer counts as practice in locking out, because nobody locks or tries to start there. The course now names only MS-PS1-4. MS-PS3-4 was taken out, because the learner plans no investigation. The new question `check-slow-heat` has two right answers, and the check has floors. The lab and the task were played with the power left on, and without glasses or gloves. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks named here were played in code, with single unsafe or undone moves before each step. They were not played again in a browser. Safety sentences changed. The owner [signed them](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/322#issuecomment-8185784623) on 2026-12-29. The rest of the safety text was [signed before](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/322#issuecomment-8168828368).
- 2026-12-29: the new safety rules of [#1119](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1119) were added. In `the-room-that-stays-warm`, the safety glasses have to stay on. In the task `check-cooling-task`, cleaning the outdoor unit without glasses or gloves, with the power on, or before a look at it now decides that the test is not passed, and so does a unit that is left with power. The look counts only until the power is switched again. The goal says so. In the lab, each worn item was taken off before each later step and put on again, and the lab could always be finished. Each critical hazard that the room does not stop first was tried in the task and then put right, and the test is still not passed. Tidying up after good work costs nothing. The room itself refuses the gauges without glasses and gloves, so that try costs nothing. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code, not again in a browser. The goal and what decides the test are safety text, so the owner has to sign them.
- 2026-12-29: points of [#1165](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1165) were fixed. In the task `check-cooling-task`, the work on the outdoor unit has to be done to pass. The goal says so without naming the fault. Played: the task without this work is not passed. The lab now asks first if the cut-off switch is on. The course says that it does not cover furnaces that burn gas or oil. The summary of the check gives the right number of questions. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code, not again in a browser. Safety content changed, so the owner has to sign it.
- 2026-12-29: points of [#1226](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1226) were fixed. In the task `check-cooling-task`, the unit without power and a last look at it now decide whether the test is passed, and no longer the step of switching off. A unit that was never switched on again passes, too. The goal says so. In the lab `the-room-that-stays-warm`, the cut-off is checked before the thermostat is set, and the first air measurement counts without a press on Check. The task was played in order, without each of its steps, and with each pair of neighboring steps swapped. The right way costs nothing. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code, not again in a browser. Safety content changed, so the owner has to sign it.
- 2026-12-29: one text step on how people get into this work was added to the last lesson, for [#1117](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1117). The ages, the look for a criminal record, the contractor and the two ways to the test in Texas are in the source. **One point is open, so the verdict is “changes needed”:** the step calls the technician with the Texas test “certified”. In the step `charge` of the same lesson and in the check, “certified” means the certificate for refrigerant in the whole US. A learner can take the one for the other. The step should use another word, and say that work with refrigerant needs a certificate of its own. Checked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only this step was read, and compared with the rest of the course. Its sources were read on this day through a tool that sums up pages, some from a copy that is a few days old. It was not looked at in a browser. It is no safety sentence, and nothing else has changed, so the sign-off of the owner still holds.
- 2026-12-29: The open point of the line above is fixed. The step now speaks of a state test in Texas, and says that it does not replace the certificate for refrigerant, which is needed in the whole US. It also says who is with a learner under 18. This agrees with the step `charge` and with the source. The rule on refrigerant stood in this lesson before, so the sign-off of the owner still holds. Rechecked by the same [review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only this edit was read.
