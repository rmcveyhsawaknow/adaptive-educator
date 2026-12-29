# Review of Heat and cool a room

- Verdict: passed
- Fingerprint: 94e8c0ab2d1691ac
- Reviewed: 2026-12-29
- Reviewer: [Improvements and quality team](https://claude.ai/code/session_012bX6k4vJF9875LQ2vSroma). Not the author
- Owner sign-off: missing for the safety changes of 2026-12-29. For the text before them: https://github.com/rmcveyhsawaknow/adaptive-educator/issues/322#issuecomment-8168828368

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

- 2026-12-29: gaps of [#1070](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1070) were closed. What is left is named there or under “Not checked”. The task `check-cooling-task` now ends with a close look that counts only when the cut-off is off. In it and in the lab `the-room-that-stays-warm`, the look at the unit before the fins are brushed counts only with the power off, too. The lab no longer counts as practice in locking out, because nobody locks or tries to start there. The course now names only MS-PS1-4. MS-PS3-4 was taken out, because the learner plans no investigation. The new question `check-slow-heat` has two right answers, and the check has floors. The lab and the task were played with the power left on, and without glasses or gloves. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks named here were played in code, with single unsafe or undone moves before each step. They were not played again in a browser. **Safety sentences changed, and the owner’s sign-off for them is still missing.** It belongs on [#322](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/322). The sign-off linked above covers only the text before this change.
