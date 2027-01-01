# Review of Steps in the right order

- Verdict: passed
- Fingerprint: a0c9b450862f6724
- Reviewed: 2027-01-01
- Reviewer: [Kindergarten to grade 2 review](https://claude.ai/code/session_012bX6k4rubvXbxfEUTfE23z). Not the author
- Owner sign-off: not a trades course. Ryan approved the [safety sentences of the four computing courses](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1684#issuecomment-8264782922) on 2026-12-31 on a decision card in the project thread, noted in the comments of that issue. The review compared them word for word with the course, and none was changed

## Points

- [x] Every fact was found in its cited source, and every link opens. Some sources were read through a tool that sums up pages
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. 1A-AP-08 to 1A-AP-15 of the CSTA standards, and the targets thoughts-in-order-storyboard, leave-out-what-is-not-needed, creative-works-have-owners, credit-images-and-media and patterns-in-a-problem. The standards were read in the list that Washington State publishes, the targets in this repository
- [x] Reading level, text length and new words fit the age band. Grade -0.5 by Flesch-Kincaid, at most two new words in a lesson
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. The one sentence, that a grown-up pours the hot water, was approved by the owner
- [x] Assessment items cover every skill at three difficulties, and none gives away another. The check has a floor for each skill
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner. Wrong moves were tried in the labs, also after a step was done
- [x] The whole course was finished in 3D. The robot programs were laid block by block, also by hand with wrong blocks. The course says why it has no study model
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

| Place                                      | What was wrong                                                                                                                                    | Level     | Fixed in                                                                |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ----------------------------------------------------------------------- |
| `fix-the-robot`, step `fix-turn`           | A new block goes to the end of the program, and no text told the child to move it. A child who swapped the wrong turn for the right one got stuck | Fix first | [#1702](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1702) |
| `right-order-check#t-robot`, `#t-fix-loop` | Had the same program as a lab step and an example                                                                                                 | Fix first | [#1702](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1702) |
| `find-the-bug#sock-bug`                    | The feedback did not answer the choice                                                                                                            | Fix first | [#1702](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1702) |
| `whose-idea#own`                           | Its source did not say who may make copies. 17 U.S.C. § 106 was added                                                                             | Fix first | [#1702](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1702) |
| `draw-your-plan`                           | The helper ticked a reason that no step asked for                                                                                                 | Fix first | [#1702](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1702) |

## Not checked

- The helper task was read on a phone screen. No helper has tried it with a child yet.
- The read-aloud voice was not listened to.
- No teacher has read the course.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).

## Later changes

- 2026-12-31: changed in [#1746](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1746) after the evaluation of the four courses. The test question `t-story-order` had more than one right order, which stopped a release. Now it has one. The lab `codes-and-score` checks the blocks and not only the number: programs with 5, with 3 and 2, and in the wrong order were tried and held back. In `train-of-steps`, a wrong card in the basket is noticed. New are the words pattern and copyright, reasons for a choice and for credit, and three test questions on them. Every change was read, every answer was worked out again, and every new picture was looked at. The changed lessons, labs and tests, apart from the lesson for a helper, were played in 3D and in flat view with the keyboard on a desktop. No safety sentence is new or changed.
- 2027-01-01: changed in [#1771](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1771). In `codes-and-score`, the blocks of `make-five` are looked at again at the end. The change was read, and the changed part was played in 3D and in flat view with the keyboard on a desktop. No safety sentence is new or changed.
- 2027-01-01: changed in [#1847](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1847) after the evaluation. The labs `plan-and-build` and `fix-the-robot` now notice when the program is changed after its run. A test checks it. Both labs were played in 3D and in flat view. No safety sentence is new or changed.
