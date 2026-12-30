# Review of Build it together

- Verdict: passed
- Fingerprint: b77be9d0aba94fcc
- Reviewed: 2026-12-29
- Reviewer: [Grades 6 to 8 review team](https://claude.ai/code/session_012bX6k8tCbuAB5SoSeFwKKd). Not the author
- Owner sign-off: not needed. This is not a trades course

## Points

- [x] Every fact was found in its cited source, and every link opens. Read through a tool that sums up pages. All 20 pages were read
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. CSTA codes for grades 6 to 8. Codes only, checked against the code lists. The texts of the standards are not in the repository
- [x] Reading level, text length and new words fit the age band. Grade 1 to 4 by Flesch-Kincaid. The limit is 6 to 8
- [x] People, places, jobs and examples are fair and varied, taken together. Older people, people with low vision and people with little money are users with a say
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. The course names no hazards. Its rooms hold cards, charts and models
- [x] Assessment items cover every skill at three difficulties, and none gives away another. 5 or 6 questions for each of the 5 skills
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner
- [x] The whole course was finished in 3D
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own, and each was looked at

## Found and fixed

| Place                                                          | What was wrong                                                                                                                                                                                                                                                                                    | Level     | Fixed in                                                                |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ----------------------------------------------------------------------- |
| Lab `repair-the-robot`, step `set-slope` and the step after it | Learners must set the slope and the start of a line. The lessons only show a finished line, “slope” is never explained, and no skill on lines or scatter plots is a prerequisite. A short example in the lesson on dots and guesses, or `math.data.scatter-plots` as a prerequisite, would fix it | Fix first | [#1322](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1322) |

One point can wait:

- The right answer is the longest one in 21 of 60 questions of the lessons, a little more than a third.

## Not checked

- Sources were read through a tool that sums up pages, because the review session could not open the sites directly.
- The learner writes own texts in the lessons, but the app cannot read or score them.
- No teacher or programmer has read the course.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).

## Later changes

- 2026-12-29, [#1322](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1322), rechecked by the [grades 6 to 8 review team](https://claude.ai/code/session_012bX6k8tCbuAB5SoSeFwKKd): a new step in “From dots to a guess” explains the start and the slope of a line, and how to see whether a line fits. Its numbers were worked out again and agree with its graph. The lab, the lessons and the check were played in 3D and flat.
- 2026-12-29, [#1364](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1364), rechecked by the [grades 6 to 8 review team](https://claude.ai/code/session_012bX6k8tCbuAB5SoSeFwKKd): step `get-box` of the lab asks for one exact program, with the picking up inside _if gem_, and the goal says so. In code, a program whose way to D3 depends on the box and a program that picks up without asking were refused, and a program that was changed after the last look opened the step again. The other steps can be done with the fewer blocks. The lab, the lessons and the check were played in 3D and flat.
