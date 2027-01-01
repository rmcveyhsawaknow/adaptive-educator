# Review of Meet the computer

- Verdict: passed
- Fingerprint: 58e716c17c8727e2
- Reviewed: 2026-12-31
- Reviewer: [Kindergarten to grade 2 review](https://claude.ai/code/session_012bX6k4rubvXbxfEUTfE23z). Not the author
- Owner sign-off: not a trades course. Ryan approved the [safety sentences of the four computing courses](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1684#issuecomment-8264782922) on 2026-12-31 on a decision card in the project thread, noted in the comments of that issue. The review compared them word for word with the course, and none was changed

## Points

- [x] Every fact was found in its cited source, and every link opens. Some sources were read through a tool that sums up pages
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. 1A-CS-01, 1A-CS-02, 1A-CS-03 and 1A-DA-05 of the CSTA standards, and the targets find-keyboard-keys and name-common-software. The standards were read in the list that Washington State publishes, the targets in this repository
- [x] Reading level, text length and new words fit the age band. Grade 0.4 by Flesch-Kincaid, at most two new words in a lesson
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. The one sentence, that a grown-up fixes plugs and cables, was approved by the owner
- [x] Assessment items cover every skill at three difficulties, and none gives away another. The check has a floor for each skill
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner. Wrong moves were tried in the labs, also after a step was done
- [x] The whole course was finished in 3D. The laptop is a study model that the learner stops and opens
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

| Place                                    | What was wrong                                                                                  | Level     | Fixed in                                                                |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------- | --------- | ----------------------------------------------------------------------- |
| `meet-the-computer-check#t-program-card` | Asked the same as a check, and after the first fix the same as an example, with the same answer | Fix first | [#1702](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1702) |
| `what-comes-out#power`                   | Cited a source that says nothing about power                                                    | Fix first | [#1702](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1702) |
| `fits-you.svg`                           | A white word was taller than its black bar and hard to read                                     | Fix first | [#1702](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1702) |

## Not checked

- The helper task was read on a phone screen. No helper has tried it with a child yet.
- The read-aloud voice was not listened to.
- No teacher has read the course.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).

## Later changes

- 2026-12-31: changed in [#1746](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1746) after the evaluation of the four courses. All learners now find a letter key and a number key and make a capital, and the test asks for a letter and a number. The word data has a check and a test question. The lab `follow-the-letter` no longer says that the laptop is at a later step when no step was picked, the hints of `a-place-for-files` name what is there, and `what-is-wrong` says that an arrow that stands still can be a program that hangs. Every change was read, every answer was worked out again, and every new picture was looked at. The changed lessons, labs and tests, apart from the lesson for a helper, were played in 3D and in flat view with the keyboard on a desktop. No safety sentence is new or changed.
