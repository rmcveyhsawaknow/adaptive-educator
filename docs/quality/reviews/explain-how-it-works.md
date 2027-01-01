# Review of Explain how it works

- Verdict: passed
- Fingerprint: ce06b2ca86b4d928
- Reviewed: 2027-01-01
- Reviewer: [Improvements and quality team](https://claude.ai/code/session_012bX6k4vJF9875LQ2vSroma). Not the author
- Owner sign-off: not needed. This is not a trades course

## Points

- [x] Every fact was found in its cited source, and every link opens. Both pages of the Park Service on the dam, the page of the Antiquarian Horological Society and the glossary of clock parts were compared with the text. Examples that are made up say so
- [x] Every answer, wrong option, number and lab range was worked out again. The years of the dam, the count of sentences and the gears of the clock were worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. The codes in `course.json`. Writing whole texts is checked by a helper in three lessons
- [x] Reading level, text length and new words fit the age band. `npm run content:lint` has no warning about the reading level
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. Nothing in the course asks the learner to do something dangerous. The task on a process tells the learner to keep away from hot, sharp and electric things
- [x] Assessment items cover every skill at three difficulties, and none gives away another. Nineteen tasks on order, figures, exact words, style and drafts
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner
- [x] The whole course was finished in 3D
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

| Place                                                         | What was wrong                                                                                                                       | Level     | Fixed in                                                                  |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | --------- | ------------------------------------------------------------------------- |
| Lessons "Links and a calm voice" and "The first and the last" | The text said that the dam had been well built at first. The cited page says that damage during the building was a part of the cause | Fix first | [#1804](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1804) |
| Lesson "Start from the reader", `kinds-match`                 | The page counts 1862 as the second failure, not the first                                                                            | Fix first | [#1804](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1804) |
| Lesson "Exact words, good pictures"                           | The names of two clock parts stood on no cited page                                                                                  | Fix first | [#1804](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1804) |
| Lesson "Links and a calm voice", `voice-match`                | "No law held the club to account" was more than the page says                                                                        | Fix first | [#1804](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1804) |
| The three helper lessons                                      | Too little time, and the helper ticked things that the learner was not asked for                                                     | Fix first | [#1804](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1804) |

## Not checked

- No helper has tried the three helper lessons yet.
- No teacher has read the course.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).
- 2027-01-01, [#1804](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1804), rechecked by the Quality team, not the author. The changes of the package were read. In a first round, one step said that nothing is taken apart and then spoke of opening things; its first sentence was mended, and the caution stayed word for word. Every change was read, each new fact, number and answer was checked, and the changed lessons, labs and tests were played.
- 2027-01-01, [#1804](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1804), rechecked by the Quality team, not the author. Smaller points of the fourth evaluation. A test question now gives a find that really proves the cause, an answer counts only the sentence that the example mends, and a writing task says what its hour covers. Every change was read and checked, and the changed lessons, labs and tests were played.
