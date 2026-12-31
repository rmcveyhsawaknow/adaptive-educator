# Review of How do we know?

- Verdict: passed
- Fingerprint: 74aecd7dc721578c
- Reviewed: 2026-12-31
- Reviewer: [Kindergarten to grade 2 review](https://claude.ai/code/session_012bX6k4rubvXbxfEUTfE23z). Not the author
- Owner sign-off: not a trades course. The safety sentences were [approved by Ryan](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1210#issuecomment-8189294003) with their [list](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1210#issuecomment-8189241722)

## Points

- [x] Every fact was found in its cited source, and every link opens. Read through a tool that sums up pages
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. 18 codes of the C3 Framework, K-2: D1.1, D1.2, D1.3, D1.4, D1.5, D2.His.3, D2.His.4, D2.His.6, D2.His.9, D2.His.10, D2.His.11, D2.His.12, D2.His.14, D2.His.16, D3.1, D3.2, D4.1 and D4.2. They were checked against the list in this repository only
- [x] Reading level, text length and new words fit the age band. Grade 0.0 by Flesch-Kincaid, at most two new words in a lesson
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. The lab has no hazards. [Ryan approved](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1210#issuecomment-8189294003) the [safety sentences](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1210#issuecomment-8189241722), and they are word for word as on the list
- [x] Assessment items cover every skill at three difficulties, and none gives away another
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner. Wrong moves were tried in the lab, also after a step was done
- [x] The whole course was finished in 3D. The study model `oil-lamp` has its own [review](models/oil-lamp.md)
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

| Place                                               | What was wrong                                                                                                          | Level         | Fixed in                                                                |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ------------- | ----------------------------------------------------------------------- |
| Lesson `why-did-it-happen`, and feedback in the lab | It said that the bus boycott lasted "almost a year". It went from December 5, 1955 to December 20, 1956                 | Stops release | [#1315](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1315) |
| Lab `ask-the-past`                                  | The view and the step of the lamp could be changed after the step was done, and the lab still ended as passed with 100% | Fix first     | [#1315](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1315) |

The [first review](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1211#issuecomment-8198061250) has the details. After the fixes, every change was read, the lab was played again in flat view and in 3D, and a finished setting was changed before the last step: the lab does not end until it is right again.

## Not checked

- The names of the timeline cards read badly in messages, such as "The lincoln meets Grace is on the timeline". That is [#1312](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1312) and can wait.
- Sources were read through a tool that sums up pages, not in a browser.
- The read-aloud voice was not listened to.
- No teacher has read the course.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).

## Later changes

- 2026-12-29: changed in [#1338](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1338) after the state evaluation ([#1340](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1340)): each sorting step of the lab names both choices, and the cards of the timeline and the old letter are read aloud. Every change was read, and the lab, also with late wrong moves, and the changed lesson were played again, by keyboard in flat view and in 3D. The safety sentences are unchanged.
- 2026-12-31: deepened in [#1670](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1670) for [#1548](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1548), so that each state standard is taught, practiced and tested. New are lessons on three kinds of questions, on who, when and where, on Ruby Bridges and on building an answer, the lab `print-your-answer`, and a second test. The story of Ruby Bridges was read with special care and compared with the page of the National Park Service. Every new and changed part was read, every answer was worked out again, and every new picture was looked at at phone size. The new and changed activities were played in 3D and in flat view with the keyboard on a desktop. Three points were mended first: a fact in her story that the page does not have, a test question that repeated her lesson, and cards in a wrong place that were not noticed at the end of the lab. No safety sentence is new or changed.
- 2026-12-31: changed in [#1731](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1731) after the evaluation of the deepened courses. New are `your-own-big-question` for a helper, reasons why a question matters, questions about a group, and three test items on them. Every change was read, every answer was worked out again, and every new picture was looked at. The changed activities, apart from the lesson for a helper, were played in 3D and in flat view with the keyboard on a desktop. One point was mended first: a test task had the same question and reason as a lesson. The helper task was read on a phone screen. No helper has tried it with a child yet. No safety sentence is new or changed.
