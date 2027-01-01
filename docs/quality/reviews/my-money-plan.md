# Review of My money plan

- Verdict: passed
- Fingerprint: c33e792ef8f5e6e1
- Reviewed: 2027-01-01
- Reviewer: [Money skills review](https://claude.ai/code/session_012bX6k6hFErTq93MFn3LmED). Not the author
- Owner sign-off: not a trades course. Ryan approved the [new safety sentences](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1668#issuecomment-8268848181) on 2027-01-01, 00:17 UTC, on a decision card in the project thread. The sentences that he approved before are listed under “Later changes”

## Points

- [x] Every fact was found in its cited source, and every link opens. Law and tax statements were compared with the law, the rule or the agency itself
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. National Standards for Personal Financial Education, 2021: EI.4-1 to 4-7, SP.4-1 to 4-6, SV.4-1 to 4-5, IV.4-1, 4-2, CR.4-1 to 4-3 and RM.4-1 to 4-4. They are named by code only
- [x] Reading level, text length and new words fit the age band. Grade -0.9 to 1.1 by Flesch-Kincaid, which fits grades 3 to 5
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. The safety sentences are common advice and were approved by the owner. The course has no tools
- [x] Assessment items cover every skill at three difficulties, and none gives away another
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner. Every lab piece was tried on every wrong place
- [x] The whole course was finished in 3D. The whole course was played again on the version of PR 1790
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`. All of it was played again on the version of PR 1790
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

| Place                     | What was wrong                                                       | Level     | Fixed in                                                                |
| ------------------------- | -------------------------------------------------------------------- | --------- | ----------------------------------------------------------------------- |
| `a-month-in-jars`         | “Chips and candy” showed an apple and milk, and called them a want   | Fix first | [#1735](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1735) |
| Standards                 | SV.4-5 was missing, although the course teaches and asks it          | Fix first | [#1735](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1735) |
| `ready-for-bad-luck`      | Announced the next lesson under another title                        | Fix first | [#1735](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1735) |
| `lend-it-lock-it`         | Two cards were a key and a carpet, and a reply was untrue for them   | Can wait  | [#1735](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1735) |
| `who-is-pushing-you#you`  | The source says nothing about kinds of spenders                      | Can wait  | [#1735](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1735) |
| Several lessons and tests | Words that are not used this way in the US, such as “flat” and “zip” | Can wait  | [#1735](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1735) |
| `t-password`              | The right option was much longer than the others                     | Can wait  | [#1735](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1735) |

## Not checked

- Can wait: the source `passwords` says nothing about writing a password on paper.
- No teacher has read the course, and no learner has tried it yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).
- The read-aloud voice was not listened to.

## Later changes

- 2027-01-01, [#1773](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1773): corrections and new parts after the state evaluation ([#1559](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1559)). Questions with two meanings about work, saving and a lost jacket were corrected. A lesson with a helper task (`my-own-plan`) and three tests are new. Every change was read, every key and number was worked out again, every new source was opened, and every lab piece was tried on every wrong place. The points found in this recheck are in this [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1679#issuecomment-8269046407), and all are corrected. After that, the lessons and tests were played again in flat view. The safety sentences of the first version were approved by Ryan on 2026-12-31 ([comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1679#issuecomment-8267340956)) and are unchanged.
- 2027-01-01, [#1790](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1790): corrections and new parts after the second state evaluation. A swap question with two fitting places was corrected. Two tests (`shop-and-tax-check`, `bank-and-invest-check`) and several questions are new, the helper lesson is longer, and two sources were replaced. Every change was read, every new key and number was worked out, and every new source was opened. Nothing had to be corrected. No approved safety sentence changed.
