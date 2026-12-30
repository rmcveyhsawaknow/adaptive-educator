# Review of Long ago and now

- Verdict: passed
- Fingerprint: 6c597d132437ec72
- Reviewed: 2026-12-30
- Reviewer: [Kindergarten to grade 2 review](https://claude.ai/code/session_012bX6k4rubvXbxfEUTfE23z). Not the author
- Owner sign-off: not a trades course. The home activities were [approved by Ryan](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/238#issuecomment-8168618840) with the [safety list for the home activities](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/232#issuecomment-8168594059)

## Points

- [x] Every fact was found in its cited source, and every link opens. Read through a tool that sums up pages
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. D2.His.1.K-2 and D2.His.2.K-2
- [x] Reading level, text length and new words fit the age band. Grade 0.1 by Flesch-Kincaid, at most two new words in a lesson
- [x] People, places, jobs and examples are fair and varied, taken together. The five exhibits of the wing were looked at: lamp, bulb, slate, yoke and phone
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. The labs have no hazards. [Ryan approved](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/238#issuecomment-8168618840) the [safety list for the home activities](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/232#issuecomment-8168594059)
- [x] Assessment items cover every skill at three difficulties, and none gives away another
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner. Wrong moves were tried in every lab
- [x] The whole course was finished in 3D. The study model `oil-lamp` has its own [review](models/oil-lamp.md)
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

| Place | What was wrong | Level | Fixed in |
| --- | --- | --- | --- |
| Wing, exhibit `school-slate` | In 3D it was a clay tablet with wedge marks | Stops release | [#849](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/849) |
| Wing, exhibit `water-yoke` | In 3D it was a stone point on a stand | Stops release | [#849](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/849) |
| Model `oil-lamp` and the texts about it | The holes had the wrong sizes. The source has a small hole for the oil and a large one for the wick | Stops release | [#849](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/849) |
| Lesson `school-and-chores`, step `yoke` | The cited page did not say how a yoke is worn. It lies on the shoulders | Can wait | [#849](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/849) |

The [first review](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/238#issuecomment-8168588335) has the details. After the fixes, the whole course was played again in flat view and in 3D, and the new pictures of the wing were looked at in the 3D room.

## Not checked

- Sources were read through a tool that sums up pages, not in a browser.
- The C3 codes were checked against the list in this repository, not on the page of the framework.
- No teacher has read the course.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).

## Later changes

- 2026-12-29: changed in [#899](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/899) after the state evaluation ([#886](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/886)): "years ago" next to year numbers, smaller numbers in the questions, and the card with the cell phone. The changed lessons, the test and the lab `then-and-now` were played again, by keyboard in flat view and in 3D. Facts, answers and pictures of the changed parts were checked again.
- 2026-12-30, [#1427](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1427), rechecked by the Quality team, not the author. In the lab `then-and-now`, things go to an old town, a new town or a bridge. The right answers and the checks stayed the same. All new texts were read, and every loose piece was put on every wrong place in code. The lab was finished in 3D and in flat view with the keyboard on a desktop, and the pictures were looked at.
- 2026-12-30, [#1465](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1465), rechecked by the Quality team, not the author. The timeline has a gap between the oil lamp and the bulb, and the text says what it stands for. The task on the lamp names what gives light today and counts 1 point. Every change was read. The changed lessons and tests were played in 3D and in flat view with the keyboard on a desktop, and the pictures of the new steps were looked at.
