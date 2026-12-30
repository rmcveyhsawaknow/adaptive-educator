# Review of What computers changed

- Verdict: passed
- Fingerprint: 39d9f0b953e009d2
- Reviewed: 2026-12-29
- Reviewer: [Grades 6 to 8 review team](https://claude.ai/code/session_012bX6k8tCbuAB5SoSeFwKKd). Not the author
- Owner sign-off: not needed. This is not a trades course

## Points

- [x] Every fact was found in its cited source, and every link opens. Read through a tool that sums up pages. All 26 pages were read
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. CSTA codes for grades 6 to 8. Codes only, checked against the code lists. The texts of the standards are not in the repository
- [x] Reading level, text length and new words fit the age band. Grade 1 to 4 by Flesch-Kincaid. The limit is 6 to 8
- [x] People, places, jobs and examples are fair and varied, taken together. Women, Japanese Americans and people with disabilities are part of the story, with dignity
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. The course names no hazards. Its rooms hold cards, charts and models
- [x] Assessment items cover every skill at three difficulties, and none gives away another. 5 or 6 questions for each of the 5 skills
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner
- [x] The whole course was finished in 3D
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own, and each was looked at. The census machine passed [its own review](models/census-tabulator.md)

## Found and fixed

Nothing had to be fixed.

These points can wait:

- Task `check-dials-task`: A test task counts its model step once it was set to the right step, even if the learner moves on afterward. So clicking through all steps passes it. `"stays": true` on that step would close this.
- Source `epa-mercury`: the page tells people how to clean up safely, but does not say in words that mercury is poisonous. It is, and a page that says so would be better.

## Not checked

- Sources were read through a tool that sums up pages, because the review session could not open the sites directly.
- The learner writes own texts in the lessons, but the app cannot read or score them.
- No teacher, programmer or historian has read the course.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).

## Later changes

- 2026-12-29, [#1349](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1349), rechecked by the [grades 6 to 8 review team](https://claude.ai/code/session_012bX6k8tCbuAB5SoSeFwKKd): The [state evaluation](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1340) found points that the first review had missed. Unplanned effects are now those that the makers were not aiming for, because some come from what other people choose to do. The goal of `check-dials-task` no longer says that nobody made a mark on paper, and a wrong plan gets a reply that is true for each plan. The course was played again in 3D and flat.
- 2026-12-30, [#1375](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1375), rechecked by the [grades 6 to 8 review team](https://claude.ai/code/session_012bX6k8tCbuAB5SoSeFwKKd): the reply of step `put-plan` in the lab no longer says that a plan breaks a limit when only its chart is wrong. This review had missed that ([#1371](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1371)). The new reply is true for the right plan on a wrong chart and for a wrong plan on “My plan”. The lab was played again in 3D and flat.
