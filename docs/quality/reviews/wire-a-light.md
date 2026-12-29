# Review of Wiring

- Verdict: passed
- Fingerprint: 72a8ec8fb99ee85f
- Reviewed: 2026-12-27
- Reviewer: [Improvements and quality team](https://claude.ai/code/session_012bX6k4vJF9875LQ2vSroma). Not the author
- Owner sign-off: https://github.com/rmcveyhsawaknow/adaptive-educator/issues/55#issuecomment-8193457307

## Points

- [x] Every fact was found in its cited source, and every link opens. Read through a tool that sums up pages. Some safety sentences have no source. The list for the owner names them
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows
- [x] Reading level, text length and new words fit the age band. Grade 1.1 to 2.5 by Flesch-Kincaid
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. Unsafe orders were tried in `switch-a-light`, such as wiring without a lock or on an untested board, and are stopped or refused
- [x] Assessment items cover every skill at three difficulties, and none gives away another
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner
- [x] The whole course was finished in 3D. `switch-a-light` and the practical task were played again after the last fix
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

| Place                                           | What was wrong                                                                                    | Level     | Fixed in                                                              |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------- | --------- | --------------------------------------------------------------------- |
| `lessons/make-it-dead`, `lessons/test-and-find` | No source had the pair neutral to ground                                                          | Fix first | [#329](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/329) |
| `lessons/make-it-dead`, `steps`                 | A cited British guide advises against the multimeter that the course uses. The course now says so | Fix first | [#333](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/333) |
| `lessons/switch-and-outlet`, `hook-direction`   | The source on loose joints and fire was too weak                                                  | Fix first | [#333](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/333) |
| `holder-dead` in the lab and the task           | The test counted with the breaker off                                                             | Fix first | [#333](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/333) |
| The electrical bench                            | After a mistake it did not mention lock and test                                                  | Fix first | [#331](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/331) |

The owner signed in three parts: the [first list](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/55#issuecomment-8132781871), [two new sentences](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/55#issuecomment-8167491240) and the last two, which is the link above.

## Not checked

- No electrician has read the course.
- A learner can miss all three safety questions in the assessment and still pass, when the practical task goes well: 17 of 20 points. The floor for making a circuit dead counts the questions and the task together. A task without the lock can pass, too. That needs a change in the engine.
- Sources were read through a tool that sums up pages, because the review session could not open the sites directly.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).

## Later changes

- 2026-12-28: an industry example and the study model `light-switch` (now `wall-switch`) were added. The whole course was played again, and the numbers of the example worked out. The four new safety sentences are signed off. See the [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/55#issuecomment-8166683777).
- 2026-12-29: the gaps of [#1069](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1069) and [#1070](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1070) were closed. The lock has to stay on in `prove-it-dead`. In `wire-an-outlet`, `switch-a-light` and the task `wire-to-plan`, wires have to stay right, and the board has to be dead at the last test. `wire-an-outlet` has a new hazard on safety glasses at the test for zero. The new step `whose-lock` says who may take off a lock, and was compared with 29 CFR 1910.333. Two questions are new, one with a new diagram, and the check has floors. The study model has the new id `wall-switch`. All three labs and the task were played. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks named here were played in code, with single unsafe or undone moves before each step. They were not played again in a browser. Safety sentences and hazards changed. The owner [signed them](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/55#issuecomment-8185778898) on 2026-12-29. The rest of the safety text was [signed before](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/55#issuecomment-8167734085).
- 2026-12-29: the new safety rules of [#1119](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1119) were added. In the three labs, the safety glasses have to be on and the board has to be dead at the end. In the task `wire-to-plan`, measuring live parts or switching on without glasses, and work on the board without the lock or the proof that it is dead, now decide that the test is not passed, and so does a board that is not proved dead at the end. The proof counts only until the breaker is switched again. The goal says so. In all three labs, each worn item was taken off before each later step and put on again, and the labs could always be finished. Each critical hazard that the room does not stop first was tried in the task, then put right, and the test is still not passed. Tidying up after good work costs nothing. With the switch wired across, once it is switched on, the breaker trips and is off again. Then a proof that the board is dead is enough, and the wrong wire costs only points. A board that is left with power, or that nobody proved dead at the end, does not pass. Measuring the board before the meter was tested costs only points. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code, not again in a browser. The goal and what decides the test are safety text, so the owner has to sign them.
- 2026-12-29: points of [#1165](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1165) were fixed. In the lab `switch-a-light`, the last step counts only when every screw is tight. In the task `wire-to-plan`, tight screws and a dead, tight board at the end decide whether the test is passed. The goal of the test now asks for tight screws. Played: the switch pulled off and put back loose, and a switch in the wrong wire that was mended without tightening. The lab noticed both, and it ended after the screws were tight. The new question `check-before-hands` asks how a zero on the meter can be believed. One case is left in the test: when the switch is moved after the last dead check and nobody measures again, the test still counts. It can wait, because the power is off then. The summary of the check gives the right number of questions. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code, not again in a browser. Safety content changed, so the owner has to sign it.
- 2026-12-29: points of [#1226](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1226) were fixed. In the task `wire-to-plan`, the lamp, the switch and the switch in the right wire now decide whether the test is passed. The goal says so. The switch may be connected before the lamp. The task was played in order, without each of its steps, and with each pair of neighboring steps swapped. The right way costs nothing. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code, not again in a browser. Safety content changed, so the owner has to sign it.
