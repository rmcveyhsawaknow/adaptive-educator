# Review of Think like a historian

- Verdict: passed
- Fingerprint: 20788bc5e96fd90c
- Reviewed: 2026-12-29
- Reviewer: [Grades 6 to 8 review team](https://claude.ai/code/session_012bX6k8tCbuAB5SoSeFwKKd). Not the author
- Owner sign-off: not needed. This is not a trades course

## Points

- [x] Every fact was found in its cited source, and every link opens. Read through a tool that sums up pages. All pages were read
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. D2.His codes. Codes only, checked against the code lists. The texts of the standards are not in the repository
- [x] Reading level, text length and new words fit the age band. Grade 1 to 4 by Flesch-Kincaid. The limit is 6 to 8
- [x] People, places, jobs and examples are fair and varied, taken together. Settlers, the Comanche, farm women and Florence Owens Thompson have a voice
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. The course names no hazards. Its rooms hold cards, charts and models
- [x] Assessment items cover every skill at three difficulties, and none gives away another. 4 to 6 questions for each of the 5 skills
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner
- [x] The whole course was finished in 3D
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own, and each was looked at. The text and the three pictures of the museum wing on the Dust Bowl were checked, too

## Found and fixed

| Place                   | What was wrong                                                                                                                                                                     | Level         | Fixed in                                                                |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- | ----------------------------------------------------------------------- |
| Study model `disk-plow` | It has not passed [its review](models/disk-plow.md): four quotes are not on their pages word for word, and on simple devices the ground looks bare where the words say dense grass | Stops release | [#1322](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1322) |

## Not checked

- Sources were read through a tool that sums up pages, because the review session could not open the sites directly.
- The letter by Caroline Henderson was read on [another site](https://intimeandplace.org/Dust%20Bowl/Reading/hendersonletter.html), because the page cited keeps it in a PDF.
- The learner writes own texts in the lessons, but the app cannot read or score them.
- No teacher, historian or member of the Comanche Nation has read the course.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).

## Later changes

- 2026-12-29, [#1322](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1322), rechecked by the [grades 6 to 8 review team](https://claude.ai/code/session_012bX6k8tCbuAB5SoSeFwKKd): the study model passed, the page of the New York Public Library was taken out, and the page of the University of Nebraska on photography is cited in its place. It names the photo, its place and year, the argument about it and the aim of the photos. The test step of `check-save-field` looks at the model again at the end. In code, the step was changed after the last action, and no longer counted. The lab, the lessons and the check were played in 3D and flat.
- 2026-12-29, [#1364](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1364), rechecked by the [grades 6 to 8 review team](https://claude.ai/code/session_012bX6k8tCbuAB5SoSeFwKKd): the lesson on views now tells of the demand for wheat in the First World War before a question asks for it. The page of the Kansas Historical Society backs it. The drought of the 1950s is called “another severe drought” with less harm, as on the page of the National Drought Mitigation Center. The lab, the lessons and the check were played in 3D and flat.
- 2026-12-31, [#1743](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1743), rechecked by the [grades 6 to 8 review team](https://claude.ai/code/session_012bX6k8tCbuAB5SoSeFwKKd), not the author. New steps on the reader of a text and on two sources that disagree, and two new questions in the check. Every change was read, each number and answer was worked out again, and each reply was tested against its wrong answer. The changed lessons and the changed checks were played with the keyboard in 3D and in flat view, and the lessons also on a screen 390 pixels wide. No fault is left.
