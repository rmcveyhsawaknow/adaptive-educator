# Review of Insurance and fraud

- Verdict: passed
- Fingerprint: 4bfabfb56526e9b8
- Reviewed: 2027-01-01
- Reviewer: [Money skills review](https://claude.ai/code/session_012bX6k6hFErTq93MFn3LmED). Not the author
- Owner sign-off: not a trades course. Ryan approved the [new words on what to do after a crash](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1674#issuecomment-8268313756) on 2026-12-31, 23:46 UTC, on a decision card in the project thread. The sentences that he approved before are listed under “Later changes”

## Points

- [x] Every fact was found in its cited source, and every link opens. Law and tax statements were compared with the law, the rule or the agency itself
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. National Standards for Personal Financial Education, 2021: RM.12-1 to 12-12 and SP.12-8. They are named by code only
- [x] Reading level, text length and new words fit the age band. Grade 2.0 to 3.1 by Flesch-Kincaid, so easy for grades 9 to 12
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. The one safety sentence, to stop and call 911 after a crash, was compared with both sources and approved by the owner
- [x] Assessment items cover every skill at three difficulties, and none gives away another
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner. Every lab piece was tried on every wrong place
- [x] The whole course was finished in 3D. The whole course was played again on the version of PR 1790
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`. All of it was played again on the version of PR 1790
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

| Place                                     | What was wrong                                                                     | Level             | Fixed in                                                                |
| ----------------------------------------- | ---------------------------------------------------------------------------------- | ----------------- | ----------------------------------------------------------------------- |
| All lessons and tests                     | The first letter was missing in 147 answer options                                 | Stops the release | [#1727](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1727) |
| `on-the-road#claim`                       | “Help, and call the police if someone is hurt” did not name 911, and had no source | Fix first         | [#1727](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1727) |
| `do-not-click#give`                       | “never, for nobody” meant the opposite                                             | Fix first         | [#1727](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1727) |
| `a-roof-and-what-is-under-it`             | “forbids to live in a house” is not English                                        | Fix first         | [#1727](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1727) |
| `when-you-get-ill`                        | Left out that a few states charge a penalty for having no plan                     | Can wait          | [#1727](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1727) |
| `carry-it-or-pass-it-on`                  | Omar could not pay the deductible of policy B, and no reply said so                | Can wait          | [#1727](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1727) |
| `when-the-paycheck-stops#disability`      | “often about 60%” had no source                                                    | Can wait          | [#1727](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1727) |
| `agencies.svg`                            | Two words touched                                                                  | Can wait          | [#1727](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1727) |
| `carry-it-or-pass-it-on`, `who-pays-what` | Two steps needed numbers that only the goal named                                  | Can wait          | [#1735](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1735) |

## Not checked

- No insurance agent or lawyer has read it.
- No teacher has read the course, and no learner has tried it yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).
- The read-aloud voice was not listened to.

## Later changes

- 2027-01-01, [#1773](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1773): corrections and new parts after the state evaluation ([#1559](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1559)). The steps after a crash now say to get out of the way of traffic. The exceptions to the Do Not Call list, networks of health plans, the new work rule of Medicaid and the signs of fraud were corrected or added. Three tests are new. Every change was read, every key and number was worked out again, every new source was opened, and every lab piece was tried on every wrong place. The points found in this recheck are in this [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1674#issuecomment-8269044286), and all are corrected. After that, the lessons and tests were played again in flat view. The safety sentences of the first version were approved by Ryan on 2026-12-31 ([comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1674#issuecomment-8267340641)) and are unchanged.
- 2027-01-01, [#1790](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1790): corrections and new parts after the second state evaluation. The words on liability and its deductible, and the rule of the lab `carry-it-or-pass-it-on` were corrected. The copayment, the limit for all injured people and four sources are new. Every change was read, every new key and number was worked out, and every new source was opened. Nothing had to be corrected. No approved safety sentence changed.
- 2027-01-01, [#1813](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1813): corrections after the third state evaluation ([list](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1465#issuecomment-8272211273)). The rule of part 3 and the card with the cup in the lab `carry-it-or-pass-it-on` now leave one right place for each risk. Every change was read and compared with its source, and the whole course was played again in flat view, and the labs in 3D. Nothing more had to be corrected. No approved safety sentence changed.
