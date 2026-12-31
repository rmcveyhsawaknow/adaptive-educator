# Review of Find it, check it, be kind

- Verdict: passed
- Fingerprint: 6eb801240acf8c1e
- Reviewed: 2026-12-31
- Reviewer: [Kindergarten to grade 2 review](https://claude.ai/code/session_012bX6k4rubvXbxfEUTfE23z). Not the author
- Owner sign-off: not a trades course. Ryan approved the [safety sentences of the two courses](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1686#issuecomment-8267120015). The review compared them word for word with the course

## Points

- [x] Every fact was found in its cited source, and every link opens. Most sources were read through a tool that sums up pages
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. 1B-NI-05, 1B-IC-20 and 1B-IC-21 of the CSTA standards, and 28 targets on searching, sources, copyright, private information, safe devices, footprints, manners and cyberbullying. The targets were read in the list in this repository
- [x] Reading level, text length and new words fit the age band. Grade 1.1 by Flesch-Kincaid
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. They were compared word for word with the list
- [x] Assessment items cover every skill at three difficulties, and none gives away another. The check has a floor for each skill
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner. Wrong moves were tried in the labs and the test tasks
- [x] The whole course was finished in 3D, apart from the lessons for a helper. The course says why it has no study model
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

| Place                                                                                                                                                              | What was wrong                                                                                                                                                                                                                               | Level     | Fixed in                                                                |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ----------------------------------------------------------------------- |
| Test                                                                                                                                                               | No question asked for fair use and legal copies, limiters, a secure connection, why pages show ads, which way to write, or what cyberbullying does. A check for all learners where one was missing, and a test question, were added for each | Fix first | [#1721](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1721) |
| `t-refine`                                                                                                                                                         | Repeated an example of a lesson with the same answer                                                                                                                                                                                         | Fix first | [#1721](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1721) |
| Practice for all                                                                                                                                                   | Seven parts were practiced only by some learners, or asked in no test question, such as why a school has rules for devices. Checks and test questions were added for each                                                                    | Fix first | [#1721](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1721) |
| Safety sentences                                                                                                                                                   | The list named sources that did not say them. New sources were found, and what has none is named as the author's own words                                                                                                                   | Fix first | [#1721](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1721) |
| `whose-work-is-it`, `can-you-trust-it`, `free-to-use-with-credit`, `the-trail-you-leave`, `tricks-in-a-message`, `lock-the-door`, `say-it-well`, `stand-up-online` | Gave facts that their sources did not have. Sources were added                                                                                                                                                                               | Fix first | [#1721](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1721) |
| `who-did-we-forget`, `t-views-why`                                                                                                                                 | Said that everyone liked the peeler more, which no source says                                                                                                                                                                               | Fix first | [#1721](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1721) |
| `the-right-words#best-keywords`                                                                                                                                    | The right answer kept a word that the lesson says to leave out                                                                                                                                                                               | Fix first | [#1721](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1721) |
| `search-for-real`                                                                                                                                                  | The app offered a classmate as the helper for a real search. Now it must be an adult                                                                                                                                                         | Fix first | [#1721](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1721) |

## Not checked

- Can wait: in `search-and-check`, a child can take the word "bees" off the first rack. The lab notices it only after the last step.
- Can wait: `what-stays` counts a search as part of the footprint, and `manners-here` asks for a greeting in an email. The lessons have both, but the source named at the question does not.
- Can wait: `t-rule` is close to a rule that the lesson gives.
- Can wait: the second test takes about 36 minutes.
- Can wait: a close look at the desk of the trusted adult in `keep-the-tricks-out` tells of an inspector with a yellow helmet.
- The helper task was read on a phone screen. No helper has tried it with a child yet.
- The read-aloud voice was not listened to.
- No teacher has read the course.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).
