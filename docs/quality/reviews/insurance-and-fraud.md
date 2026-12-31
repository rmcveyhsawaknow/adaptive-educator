# Review of Insurance and fraud

- Verdict: passed
- Fingerprint: 556b98181af155cf
- Reviewed: 2026-12-31
- Reviewer: [Money skills review](https://claude.ai/code/session_012bX6k6hFErTq93MFn3LmED). Not the author
- Owner sign-off: not a trades course. Ryan approved the [safety sentences](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1674#issuecomment-8267340641) on 2026-12-31 on a decision card in the project thread

## Points

- [x] Every fact was found in its cited source, and every link opens. Law and tax statements were compared with the law, the rule or the agency itself
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. National Standards for Personal Financial Education, 2021: RM.12-1 to 12-12 and SP.12-8. They are named by code only
- [x] Reading level, text length and new words fit the age band. Grade 1.8 to 4.0 by Flesch-Kincaid, so easy for grades 9 to 12
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. The one safety sentence, to stop and call 911 after a crash, was compared with both sources and approved by the owner
- [x] Assessment items cover every skill at three difficulties, and none gives away another
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner. Every lab piece was tried on every wrong place
- [x] The whole course was finished in 3D. The labs, tests and helper task were played again after the corrections
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`. All of it was played again after the corrections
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
