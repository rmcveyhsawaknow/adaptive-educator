# Review of Push, pull and sound

- Verdict: passed
- Fingerprint: 021bec0d3e70035d
- Reviewed: 2026-12-31
- Reviewer: [Kindergarten to grade 2 review](https://claude.ai/code/session_012bX6k4rubvXbxfEUTfE23z). Not the author
- Owner sign-off: not a trades course. The home activities were [approved by Ryan](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/234#issuecomment-8168618267) with the [safety list for the home activities](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/232#issuecomment-8168594059)

## Points

- [x] Every fact was found in its cited source, and every link opens. Read through a tool that sums up pages
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. K-PS2-1 and 1-PS4-1
- [x] Reading level, text length and new words fit the age band. Grade -0.8 by Flesch-Kincaid, at most two new words in a lesson
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. The labs have no hazards. [Ryan approved](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/234#issuecomment-8168618267) the [safety list for the home activities](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/232#issuecomment-8168594059). "With a grown-up" was added as Ryan chose, and nothing else on the list changed
- [x] Assessment items cover every skill at three difficulties, and none gives away another
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner. Wrong moves were tried in every lab
- [x] The whole course was finished in 3D. The study model `hand-drum` has its own [review](models/hand-drum.md)
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

| Place                                           | What was wrong                                                               | Level         | Fixed in                                                              |
| ----------------------------------------------- | ---------------------------------------------------------------------------- | ------------- | --------------------------------------------------------------------- |
| Lab `push-the-box`, goal                        | It said that an equal push stopped the box. It only keeps a still box still  | Stops release | [#849](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/849) |
| Lesson `where-sound-comes-from`, step `highlow` | The cited page does not say which way pitch goes. The K-8 guide of NASA does | Can wait      | [#849](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/849) |

The [first review](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/234#issuecomment-8168587359) has the details. After the fixes, the lab `push-the-box` and lesson `where-sound-comes-from` were played again in flat view and in 3D.

## Not checked

- Sources were read through a tool that sums up pages, not in a browser.
- No teacher has read the course.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).

## Later changes

- 2026-12-29: changed in [#899](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/899) after the state evaluation ([#885](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/885)): the boxes now stand on ice, and the worked example on the drum. The changed lessons and the test were played again, by keyboard in flat view and in 3D. Facts, answers and pictures of the changed parts were checked again.
- 2026-12-30, [#1465](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1465), rechecked by the Quality team, not the author. In the lab `push-the-box`, the replies on the rock and the box say that nothing moves them. Each picture was put on the wrong tray in code. The task on the drum asks for another moment than the lab, and counts 1 point. Every change was read. The changed activities were played in 3D and in flat view with the keyboard on a desktop, and the pictures were looked at.
- 2026-12-31, [#1465](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1465), rechecked by the Quality team, not the author. The task on the drum asks for the step in which the skin starts to shake. That is step 3 of the model, and the reply is true for a learner who stopped too early and for one who went too far. The changed task was played in 3D and in flat view with the keyboard on a desktop. The home activities have not changed.
- 2026-12-31: deepened in [#1670](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1670) for [#1544](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1544), so that each state standard is taught, practiced and tested. New are lessons on planning a fair test and on testing a sound, the labs `test-a-push` and `make-it-shake`, and more questions in the test. Every new and changed part was read, every answer was worked out again, and every new picture was looked at at phone size. The new and changed activities were played in 3D and in flat view with the keyboard on a desktop. One point was mended first: a card in a wrong place, or another floor in the middle of the test, was not noticed at the end of a new lab. No safety sentence is new or changed.
- 2026-12-31: changed in [#1731](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1731) after the evaluation of the deepened courses. Two tasks on the order of a test, `push-test-order` and `sound-test-steps`, had more than one right order, which stopped a release. Now each has one. In the lab `test-a-push`, the small push does not move the box and the big one does. The lab `make-it-shake` uses notes from a test with paper. Every change was read, every answer was worked out again, and every new picture was looked at. The changed activities were played in 3D and in flat view with the keyboard on a desktop. No safety sentence is new or changed.
- 2026-12-31: changed in [#1751](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1751) after the last evaluation. A home activity put thin plastic near the face of a child, which stopped a release. Now the child looks for things that make a sound. New are `sing-to-a-box` for a helper and the test question `b-pull-wagon`. Every change was read, every answer was worked out again, and every new picture was looked at. The changed activities, apart from the lesson for a helper, were played in 3D and in flat view with the keyboard on a desktop. One point was mended first: the box for the helper task has no bag inside. The helper task was read on a phone screen. No helper has tried it with a child yet. No safety sentence is new or changed.
