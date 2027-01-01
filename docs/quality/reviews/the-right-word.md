# Review of The right word

- Verdict: passed
- Fingerprint: fdfca5994d9065c0
- Reviewed: 2027-01-01
- Reviewer: [Improvements and quality team](https://claude.ai/code/session_012bX6k4vJF9875LQ2vSroma). Not the author
- Owner sign-off: not needed. This is not a trades course

## Points

- [x] Every fact was found in its cited source, and every link opens. The pages of the dictionaries and style guides were compared with what the steps say. Examples that are made up say so
- [x] Every answer, wrong option, number and lab range was worked out again. The words in the sample sentences were counted by machine
- [x] Every standard named is taught and tested, and quoted only where its license allows. The codes in `course.json`, from L for grades 9 to 12. Ten words of the own reading are checked by a helper in one lesson
- [x] Reading level, text length and new words fit the age band. `npm run content:lint` has no warning about the reading level
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. The course has no hazards
- [x] Assessment items cover every skill at three difficulties, and none gives away another. Twenty-one tasks on meaning, families, shades, figures, usage and sentences
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner
- [x] The whole course was finished in 3D
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

| Place                                       | What was wrong                                                                      | Level     | Fixed in                                                                  |
| ------------------------------------------- | ----------------------------------------------------------------------------------- | --------- | ------------------------------------------------------------------------- |
| Lesson "Long, long, short", `lengths`       | Two of the four word counts in the picture were wrong                               | Fix first | [#1806](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1806) |
| Lesson "Small line, big change", `spelling` | The bold letters that mark the spelling traps did not show in the app               | Fix first | [#1806](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1806) |
| Test, `t-strength`                          | Two sentences had no sure order                                                     | Fix first | [#1806](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1806) |
| Lesson "Ten words of yours"                 | Too little time, and the helper ticked something that the learner was not asked for | Fix first | [#1806](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1806) |

## Not checked

- No helper has tried the helper lessons yet.
- No teacher has read the course.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).
- 2027-01-01, [#1806](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1806), rechecked by the Quality team, not the author. A first round found four points, all mended: an answer on the word _reveal_ that the entry does not give, a capital in "Grandma" that no step taught, a gap with two readings, and a quote that was not word for word. Every change was read, each new fact, number and answer was checked, and the changed lessons, labs and tests were played.
- 2027-01-01, [#1806](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1806), rechecked by the Quality team, not the author. After the fourth evaluation. A comma question no longer has a second right line, and the press task now asks whose dinner it was, so that only the line with _its_ fits. Four small points were mended too: an explanation that did not fit all pairs, an example that skipped the method, the wording on hyphens, and the time of one lesson. Every change was read, each answer was checked again, and the changed lessons, labs and tests were played.
