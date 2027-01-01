# Review of Any triangle, any angle

- Verdict: passed
- Fingerprint: 2f414c3791366ff2
- Reviewed: 2027-01-01
- Reviewer: [Improvements and quality team](https://claude.ai/code/session_012bX6k4vJF9875LQ2vSroma). Not the author
- Owner sign-off: not needed. This is not a trades course

## Points

- [x] Every fact was found in its cited source, and every link opens. The pages were opened directly and searched. Examples with made-up numbers say so
- [x] Every answer, wrong option, number and lab range was worked out again. The derivations of the area, the law of sines, the law of cosines and the sum formulas were followed line by line
- [x] Every standard named is taught and tested, and quoted only where its license allows. HSG.SRT.D.9 to D.11, HSF.TF.A.3, A.4, B.6, B.7 and C.9
- [x] Reading level, text length and new words fit the age band. `npm run content:lint` has no warning about the reading level
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. The course has no hazards
- [x] Assessment items cover every skill at three difficulties, and none gives away another. 6 to 9 questions for each of the 3 skills
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner
- [x] The whole course was finished in 3D
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

| Place                                | What was wrong                                                                              | Level     | Fixed in                                                                  |
| ------------------------------------ | ------------------------------------------------------------------------------------------- | --------- | ------------------------------------------------------------------------- |
| Lesson "Which law fits", `land`      | An expected wrong answer had the wrong number (97 and not 68), so its reply was never shown | Fix first | [#1768](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1768) |
| Test, `t-long`                       | It gave away the answer to `t-first`. It has another wheel now                              | Fix first | [#1768](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1768) |
| Lesson "Add two angles", `replace-t` | A wrong option could be read as right                                                       | Fix first | [#1768](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1768) |

## Not checked

- No teacher has read the course.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).
- 2027-01-01, [#1768](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1768), rechecked by the Quality team, not the author. After the state evaluation (#1556), there is a second test, `triangles-check`, proofs are put in order, and right triangles, the tangent in the mirror and values from a calculator are practiced. Each proof has only one right order. Every change was read, every new number, answer and reply to a wrong answer was worked out again, the new pictures were looked at, and every changed lesson, lab and test was played.
- 2027-01-01, [#1556](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1556), rechecked by the Quality team, not the author. The test has a new task, `t-sine-proof`: the sine of a difference follows from the cosine of a sum. Every change was read, each number was worked out again, and every changed lesson, lab and test was played.
