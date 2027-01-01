# Review of Sky and weather

- Verdict: passed
- Fingerprint: 97b14b28e61afeae
- Reviewed: 2027-01-01
- Reviewer: [Kindergarten to grade 2 review](https://claude.ai/code/session_012bX6k4rubvXbxfEUTfE23z). Not the author
- Owner sign-off: not a trades course. The home activities were [approved by Ryan](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/233#issuecomment-8168617996) with the [safety list for the home activities](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/232#issuecomment-8168594059). On 2026-12-30 he [approved](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/233#issuecomment-8235253672) the [new words](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/233#issuecomment-8235099225) "Never look right at the sun."

## Points

- [x] Every fact was found in its cited source, and every link opens. Read through a tool that sums up pages
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. K-ESS2-1, 1-ESS1-1 and 2-ESS2-2
- [x] Reading level, text length and new words fit the age band. Grade -0.1 by Flesch-Kincaid, at most two new words in a lesson
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. The labs have no hazards. [Ryan approved](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/233#issuecomment-8168617996) the [safety list for the home activities](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/232#issuecomment-8168594059). "Wear sunscreen or a hat" was added as Ryan chose, and nothing else on the list changed
- [x] Assessment items cover every skill at three difficulties, and none gives away another
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner. Wrong moves were tried in every lab
- [x] The whole course was finished in 3D. The study model `wall-thermometer` has its own [review](models/wall-thermometer.md)
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

| Place                                        | What was wrong                                                                                                                                                          | Level         | Fixed in                                                              |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- | --------------------------------------------------------------------- |
| `sky-and-weather-check`, `a-therm-task`      | A learner who did just what the goal says got "Partly right", because two steps in a row set the same control                                                           | Stops release | [#849](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/849) |
| Lesson `land-and-water-on-a-map`, step `map` | It cited National Geographic, whose terms bar use with AI ([#701](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/701)). The reviewer did not open the page | Fix first     | [#849](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/849) |

The [first review](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/233#issuecomment-8168586322) has the details. After the fixes, the task, and lessons `the-sun-in-the-sky` and `land-and-water-on-a-map` were played again in flat view and in 3D.

## Not checked

- Sources were read through a tool that sums up pages, not in a browser.
- In flat view the weather cards show words and no picture, as all cards there do. A child who can not read yet needs the 3D view or a helper. This can wait.
- No teacher has read the course.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).

## Later changes

- 2026-12-29: changed in [#899](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/899) after the state evaluation ([#885](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/885)): the task with the thermometer takes both warm steps, and the question about Thursday asks the learner to say the days. In [#934](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/934) the test got a floor for each skill ([#887](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/887)).
- 2026-12-30: the sentence "Never look right at the sun." was added in lesson `what-is-the-weather` ([#1465](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1465)), word for word as Ryan approved it. All changes since the first review were read, and the whole course was played again, by keyboard in flat view and in 3D. On the same day, the nine sorting steps of the lab `make-a-weather-chart` got the names of the trays, because the app does not read them aloud. That lab was played again.
- 2026-12-30, [#1465](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1465), rechecked by the Quality team, not the author. Two replies changed. Every change was read. The changed lessons and tests were played in 3D and in flat view with the keyboard on a desktop, and the pictures of the new steps were looked at.
- 2026-12-31, [#1465](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1465), rechecked by the Quality team, not the author. Every change was read. The reply on the red line fits a child who stopped too early and one who went too far. The test was played in 3D and in flat view with the keyboard on a desktop. The home activities have not changed.
- 2026-12-31: deepened in [#1670](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1670) for [#1544](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1544), so that each state standard is taught, practiced and tested. New are lessons on watching the weather, on the moon and the stars, and on making a map, the lab `make-a-map`, a test task, and two lessons for a helper. Every new and changed part was read, every answer was worked out again, and every new picture was looked at at phone size. The new and changed activities were played in 3D and in flat view with the keyboard on a desktop. One point was mended first: a card in a wrong place was not noticed at the end of a new lab. The two helper tasks were read on a phone screen. No helper has tried them with a child yet. No safety sentence is new or changed.
- 2026-12-31: changed in [#1731](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1731) after the evaluation of the deepened courses. The pairs of `when-in-the-sky` could be made in two ways, which stopped a release. Now they fit in one way only. The goals of two labs name the order of the steps. Every change was read, every answer was worked out again, and every new picture was looked at. The changed activities were played in 3D and in flat view with the keyboard on a desktop. No safety sentence is new or changed.
- 2027-01-01: changed in [#1777](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1777) after the last evaluation. Two replies in the lab `make-a-map` name the symbol and its place. Wrong symbols were tried at both steps. Every change was read, and the changed activities were played in 3D and in flat view with the keyboard on a desktop. No safety sentence is new or changed.
