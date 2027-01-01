# Review of Made for living there

- Verdict: passed
- Fingerprint: d13c459ba1f0bad7
- Reviewed: 2026-12-31
- Reviewer: [Kindergarten to grade 2 review](https://claude.ai/code/session_012bX6k4rubvXbxfEUTfE23z). Not the author
- Owner sign-off: not needed. This is not a trades course

## Points

- [x] Every fact was found in its cited source, and every link opens. Read through a tool that sums up pages
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. 1-LS1-1, 1-LS1-2, 2-LS2-1, 2-LS2-2 and 2-LS4-1
- [x] Reading level, text length and new words fit the age band. Grade -0.2 by Flesch-Kincaid, at most two new words in a lesson
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. The course has no hazards
- [x] Assessment items cover every skill at three difficulties, and none gives away another
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner. Wrong moves were tried in the lab, also after a step was done
- [x] The whole course was finished in 3D. The study model `bean-plant` has its own [review](models/bean-plant.md)
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

| Place               | What was wrong                                                                                                                                 | Level     | Fixed in                                                                |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ----------------------------------------------------------------------- |
| Lab `test-and-sort` | The view, the light, the days and the water of the plant could be changed after the step was done, and the lab still ended as passed with 100% | Fix first | [#1315](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1315) |

The [first review](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1209#issuecomment-8198058908) has the details. After the fixes, every change was read, the lab was played again in flat view and in 3D, and a finished setting was changed before the last step: the lab does not end until it is right again.

## Not checked

- Sources were read through a tool that sums up pages, not in a browser.
- The read-aloud voice was not listened to.
- No teacher has read the course.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).

## Later changes

- 2026-12-29: changed in [#1338](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1338) after the state evaluation ([#1340](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1340)): each sorting step of the lab names both choices, and one feedback is better. The floor of a skill with 4 or 5 points in the test is now 0.15. Every change was read, and the lab, also with late wrong moves, the changed lesson and the test were played again, by keyboard in flat view and in 3D.
- 2026-12-30, [#1465](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1465), rechecked by the Quality team, not the author. The fair test in the lab `test-and-sort` has two plants side by side. The first version did not notice when plant 2 got other light. The author added a last look that counts only with the same light, no water and 14 days. The light, the water and the days of plant 2 were changed in code at six moments, and the lab never ended with an unfair test. Every change was read. The changed activities were played in 3D and in flat view with the keyboard on a desktop, and the pictures were looked at.
- 2026-12-31: deepened in [#1670](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1670) for [#1544](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1544), so that each state standard is taught, practiced and tested. New are lessons on making a thing from an idea in nature, on what many families do and on models of seeds and bees, the labs `three-things-to-make` and `models-that-work`, two test tasks, and a lesson for a helper. Every new and changed part was read, every answer was worked out again, and every new picture was looked at at phone size. The new and changed activities were played in 3D and in flat view with the keyboard on a desktop. Two points were mended first: a card in a wrong place was not noticed at the end of a new lab, and the table named seals with no source. The helper task was read on a phone screen. No helper has tried it with a child yet. No safety sentence is new or changed.
- 2026-12-31: changed in [#1731](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1731) after the evaluation of the deepened courses. The test task `b-make-helmet` took two materials as right and counted one, which stopped a release. New are the lab `one-in-the-dark`, a fair test with light, and the lesson `make-a-toy-seed` for a helper. Every change was read, every answer was worked out again, and every new picture was looked at. The changed activities, apart from the lesson for a helper, were played in 3D and in flat view with the keyboard on a desktop. Mended first: the toy seed could be made for the wind only, though the standard asks what an animal does, it was tested at a fan, and one question had the answer of a test question. The helper task was read on a phone screen. No helper has tried it with a child yet. No safety sentence is new or changed.
