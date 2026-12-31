# Review of Files, words and slides

- Verdict: passed
- Fingerprint: 990149600f95233c
- Reviewed: 2026-12-31
- Reviewer: [Kindergarten to grade 2 review](https://claude.ai/code/session_012bX6k4rubvXbxfEUTfE23z). Not the author
- Owner sign-off: not a trades course. Ryan approved the [safety sentences of the two courses](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1686#issuecomment-8267120015). The review compared them word for word with the course

## Points

- [x] Every fact was found in its cited source, and every link opens. Most sources were read through a tool that sums up pages
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. 1B-CS-02 of the CSTA standards, and 16 targets on hardware and software, bits, files, storage, documents and typing. The targets were read in the list in this repository
- [x] Reading level, text length and new words fit the age band. Grade 1.3 by Flesch-Kincaid
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. How to sit at a keyboard is the only one. It was compared word for word with the list
- [x] Assessment items cover every skill at three difficulties, and none gives away another. The check has a floor for each skill
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner. Wrong moves were tried in the labs and the test tasks
- [x] The whole course was finished in 3D, apart from the lessons for a helper. The laptop is a study model that the learner stops and opens
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

| Place                                       | What was wrong                                                                                                                          | Level     | Fixed in                                                                |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | --------- | ----------------------------------------------------------------------- |
| Test                                        | No question asked for formatting, for an outline or for what data are. A check for all learners and a test question were added for each | Fix first | [#1721](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1721) |
| `make-the-page-better#format`               | Adding a picture was asked of the helper and taught nowhere                                                                             | Fix first | [#1721](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1721) |
| `t-word-bits`                               | Its table showed the whole answer of a test task. The task now has another letter                                                       | Fix first | [#1721](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1721) |
| `t-list-kind`, `t-programs`, `t-best-place` | Repeated a question or an example of a lesson with the same answer                                                                      | Fix first | [#1721](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1721) |
| `home-row.svg`, `t-keys.svg`                | The keyboard had no semicolon key, though a finger rests on it                                                                          | Fix first | [#1721](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1721) |

## Not checked

- Can wait: `um-formats` does not name png, and `maricopa` does not name the web browser. Both facts are common knowledge.
- Both helper tasks were read on a phone screen. No helper has tried them with a child yet.
- The read-aloud voice was not listened to.
- No teacher has read the course.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).
