# Review of Bank accounts, bills and a plan

- Verdict: passed
- Fingerprint: d17c2818e4d2f3e7
- Reviewed: 2027-01-01
- Reviewer: [Money skills review](https://claude.ai/code/session_012bX6k6hFErTq93MFn3LmED). Not the author
- Owner sign-off: not needed. A money course without tools, body models or safety steps

## Points

- [x] Every fact was found in its cited source, and every link opens. Law and tax statements were compared with the law, the rule or the agency itself
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. National Standards for Personal Financial Education, 2021: SP.12-1, 12-9 and SV.12-1 to 12-5, 12-8, 12-9. They are named by code only
- [x] Reading level, text length and new words fit the age band. Grade 0.8 to 2.8 by Flesch-Kincaid, so easy for grades 9 to 12
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. The course has no tools and no physical hazards
- [x] Assessment items cover every skill at three difficulties, and none gives away another
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner. Every lab piece was tried on every wrong place
- [x] The whole course was finished in 3D. The whole course was played again on the version of PR 1790
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`. All of it was played again on the version of PR 1790
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

| Place                                  | What was wrong                                                    | Level             | Fixed in                                                                |
| -------------------------------------- | ----------------------------------------------------------------- | ----------------- | ----------------------------------------------------------------------- |
| All lessons and tests                  | The first letter was missing in 161 answer options                | Stops the release | [#1727](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1727) |
| `two-people-one-plan#set-now`          | Refused a right answer, $500, and asked for nothing new           | Fix first         | [#1727](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1727) |
| `plan-check#u-nominal`                 | A savings account with 10% in 1980, when a rule held them near 5% | Fix first         | [#1727](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1727) |
| `why-rates-move`, `apps-and-coins#use` | No source for the rates of 2021 and for a rule in Kenya           | Can wait          | [#1727](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1727) |
| `when-the-plan-breaks`                 | No step named a source                                            | Can wait          | [#1727](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1727) |
| `where-does-it-belong`                 | A bank was shown as a picture of a person                         | Can wait          | [#1727](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1727) |

## Not checked

- Look again each year: interest rates and the I bond rate.
- No teacher has read the course, and no learner has tried it yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).
- The read-aloud voice was not listened to.

## Later changes

- 2026-12-31, [#1755](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1755): corrections and new parts after the state evaluation ([#1465](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1465)). Stop orders by phone, the fee for overdrafts, insured savers of a failed bank and the order of comparing a statement were corrected. Two pictures and two tests are new. Every change was read, every key and number was worked out again, every new source was opened, and every lab piece was tried on every wrong place. The points found in this recheck are in this [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1673#issuecomment-8268326837), and all are corrected. After that, the lessons and tests were played again in flat view.
- 2027-01-01, [#1790](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1790): corrections and new parts after the second state evaluation. Practice and a test question on writing a whole check, and questions on records and on the goals of two people are new. Every change was read, every new key and number was worked out, and every new source was opened. Nothing had to be corrected. No approved safety sentence changed.
