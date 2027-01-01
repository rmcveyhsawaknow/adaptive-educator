# Review of Files, words and slides

- Verdict: passed
- Fingerprint: 5fe068f18ae49cc2
- Reviewed: 2027-01-01
- Reviewer: [Kindergarten to grade 2 review](https://claude.ai/code/session_012bX6k4rubvXbxfEUTfE23z). Not the author
- Owner sign-off: not a trades course. Ryan approved the [safety sentences of the two courses](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1686#issuecomment-8267120015). The review compared them word for word with the course

## Points

- [x] Every fact was found in its cited source, and every link opens. Most sources were read through a tool that sums up pages
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. 1B-CS-02 of the CSTA standards, and 16 targets on hardware and software, bits, files, storage, documents and typing. The targets were read in the list in this repository
- [x] Reading level, text length and new words fit the age band. Grade 1.4 by Flesch-Kincaid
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

## Later changes

- 2027-01-01: changed in [#1756](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1756) after the evaluation of the two courses. A step said that a word processor cannot sort a table, which stopped a release. Now it says when a spreadsheet is quicker. New are how to make a folder, save, copy and move, the page layout, three kinds of storage and the keys of each finger, with checks for all learners, and eight test questions. `fix-the-page` has a fourth part, and says when to press Check. Every change was read, every answer was worked out again, and the new picture was looked at. The changed lessons, labs and tests, apart from the lessons for a helper, were played in 3D and in flat view with the keyboard on a desktop. The helper tasks were read on a phone screen. Three new test questions repeated new checks of the lessons, and were mended first. No safety sentence is new or changed.
- 2027-01-01: changed in [#1835](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1835) after the evaluation. New are how to cut, paste and upload, the page layout, and checks and test questions for all learners. The review had a test question that repeated a lesson, an order with two right answers and a source that did not show how to move a file corrected first. The helper task now also asks for an upload, and was read on a phone screen. Every change was read, each new source was opened, and the changed activities were played in 3D and in flat view with the keyboard on a desktop. No safety sentence is new or changed.
- 2027-01-01: changed in [#1852](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1852) after the evaluation. Corrected are the size of a text file, what _Cut_ does on some computers, and the words for hardware and for the table of letters. New is a test question on why a format and a place were chosen. Every change was read, and the changed activities were played in 3D and in flat view with the keyboard on a desktop. The helper task was gone through on a phone screen. No safety sentence is new or changed.
