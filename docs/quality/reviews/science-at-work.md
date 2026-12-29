# Review of Science at work

- Verdict: passed
- Fingerprint: 9626d351e377dd23
- Reviewed: 2026-12-29
- Reviewer: [Improvements and quality team](https://claude.ai/code/session_012bX6k4vJF9875LQ2vSroma). Not the author
- Owner sign-off: https://github.com/rmcveyhsawaknow/adaptive-educator/issues/609#issuecomment-8166459988

## Points

- [x] Every fact was found in its cited source, and every link opens. Read through a tool that sums up pages. A few right facts go beyond their source. They are named in the [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/609#issuecomment-8175155205)
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. O*NET 19-4031.00 and 19-4099.01, and CIP 51.3201, because no school standard covers this level
- [x] Reading level, text length and new words fit the age band. Grade 2.6 to 3.2 by Flesch-Kincaid
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. The lab stops unsafe moves. The rules match their sources and the list that the owner signed off
- [x] Assessment items cover every skill at three difficulties, and none gives away another. Four or five questions for each skill
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner
- [x] The whole course was finished in 3D
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

The test question `check-word` said that a product which burns skin can carry the word “Warning”. It never does. The question now compares two liquids that catch fire. The points that can wait are in the [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/609#issuecomment-8175155205).

## Not checked

- Sources were read through a tool that sums up pages, because the review session could not open the sites directly.
- No chemist or safety officer has read the course.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).

## Later changes

- 2026-12-29: the final test now asks for at least one right answer about each skill ([#1175](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1175)). Only the `parts` block was added. Each part names one skill of the course, and one right question reaches its floor. No question, answer or safety text changed. The test was played again in 3D and in the flat view, and it ends with a result for each part.
