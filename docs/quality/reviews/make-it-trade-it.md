# Review of Make it, trade it, share it

- Verdict: passed
- Fingerprint: 2c2fcc3853f4f106
- Reviewed: 2026-12-31
- Reviewer: [Kindergarten to grade 2 review](https://claude.ai/code/session_012bX6k4rubvXbxfEUTfE23z). Not the author
- Owner sign-off: not a trades course. The safety sentences were [approved by Ryan](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1210#issuecomment-8189294003) with their [list](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1210#issuecomment-8189241722)

## Points

- [x] Every fact was found in its cited source, and every link opens. Read through a tool that sums up pages
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. 18 codes of the C3 Framework, K-2: D2.Civ.1, D2.Civ.5, D2.Civ.6, D2.Civ.7, D2.Civ.8, D2.Civ.9, D2.Civ.10, D2.Civ.12, D2.Civ.14, D2.Eco.2, D2.Eco.3, D2.Eco.4, D2.Eco.5, D2.Eco.9, D2.Eco.14, D2.Eco.15, D2.Geo.5 and D2.Geo.8. They were checked against the list in this repository only
- [x] Reading level, text length and new words fit the age band. Grade -0.3 by Flesch-Kincaid, at most two new words in a lesson
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. The lab has no hazards. [Ryan approved](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1210#issuecomment-8189294003) the [safety sentences](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1210#issuecomment-8189241722), and they are word for word as on the list
- [x] Assessment items cover every skill at three difficulties, and none gives away another
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner. Wrong moves were tried in the lab, also after a step was done
- [x] The whole course was finished in 3D. The study model `container-ship` has its own [review](models/container-ship.md)
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

| Place               | What was wrong                                                                                                                     | Level     | Fixed in                                                                |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | --------- | ----------------------------------------------------------------------- |
| Lab `load-the-ship` | The boxes, the view and the step of the ship could be changed after the step was done, and the lab still ended as passed with 100% | Fix first | [#1315](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1315) |

The [first review](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1212#issuecomment-8198062468) has the details. After the fixes, every change was read, the lab was played again in flat view and in 3D, and a finished setting was changed before the last step: the lab does not end until it is right again.

## Not checked

- Sources were read through a tool that sums up pages, not in a browser.
- The read-aloud voice was not listened to.
- No teacher has read the course.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).

## Later changes

- 2026-12-29: changed in [#1338](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1338) after the state evaluation ([#1340](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1340)): each sorting step of the lab names both choices. The floor of a skill with 4 or 5 points in the test is now 0.15. Every change was read, and the lab, also with late wrong moves, and the test were played again, by keyboard in flat view and in 3D. The safety sentences are unchanged.
- 2026-12-30, [#1465](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1465), rechecked by the Quality team, not the author. In the lab `load-the-ship`, two cards say how long the trip took, not if it was near or far. Each card was put on every wrong tray in code. Every change was read. The changed activities were played in 3D and in flat view with the keyboard on a desktop, and the pictures were looked at.
- 2026-12-31: deepened in [#1670](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1670) for [#1548](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1548), so that each state standard is taught, practiced and tested. New are eight lessons on prices, goods and services, trade, city and farm, sharing a job, rules, and how people change a place, the lab `a-day-for-the-town`, and a second test. Every new and changed part was read, every answer was worked out again, and every new picture was looked at at phone size. The new and changed activities were played in 3D and in flat view with the keyboard on a desktop. Four points were mended first: three test questions that repeated a lesson, two facts that their sources did not say, children who picked up paper while a tree was cut, and cards in a wrong place that were not noticed at the end of the lab. No safety sentence is new or changed.
- 2026-12-31: changed in [#1731](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1731) after the evaluation of the deepened courses. New are `decide-as-a-group` for a helper, two views next to each other in `talk-it-over`, and three test questions. Every change was read, every answer was worked out again, and every new picture was looked at. The changed activities, apart from the lesson for a helper, were played in 3D and in flat view with the keyboard on a desktop. The helper task was read on a phone screen. No helper has tried it with a child yet. No safety sentence is new or changed.
- 2026-12-31: changed in [#1751](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1751) after the last evaluation. New is a test question on why two lands trade, even if each can make both things. Every change was read, every answer was worked out again, and every new picture was looked at. The changed activities were played in 3D and in flat view with the keyboard on a desktop. One point was mended first: the question was asked in a lesson already. No safety sentence is new or changed.
