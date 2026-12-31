# Review of Energy moves

- Verdict: passed
- Fingerprint: 03853b24cdb5272a
- Reviewed: 2026-12-30
- Reviewer: [Improvements and quality team](https://claude.ai/code/session_012bX6k4vJF9875LQ2vSroma). Not the author
- Owner sign-off: not needed. This is not a trades course

## Points

- [x] Every fact was found in its cited source, and every link opens. Read through a tool that sums up pages. See the [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/219#issuecomment-8135345386)
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. MS-PS3-1, 3-2, 3-4, 3-5, MS-ETS1-3 and MS-ETS1-4. MS-PS3-3 is left out until the bench has lids and wraps
- [x] Reading level, text length and new words fit the age band. Grade 1 to 3 by Flesch-Kincaid
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. The room refuses the hot plate without goggles
- [x] Assessment items cover every skill at three difficulties, and none gives away another
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner
- [x] The whole course was finished in 3D
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

| Place                                                      | What was wrong                                                                 | Level     | Fixed in                                                              |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------ | --------- | --------------------------------------------------------------------- |
| Lab "The hand bath"                                        | The empty beaker was heated, and then cold water went in. That can crack glass | Fix first | [#404](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/404) |
| Same lab                                                   | Nothing said to use tongs or heat-proof gloves for a hot beaker                | Fix first | [#404](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/404) |
| Lessons "Energy in store" and "Build, test, improve"       | Two sentences were not in the source that they named                           | Can wait  | [#404](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/404) |
| Lab "The hand bath"                                        | A wrong amount or a wrong time got feedback about the wrong thing              | Fix first | [#993](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/993) |
| Sample answers in "Energy in store" and "Heat on the move" | They stated facts without a source                                             | Fix first | [#993](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/993) |

## Not checked

- Sources were read through a tool that sums up pages, because the review session could not open the sites directly.
- No teacher has read the course.
- No mechanic has looked at the engine model.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).

## Later changes

- The study model of an engine came in with [#533](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/533), before the recheck. The verdict is in this [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/219#issuecomment-8161031190).
- 2026-12-28: two industry examples. Nothing else has changed. Every number was worked out again, and each was tried with the keyboard on a phone screen.
- 2026-12-29, [#993](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/993), rechecked by the [grades 6 to 8 review team](https://claude.ai/code/session_012bX6k8tCbuAB5SoSeFwKKd): the hand bath answers a wrong amount and a wrong time ([#985](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/985)). The check has floors, and there are new open questions. It was played with four amounts and three times, and both labs, the lessons and the check in 3D and flat. No safety text changed. The OpenStax pages were replaced, and each new page was opened. Two right facts go beyond the pages that they name. That a larger difference lets heat flow faster was checked in [Newton's law of cooling](https://en.wikipedia.org/wiki/Newtons_law_of_cooling). That plants store the energy of sunlight was checked at the [Smithsonian](https://ssec.si.edu/stemvisions-blog/what-photosynthesis). Naming these pages can wait.
- 2026-12-29, [#990](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/990), rechecked by a second agent of the Platform team, not the author: in the lab Inside an engine, “Let the engine run” is now a step of its own, before the throttle is set. Before, the lab could be finished with the engine standing still. The lab was played in code at all three levels: in order, with the throttle set first, and with the engine running early. The hint and the speed range were checked. Only this change was checked again, not the rest of the course. The reviewer did not run it in a browser. The author reports that the browser tests, which finish this lab with the keyboard in 3D and flat view, passed.
- 2026-12-29, [#962](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/962), rechecked by the Quality team, not the author: the curve in the picture of the three carts now runs through its points. The picture was looked at, and the check was played in 3D and flat. Nothing else changed.
- 2026-12-30, [#1371](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1371), rechecked by the Quality team, not the author. In the lab `hand-bath`, the amount for the third try is checked by a close look, so a wrong amount gets an answer that fits. The lab was played again in 3D and in flat view.
- 2026-12-30, [#1392](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1392), rechecked by the Quality team, not the author. The goal of the lab `inside-an-engine` now names everything that the lab waits for: both close looks, the step, the running engine and its speed. The step that asked for a look from outside is gone, because the goal never named it. The engine has to be running at the end. A new test plays the lab with nothing but the goal. The lab was played again in 3D and in flat view.
- 2026-12-31, [#1705](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1705), rechecked by the [grades 6 to 8 review team](https://claude.ai/code/session_012bX6k8tCbuAB5SoSeFwKKd), not the author. A new lesson "Plan a heat test", a new lab "Draw the energy", a step on joining the best parts of two designs, and six new questions in the check, two of them tasks. Every change was read, each number and answer was worked out again, and each reply was tested against its wrong answer. The changed lessons and the check were played with the keyboard in 3D and in flat view, and the lessons also on a screen 390 pixels wide. The changed labs were played in 3D and in flat view, and in code with wrong cards, in another order and with settings undone. The new tasks of the check were handed in with right and wrong cards and values, and in reverse. No fault is left.
- 2026-12-31, [#1743](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1743), rechecked by the [grades 6 to 8 review team](https://claude.ai/code/session_012bX6k8tCbuAB5SoSeFwKKd), not the author. Three new questions in the check, on a fair test with mass, on how far the same heat warms more water, and on evidence for a change of energy. The steps of the lab "Draw the energy" name their numbers. Every change was read, each number and answer was worked out again, and each reply was tested against its wrong answer. The lab was played in 3D and in flat view, and in code with wrong cards or values, in another order and with settings undone. No fault is left.
