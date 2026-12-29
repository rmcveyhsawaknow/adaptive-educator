# Review of Think like a historian

- Verdict: changes needed
- Fingerprint: 13e104a0a187022f
- Reviewed: 2026-12-29
- Reviewer: [Grades 6 to 8 review team](https://claude.ai/code/session_012bX6k8tCbuAB5SoSeFwKKd). Not the author
- Owner sign-off: not needed. This is not a trades course

## Points

- [ ] Every fact was found in its cited source, and every link opens. Read through a tool that sums up pages. All pages were read but one, see below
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

| Place                   | What was wrong                                                                                                                                                                     | Level         | Fixed in |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- | -------- |
| Study model `disk-plow` | It has not passed [its review](models/disk-plow.md): four quotes are not on their pages word for word, and on simple devices the ground looks bare where the words say dense grass | Stops release | open     |

These points can wait:

- Task `check-save-field`: A test task counts its model step once it was set to the right step, even if the learner moves on afterward. So clicking through all steps passes it. `"stays": true` on that step would close this.
- Source `nypl-rothstein`: the page did not open for the reader. A page of the [National Archives](https://www.docsteach.org/documents/document/dust-storm-farmer-sons) shows the same photo with place and date.
- Lesson text `photo`: that the photos were meant to win over the public and lawmakers was found at [JSTOR Daily](https://daily.jstor.org/the-photographers-who-captured-the-great-depression/), not at the Library of Congress page that is cited.

## Not checked

- Sources were read through a tool that sums up pages, because the review session could not open the sites directly.
- The page of the New York Public Library with the photo by Arthur Rothstein could not be read, so it is not known whether the link works for learners.
- The letter by Caroline Henderson was read on [another site](https://intimeandplace.org/Dust%20Bowl/Reading/hendersonletter.html), because the page cited keeps it in a PDF.
- The learner writes own texts in the lessons, but the app cannot read or score them.
- No teacher, historian or member of the Comanche Nation has read the course.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).

## Later changes

None yet.
