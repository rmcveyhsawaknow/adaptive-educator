# Review of Lines through data, and chance

- Verdict: passed
- Fingerprint: 7c9bf1f45de558ad
- Reviewed: 2027-01-01
- Reviewer: [a Claude session](https://claude.ai/code/session_012bX6k6YMCu71wwFP5YLhLp), not a person. Not the author
- Owner sign-off: not needed, because the course has no hazard and no safety advice that a learner could copy

## Points

- [x] Every fact was found in its cited source, and every link opens. Every page was opened
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. HSS.ID.A.1, HSS.ID.A.4, HSS.ID.B.5, HSS.ID.B.6.a, HSS.ID.B.6.b, HSS.ID.B.6.c, HSS.ID.C.7, HSS.ID.C.8, HSS.CP.A.1, HSS.CP.A.2, HSS.CP.A.4, HSS.CP.B.6, HSS.CP.B.7
- [x] Reading level, text length and new words fit the age band. Grade 0.3 to 2.5 by Flesch-Kincaid
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. The course has no hazards
- [x] Assessment items cover every skill at three difficulties, and none gives away another. 4 to 7 questions for each skill
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner
- [x] The whole course was finished in 3D
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

| Place                                       | What was wrong                                                                                            | Level     | Fixed in                                                                |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------- | --------- | ----------------------------------------------------------------------- |
| Lab `the-burning-candle`, step `thick-even` | the number could be changed to a wrong value after the step was ticked, and the lab still gave full marks | Fix first | [#1301](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1301) |

## Not checked

- A script pressed the keys, not a person. In the labs, it went straight to each control instead of tabbing to it.
- In 3D, the script used the list of things and keys, not a mouse or a finger.
- No teacher has read the course.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).

## Later changes

- 2026-12-29, [#1337](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1337), rechecked by the [Claude session that reviewed the course](https://claude.ai/code/session_012bX6k6YMCu71wwFP5YLhLp), for the points of the state evaluation in [#1340](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1340). In code, each point and line of the lab was moved after every step, also the given ones, and the lab no longer ends with a wrong graph. My first review had not moved the given points. The look at the line counts only as long as the line fits, and the residuals have to stay at their hours. Four questions on the bell curve now say which shares to use. The lab was played to 100% in 3D and in flat view. The lesson “The bell curve” and the test were played again, too.
- 2026-12-30, rechecked by the [Claude session that reviewed the course](https://claude.ai/code/session_012bX6k6YMCu71wwFP5YLhLp), for a point of the second state evaluation in [#1371](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1371). The feedback on “Quadratic” in the lesson “A line or a curve?” and in the test now gives a true reason, the steps between the values, and in the lesson “How strong is the link?” the factor. Both rows of steps were worked out again: 9, 12, 9, 11 and 40, 19, 11, 5. Only these three sentences changed, so nothing was played again.
- 2026-12-30, [#1427](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1427), rechecked by the Quality team, not the author. In the lab `the-burning-candle`, cards go to a tape measure, an easel and candles. The right answers and the checks stayed the same. All new texts were read, and every loose piece was put on every wrong place in code. The lab was finished in 3D and in flat view with the keyboard on a desktop, and the pictures were looked at.
- 2026-12-31, [#1539](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1539), rechecked by the Quality team, not the author. New: pictures of data made by the learner, a bell curve, two-way tables, how strong a pattern is, ways to count, and a second test. Every number was worked out again. The review asked for a clearer question on two empty batteries, and for options of similar length. Both are done. The changed lessons, labs and tests were played with the keyboard, in 3D and in flat view on a desktop. Can wait: one reply in the test, for a slope of −1.9, seldom comes up. Every change was read, every new number, answer and reply to a wrong answer was worked out again, and the new pictures were looked at.
- 2026-12-31, [#1539](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1539), rechecked by the Quality team, not the author. New: checks on the start of a line, on independent events and on counting orders, an example with a chance from orders, and four more questions in the test, one with a picture of residuals. The reply to a look before every point is right now says “Not every point is at its place yet”. The old one said that a point had moved away, which was often not true. The changed lessons, the lab and the test were played with the keyboard, in 3D and in flat view on a desktop. Can wait: the test takes 36 minutes. Every change was read, every new number, answer and reply to a wrong answer was worked out again, and the new pictures were looked at.
- 2027-01-01, [#1539](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1539), rechecked by the Quality team, not the author. Corrected: the second test has parts now, each with a lowest share that a learner needs, so nobody passes with one part all wrong. The test task is about bean plants with likely numbers, and the replies of the lab are true before a point has been moved, too. The changed lessons, the lab and the test were played with the keyboard, in 3D and in flat view on a desktop. Every change was read, and the numbers, answers and replies in it were worked out again.
- 2027-01-01, [#1557](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1557), rechecked by the Quality team, not the author. `course.json` names one more code, HSS.ID.B.6, which the lessons teach already. Nothing else was changed. Every change was read, each new number and answer was worked out again, and the changed lessons and tests were played.
- 2027-01-01, [#1539](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1539), rechecked by the Quality team, not the author. The scatter plot is new: how a pair becomes a dot, a check, a part of the lab and a task in the test. Can wait: two points of the lab begin at the right place across. Every change was read, each new fact, number and answer was checked, and the changed lessons, labs and tests were played.
- 2027-01-01, [#1539](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1539), rechecked by the Quality team, not the author. After the fourth evaluation. The box plot task says that the look comes last. The lab names the place of each point, so that right dots under other letters are no longer refused, and two points start elsewhere. The reply on the slope now waits for −1.85, which was worked out again. Every change was read, each answer was checked again, and the changed lessons, labs and tests were played.
