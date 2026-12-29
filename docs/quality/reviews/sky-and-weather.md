# Review of Sky and weather

- Verdict: passed
- Fingerprint: b9f6492fd4d96f65
- Reviewed: 2026-12-29
- Reviewer: [Kindergarten to grade 2 review](https://claude.ai/code/session_012bX6k4rubvXbxfEUTfE23z). Not the author
- Owner sign-off: not a trades course. The home activities were [approved by Ryan](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/233#issuecomment-8168617996) with the [safety list for the home activities](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/232#issuecomment-8168594059)

## Points

- [x] Every fact was found in its cited source, and every link opens. Read through a tool that sums up pages
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. K-ESS2-1, 1-ESS1-1 and 2-ESS2-2
- [x] Reading level, text length and new words fit the age band. Grade 0.0 by Flesch-Kincaid, at most two new words in a lesson
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. The labs have no hazards. [Ryan approved](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/233#issuecomment-8168617996) the [safety list for the home activities](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/232#issuecomment-8168594059). "Wear sunscreen or a hat" was added as Ryan chose, and nothing else on the list changed
- [x] Assessment items cover every skill at three difficulties, and none gives away another
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner. Wrong moves were tried in every lab
- [x] The whole course was finished in 3D. The study model `wall-thermometer` has its own [review](models/wall-thermometer.md)
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

| Place | What was wrong | Level | Fixed in |
| --- | --- | --- | --- |
| `sky-and-weather-check`, `a-therm-task` | A learner who did just what the goal says got "Partly right", because two steps in a row set the same control | Stops release | [#849](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/849) |
| Lesson `land-and-water-on-a-map`, step `map` | It cited National Geographic, whose terms bar use with AI ([#701](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/701)). The reviewer did not open the page | Fix first | [#849](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/849) |

The [first review](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/233#issuecomment-8168586322) has the details. After the fixes, the task, and lessons `the-sun-in-the-sky` and `land-and-water-on-a-map` were played again in flat view and in 3D.

## Not checked

- Sources were read through a tool that sums up pages, not in a browser.
- No teacher has read the course.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).

## Later changes

None.
