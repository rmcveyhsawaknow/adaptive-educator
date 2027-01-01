# Review of A home, a car, a school

- Verdict: passed
- Fingerprint: 1e23d0b379f40032
- Reviewed: 2027-01-01
- Reviewer: [Money skills review](https://claude.ai/code/session_012bX6k6hFErTq93MFn3LmED). Not the author
- Owner sign-off: not needed. A money course without tools, body models or safety steps

## Points

- [x] Every fact was found in its cited source, and every link opens. Law and tax statements were compared with the law, the rule or the agency itself
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. National Standards for Personal Financial Education, 2021: SP.12-2 to 12-7 and CR.12-3 to 12-6. They are named by code only
- [x] Reading level, text length and new words fit the age band. Grade 0.7 to 3.3 by Flesch-Kincaid, so easy for grades 9 to 12
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. The course has no tools and no physical hazards
- [x] Assessment items cover every skill at three difficulties, and none gives away another
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner. Every lab piece was tried on every wrong place
- [x] The whole course was finished in 3D. The whole course was played again on the version of PR 1790
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`. All of it was played again on the version of PR 1790
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

| Place                                                      | What was wrong                                                                                           | Level             | Fixed in                                                                |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ----------------- | ----------------------------------------------------------------------- |
| All lessons and tests                                      | The first letter was missing in 117 answer options                                                       | Stops the release | [#1727](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1727) |
| `tricks-of-the-price-tag#tricks`, `price-tricks`, `t-drip` | Showed hidden fees for tickets and hotels as if they were legal. A federal rule bars them since May 2025 | Fix first         | [#1727](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1727) |
| `what-the-price-tag-leaves-out`                            | The range for sales tax was wrong at both ends                                                           | Fix first         | [#1727](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1727) |
| `what-the-price-tag-leaves-out#total-cost`                 | A reply named the wrong mistake                                                                          | Fix first         | [#1727](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1727) |
| `a-home-and-its-loan`                                      | Used $8.40 for each $1,000, but the lesson uses $8.44                                                    | Can wait          | [#1727](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1727) |

## Not checked

- Look again each summer: the rules for student loans and aid change in July.
- No teacher has read the course, and no learner has tried it yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).
- The read-aloud voice was not listened to.

## Later changes

- 2026-12-31, [#1755](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1755): corrections and new parts after the state evaluation ([#1465](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1465)). The table on renting or buying was worked out again with rising costs and mortgage insurance, and all of its numbers are right. The rules for student loans from July 2027 were added. Two tests are new. Every change was read, every key and number was worked out again, every new source was opened, and every lab piece was tried on every wrong place. The points found in this recheck are in this [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1676#issuecomment-8268327483), and all are corrected. After that, the lessons and tests were played again in flat view.
- 2027-01-01, [#1790](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1790): corrections and new parts after the second state evaluation. The rule on unpaid interest of federal loans was corrected after 34 CFR 685.202. Two order questions were corrected, and four test questions are new or changed. Every change was read, every new key and number was worked out, and every new source was opened. Nothing had to be corrected. No approved safety sentence changed.
