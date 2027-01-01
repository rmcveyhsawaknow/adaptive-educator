# Review of Pay, taxes and a career

- Verdict: passed
- Fingerprint: 7ea0889a112ab4d6
- Reviewed: 2027-01-01
- Reviewer: [Money skills review](https://claude.ai/code/session_012bX6k6hFErTq93MFn3LmED). Not the author
- Owner sign-off: not needed. A money course without tools, body models or safety steps

## Points

- [x] Every fact was found in its cited source, and every link opens. Law and tax statements were compared with the law, the rule or the agency itself
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. National Standards for Personal Financial Education, 2021: EI.12-1 to 12-9 and 12-11. They are named by code only
- [x] Reading level, text length and new words fit the age band. Grade 1.1 to 3.3 by Flesch-Kincaid, so easy for grades 9 to 12
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. The course has no tools and no physical hazards
- [x] Assessment items cover every skill at three difficulties, and none gives away another
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner. Every lab piece was tried on every wrong place
- [x] The whole course was finished in 3D. The whole course was played again on the version of PR 1790
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`. All of it was played again on the version of PR 1790
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

| Place                                    | What was wrong                                                                             | Level             | Fixed in                                                                |
| ---------------------------------------- | ------------------------------------------------------------------------------------------ | ----------------- | ----------------------------------------------------------------------- |
| All lessons and tests                    | The first letter was missing in 159 answer options                                         | Stops the release | [#1727](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1727) |
| `first-day-first-form`, part 4           | The child credit was cut so that tax was left, although the credit was larger than the tax | Stops the release | [#1727](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1727) |
| `first-day-first-form`                   | A single parent was taxed as a single person, without a word about head of household       | Fix first         | [#1727](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1727) |
| `a-year-on-the-table`, part 1            | Photos for $1,600 had to go to “1099”, although the lesson gives $2,000 as the border      | Fix first         | [#1727](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1727) |
| `step-by-step`, `file-it`, test and labs | $16,000 was given as the deduction of 2026. It is $16,100                                  | Fix first         | [#1727](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1727) |
| `file-it#year`                           | Said that everybody who files late pays a penalty                                          | Fix first         | [#1727](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1727) |
| `who-takes-what`, hook                   | Four taxes were promised, and one was not in the table                                     | Can wait          | [#1727](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1727) |
| Source `w4`                              | The form is from 2022                                                                      | Can wait          | [#1727](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1727) |

## Not checked

- Look again each January: the deduction and tax steps, the child credit, the 1099 borders, and pay by schooling.
- Can wait: the lesson `the-whole-package` has nine new words in bold.
- Two pages of bls.gov refuse this machine. Their numbers were checked on another page of the same office.
- No teacher has read the course, and no learner has tried it yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).
- The read-aloud voice was not listened to.

## Later changes

- 2026-12-31, [#1755](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1755): corrections and new parts after the state evaluation ([#1465](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1465)). The border of $400 for own work, the four yearly payments, the payroll tax on interest and rent, and the W-4 were corrected. A lesson with a helper task (`papers-and-a-plan`) and two tests are new. Every change was read, every key and number was worked out again, every new source was opened, and every lab piece was tried on every wrong place. The points found in this recheck are in this [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1672#issuecomment-8268326179), and all are corrected. After that, the lessons and tests were played again in flat view.
- 2027-01-01, [#1790](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1790): corrections and new parts after the second state evaluation. The age rule of the earned income credit and the border of $400 in a test were corrected. The helper lesson became two, `papers-and-a-plan` and `your-own-plan`. Questions on pay in two jobs, schedules, dependents and property tax are new, and nine sources were replaced. Every change was read, every new key and number was worked out, and every new source was opened. The points of this recheck are in this [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1672#issuecomment-8271119189), and all are settled. No approved safety sentence changed.
- 2027-01-01, [#1813](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1813): corrections after the third state evaluation ([list](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1465#issuecomment-8272211273)). The words on who need not file but should, the text on dependents and a hint were corrected, and a source on own work is new. Every change was read and compared with its source, and the whole course was played again in flat view. The point of this recheck is in this [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1672#issuecomment-8272636844), and it is corrected. No approved safety sentence changed.
- 2027-01-01, [#1821](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1821): How to choose a way to file is now taught, practiced and tested, and career ladders are taught and tested. Every change was read, and each key was worked out. All lessons and tests were played again in flat view. Nothing more had to be corrected. No approved safety sentence changed.
