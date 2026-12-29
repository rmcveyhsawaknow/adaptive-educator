# Review of Wiring

- Verdict: passed
- Fingerprint: beffc0e62629fef0
- Reviewed: 2026-12-27
- Reviewer: [Improvements and quality team](https://claude.ai/code/session_012bX6k4vJF9875LQ2vSroma). Not the author
- Owner sign-off: https://github.com/rmcveyhsawaknow/adaptive-educator/issues/55#issuecomment-8167734085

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

| Place | What was wrong | Level | Fixed in |
| --- | --- | --- | --- |
| `lessons/make-it-dead`, `lessons/test-and-find` | No source had the pair neutral to ground | Fix first | [#329](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/329) |
| `lessons/make-it-dead`, `steps` | A cited British guide advises against the multimeter that the course uses. The course now says so | Fix first | [#333](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/333) |
| `lessons/switch-and-outlet`, `hook-direction` | The source on loose joints and fire was too weak | Fix first | [#333](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/333) |
| `holder-dead` in the lab and the task | The test counted with the breaker off | Fix first | [#333](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/333) |
| The electrical bench | After a mistake it did not mention lock and test | Fix first | [#331](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/331) |

The owner signed in three parts: the [first list](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/55#issuecomment-8132781871), [two new sentences](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/55#issuecomment-8167491240) and the last two, which is the link above.

## Not checked

- No electrician has read the course.
- A learner can miss all three safety questions in the assessment and still pass, with 12 of 15 points. The practical task cannot be left out.
- Sources were read through a tool that sums up pages, because the review session could not open the sites directly.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).

## Later changes

- 2026-12-28: an industry example and the study model `light-switch` (now `wall-switch`) were added. The whole course was played again, and the numbers of the example worked out. The four new safety sentences are signed off. See the [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/55#issuecomment-8166683777).
