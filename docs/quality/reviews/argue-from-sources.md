# Review of Argue from sources

- Verdict: passed
- Fingerprint: 2bc0fbb410d53943
- Reviewed: 2027-01-01
- Reviewer: [Improvements and quality team](https://claude.ai/code/session_012bX6k4vJF9875LQ2vSroma). Not the author
- Owner sign-off: not needed. This is not a trades course

## Points

- [x] Every fact was found in its cited source, and every link opens. The pages of the Park Service and the USGS were compared with every quote by machine, and the Avalon Project through a tool that reads single pages. The lake, the towns and the studies in the lab and the test are made up, and the course says so
- [x] Every answer, wrong option, number and lab range was worked out again. The fall in the number of salmon, the count of sentences and the bars of the lab were worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. The codes in `course.json`, from WHST and W for grades 9 to 12. Research and a whole argument of the own are checked by a helper in two lessons
- [x] Reading level, text length and new words fit the age band. `npm run content:lint` has no warning about the reading level
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. The course has no hazards
- [x] Assessment items cover every skill at three difficulties, and none gives away another. Eighteen tasks on questions and sources, claims, both sides, links, tone and endings
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner
- [x] The whole course was finished in 3D
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

| Place                                                  | What was wrong                                                                                                                        | Level     | Fixed in                                                                  |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- | --------- | ------------------------------------------------------------------------- |
| Lessons "Both sides at their best" and "Your own case" | The other side spoke only about 1910 and 1914. People who wanted to keep the dams when it was decided now have a voice, and an answer | Fix first | [#1803](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1803) |
| Lesson "A question you can answer", `hook`             | "The largest project of this kind in the United States" is no longer true since the dams on the Klamath came down                     | Fix first | [#1803](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1803) |
| Lesson "Weave, and name", `worked` and `own-words`     | Four words are new, not five, and a quote broke off inside a phrase                                                                   | Fix first | [#1803](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1803) |
| Lesson "What a source can carry"                       | Taking out pages with "fishing" also takes out counts of salmon                                                                       | Fix first | [#1803](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1803) |
| Lessons "Your own research" and "Your own case"        | Too little time, and the helper ticked something that the learner was not asked for                                                   | Fix first | [#1803](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1803) |

## Not checked

- The course names no cost and no amount of power for the dams, because it has no source for them.
- No helper has tried the two helper lessons yet.
- No teacher has read the course.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).
- 2027-01-01, [#1803](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1803), rechecked by the Quality team, not the author. The course was changed after the evaluation of its standards: three order questions have only one right order now, a research project over two weeks, full source lines in MLA style, the values and biases of a reader, links between sections, and the test `search-and-name-check` are new. Every change was read, each new answer was worked out again, and every changed lesson and test was played.
