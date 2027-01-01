# Review of Powers, matrices and orbits

- Verdict: passed
- Fingerprint: 33151d43e2cc43cd
- Reviewed: 2027-01-01
- Reviewer: [Improvements and quality team](https://claude.ai/code/session_012bX6k4vJF9875LQ2vSroma). Not the author
- Owner sign-off: not needed. This is not a trades course

## Points

- [x] Every fact was found in its cited source, and every link opens. The pages were opened directly and searched. Examples with made-up numbers say so. The distance of the Earth and the difference between its nearest and farthest point stand on two pages of NASA
- [x] Every answer, wrong option, number and lab range was worked out again. The derivations of the ellipse and the hyperbola were followed line by line, and the inverse matrices multiplied out
- [x] Every standard named is taught and tested, and quoted only where its license allows. HSA.APR.C.4, HSA.APR.C.5, HSA.REI.C.8, HSA.REI.C.9 and HSG.GPE.A.3
- [x] Reading level, text length and new words fit the age band. `npm run content:lint` has no warning about the reading level
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. The course has no hazards
- [x] Assessment items cover every skill at three difficulties, and none gives away another. 5 to 7 questions for each of the 4 skills, and an ellipse to draw at the end
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner
- [x] The whole course was finished in 3D
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

| Place                                             | What was wrong                                                                        | Level     | Fixed in                                                                  |
| ------------------------------------------------- | ------------------------------------------------------------------------------------- | --------- | ------------------------------------------------------------------------- |
| Test, `t-prove`                                   | Two right orders                                                                      | Fix first | [#1770](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1770) |
| Test, `t-solve` and `t-det`                       | They gave away the answer to `t-inverse`                                              | Fix first | [#1770](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1770) |
| Test, `t-draw`                                    | The same ellipse as in `t-ellipse` and in a lesson. Its foci lie above each other now | Fix first | [#1770](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1770) |
| Lesson "Solve it once and for all", `solve-three` | The wrong row gave the right answer                                                   | Fix first | [#1770](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1770) |
| Lesson "Where the Sun stands", `round`            | The cited page did not hold the numbers                                               | Fix first | [#1770](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1770) |
| Lesson "A system in one line"                     | Nobody said what the two sums are                                                     | Fix first | [#1770](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1770) |

## Not checked

- No teacher has read the course.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).
- 2027-01-01, [#1770](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1770), rechecked by the Quality team, not the author. After the state evaluation (#1556), the learner finds an inverse whose determinant is not 1, solves a 3 by 3 system with a spreadsheet, and puts the derivations for ellipse and hyperbola in order. Each derivation has only one right order. Every change was read, every new number, answer and reply to a wrong answer was worked out again, the new pictures were looked at, and every changed lesson, lab and test was played.
- 2027-01-01, [#1556](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1556), rechecked by the Quality team, not the author. Two replies no longer say that a point or a line has moved when it was never placed. Every change was read, each number was worked out again, and every changed lesson, lab and test was played.
