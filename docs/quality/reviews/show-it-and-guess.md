# Review of Show it and guess what comes next

- Verdict: passed
- Fingerprint: a7cf338ac5445fcc
- Reviewed: 2027-01-01
- Reviewer: [Kindergarten to grade 2 review](https://claude.ai/code/session_012bX6k4rubvXbxfEUTfE23z). Not the author
- Owner sign-off: not a trades course. Ryan approved the [safety sentences of the four computing courses](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1684#issuecomment-8264782922) on 2026-12-31 on a decision card in the project thread, noted in the comments of that issue. The review compared them word for word with the course, and none was changed

## Points

- [x] Every fact was found in its cited source, and every link opens. Some sources were read through a tool that sums up pages
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. 1A-DA-06 and 1A-DA-07 of the CSTA standards, and the targets sort-data-into-categories, ways-to-collect-data, model-to-find-patterns, data-in-everyday-life and ai-in-daily-life. The standards were read in the list that Washington State publishes, the targets in this repository
- [x] Reading level, text length and new words fit the age band. Grade -0.4 by Flesch-Kincaid, at most two new words in a lesson
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. The one sentence, about plants and AI, was approved by the owner
- [x] Assessment items cover every skill at three difficulties, and none gives away another. The check has a floor for each skill
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner. Wrong moves were tried in the labs, also after a step was done
- [x] The whole course was finished in 3D. The course says why it has no study model
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

| Place                                                            | What was wrong                                                                                                            | Level     | Fixed in                                                                |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | --------- | ----------------------------------------------------------------------- |
| `machines-that-guess`, test                                      | The target asks to predict how AI will be used. Only an idea for home did. A text, a check and a test question were added | Fix first | [#1702](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1702) |
| `what-is-data`, test                                             | No question asked for data in everyday life. A check and a test question were added                                       | Fix first | [#1702](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1702) |
| `course.json`                                                    | Named patterns-in-a-problem, which the course does not teach. It moved to `steps-in-the-right-order`                      | Fix first | [#1702](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1702) |
| `t-guess-books`, `t-guess-soup`, `t-model-need`, `t-ai-examples` | Repeated a lab or a lesson with the same answer                                                                           | Fix first | [#1702](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1702) |
| `two-ways.svg`, `collect.svg`, `learn.svg`                       | Words ran together or out of their frame                                                                                  | Fix first | [#1702](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1702) |

## Not checked

- The helper task was read on a phone screen. No helper has tried it with a child yet.
- The read-aloud voice was not listened to.
- No teacher has read the course.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).

## Later changes

- 2026-12-31: changed in [#1746](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1746) after the evaluation of the four courses. The question `t-guess-why` now asks how one knows, which is what the graph can show, and the descriptions of two test pictures say what is in them. New are checks on ways to collect and keep data, on saying a pattern and on what a part of a model stands for, and test questions on each. The two new graphs and the ring of the year were looked at. Every change was read, every answer was worked out again, and every new picture was looked at. The changed lessons, labs and tests, apart from the lesson for a helper, were played in 3D and in flat view with the keyboard on a desktop. No safety sentence is new or changed.
- 2027-01-01: changed in [#1771](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1771). The description of the picture at `what-is-data#try-it` names the marks now. The change was read, and the changed part was played in 3D and in flat view with the keyboard on a desktop. No safety sentence is new or changed.
