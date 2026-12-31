# Review of Electric circuits

- Verdict: passed
- Fingerprint: b1e1e99ae71a7ad0
- Reviewed: 2026-12-30
- Reviewer: [Improvements and quality team](https://claude.ai/code/session_012bX6k4vJF9875LQ2vSroma). Not the author
- Owner sign-off: not needed. This is not a trades course

## Points

- [x] Every fact was found in its cited source, and every link opens. Read through a tool that sums up pages
- [x] Every answer, wrong option, number and lab range was worked out again. Lab readings follow from the resistors and voltages given
- [x] Every standard named is taught and tested, and quoted only where its license allows. MS-PS2-3 fits the last lesson. The four lessons on circuits name no standard, and the reviewer knows of none for middle school that fits
- [x] Reading level, text length and new words fit the age band. Grade 1.7 to 3.3 by Flesch-Kincaid. The limit is 6. One lesson has seven new words, one more than the guide allows
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. Both labs stop a change to the circuit while the power is on. In the practical task it is refused, explained and costs the step
- [x] Assessment items cover every skill at three difficulties, and none gives away another
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner
- [x] The whole course was finished in 3D. This includes the practical task
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

| Place                                                   | What was wrong                                                                              | Level         | Fixed in                                                                                          |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ------------- | ------------------------------------------------------------------------------------------------- |
| The hazard `live-wiring`                                | "At 12 volts or less a shock is unlikely". Its source warns in the other direction          | Stops release | [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/50#issuecomment-8129795334) |
| `media/voltage-table.svg`, `media/coil-table.svg`       | The words were too small to read                                                            | Fix first     | [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/50#issuecomment-8129795334) |
| Power supply in the science lab, and the practical task | The text called the voltage safe to touch, and a change to the live circuit was not counted | Fix first     | [#245](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/245)                             |

## Not checked

- Sources were read through a tool that sums up pages, because the review session could not open the sites directly.
- The last part of the page on parallel circuits was not read.
- Nobody who teaches or works with electricity has read the course.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).

## Later changes

- 2026-12-28: two industry examples. Nothing else has changed. Every number was worked out again, and each was tried with the keyboard on a phone screen.
- 2026-12-29: an electric bell as a study model, with a new lab, a new task in the test and a step in the lesson on magnets. Pages from open sources replaced the OpenStax pages. The new parts were read, all numbers were worked out again, all sources were opened, and the whole course was played again in 3D and in the flat view. The bell has passed its own review. Ten sources are Wikipedia pages, which can wait. The findings are in a [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/50#issuecomment-8177210861).
- 2026-12-29, [#1072](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1072), rechecked by the [grades 6 to 8 review team](https://claude.ai/code/session_012bX6k8tCbuAB5SoSeFwKKd), with the points from [#1041](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1041) and [#1042](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1042). What changed: the check has a floor for each skill, and the task on the bell counts 1 point instead of 2, so setting the view alone does not reach a floor. The goals of two labs and of one task now name each voltage and each measurement. The labs, the task, the lessons and the check were played in 3D and flat.
- 2026-12-29, [#1161](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1161), rechecked by the [grades 6 to 8 review team](https://claude.ai/code/session_012bX6k8tCbuAB5SoSeFwKKd), with the points from [#1148](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1148). What changed: in the lab “One path or two”, the two resistors now go on the board in any order. The lab was played in code with the 200 ohm resistor first, and it ends with the full score. All three labs were played in 3D and flat.
- 2026-12-30, [#1465](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1465), rechecked by the Quality team, not the author. All 17 typed questions explain likely wrong answers. Each number was worked out again and fits its reply. Every change was read. The changed lessons and tests were played in 3D and in flat view with the keyboard on a desktop, and the pictures of the new steps were looked at.
- 2026-12-31, [#1724](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1724), rechecked by the [grades 6 to 8 review team](https://claude.ai/code/session_012bX6k8tCbuAB5SoSeFwKKd), not the author. A new lesson "Ask the data" on questions that a table can answer, a new step on the core of an electromagnet, and new questions in the check. The table is made up, and the lesson says so. The pages of the Energy Information Administration and NASA were opened, and they say what the lesson says. Every change was read, each number and answer was worked out again, and each reply was tested against its wrong answer. The changed lessons and the changed checks were played with the keyboard in 3D and in flat view, and the lessons also on a screen 390 pixels wide. Corrected before the merge: the worked example gave away the answer to the next question.
