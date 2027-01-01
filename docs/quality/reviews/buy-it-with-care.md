# Review of Buy it with care

- Verdict: passed
- Fingerprint: 5996572734e237e8
- Reviewed: 2027-01-01
- Reviewer: [Money skills review](https://claude.ai/code/session_012bX6k6hFErTq93MFn3LmED). Not the author
- Owner sign-off: not a trades course. Ryan approved the [new safety sentences](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1668#issuecomment-8268848181) on 2027-01-01, 00:17 UTC, on a decision card in the project thread. The sentences that he approved before are listed under “Later changes”

## Points

- [x] Every fact was found in its cited source, and every link opens. Law and tax statements were compared with the law, the rule or the agency itself
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. National Standards for Personal Financial Education, 2021: SP.8-1 to 8-4, CR.8-1 to 8-7 and RM.8-1 to 8-7. They are named by code only
- [x] Reading level, text length and new words fit the age band. Grade 0.2 to 1.8 by Flesch-Kincaid, which fits grades 6 to 8
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. The safety sentences are common advice and were approved by the owner. The course has no tools
- [x] Assessment items cover every skill at three difficulties, and none gives away another
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner. Every lab piece was tried on every wrong place
- [x] The whole course was finished in 3D. The whole course was played again on the version of PR 1790
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`. All of it was played again on the version of PR 1790
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

| Place                                        | What was wrong                                                           | Level     | Fixed in                                                                |
| -------------------------------------------- | ------------------------------------------------------------------------ | --------- | ----------------------------------------------------------------------- |
| `credit-and-risk-check#t-intro`              | A first rate for three months on a card. The rule asks for at least six  | Fix first | [#1735](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1735) |
| `what-a-loan-costs#intro`                    | Said that any late payment ends the low rate. It takes more than 60 days | Fix first | [#1735](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1735) |
| `what-your-head-does`, `keys-that-hold#many` | The sources did not cover the thinking traps and the notebook at home    | Can wait  | [#1735](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1735) |
| `who-wants-you-to-buy-it#ad-or-not`          | “an advice” is not English                                               | Can wait  | [#1735](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1735) |
| `longer-and-more-costly`                     | “Dearer” is not used this way in the US                                  | Can wait  | [#1735](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1735) |
| `verify-order`, `open-order`                 | A second order could be right                                            | Can wait  | [#1735](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1735) |
| `the-real-price`, `four-ways-with-a-risk`    | Steps needed numbers that only the goal named                            | Can wait  | [#1735](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1735) |

## Not checked

- The four thinking traps in `what-your-head-does` have no source, because none could be opened.
- No teacher has read the course, and no learner has tried it yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).
- The read-aloud voice was not listened to.

## Later changes

- 2027-01-01, [#1773](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1773): corrections and new parts after the state evaluation ([#1559](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1559)). The yearly rate of a loan is now worked out only for loans that are paid back in one sum, and the order questions have one right order. A lesson with a helper task (`my-own-month`) is new. Every change was read, every key and number was worked out again, every new source was opened, and every lab piece was tried on every wrong place. The points found in this recheck are in this [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1677#issuecomment-8269044962), and all are corrected. After that, the lessons and tests were played again in flat view. The safety sentences of the first version were approved by Ryan on 2026-12-31 ([comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1677#issuecomment-8267340802)) and are unchanged.
- 2027-01-01, [#1790](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1790): corrections and new parts after the second state evaluation. A whole budget in the lab `the-real-price` and in a test task, and several questions are new. The helper lesson now asks for a reasoned choice. Every change was read, every new key and number was worked out, and every new source was opened. The points of this recheck are in this [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1677#issuecomment-8270585107), and all are settled. No approved safety sentence changed.
