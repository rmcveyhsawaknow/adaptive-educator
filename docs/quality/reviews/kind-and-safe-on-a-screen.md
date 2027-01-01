# Review of Kind and safe on a screen

- Verdict: passed
- Fingerprint: 79d6e456e2634e96
- Reviewed: 2027-01-01
- Reviewer: [Kindergarten to grade 2 review](https://claude.ai/code/session_012bX6k4rubvXbxfEUTfE23z). Not the author
- Owner sign-off: not a trades course. Ryan approved the [safety sentences of the four computing courses](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1684#issuecomment-8264782922) on 2026-12-31 on a decision card in the project thread, noted in the comments of that issue. The review compared them word for word with the course, and none was changed. Ryan also approved the [three new sentences](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1684#issuecomment-8267878420) on 2026-12-31 on a decision card in the project thread. They were compared word for word, too. Ryan also approved the [changed question](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1684#issuecomment-8278960266) on 2027-01-01

## Points

- [x] Every fact was found in its cited source, and every link opens. Some sources were read through a tool that sums up pages
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. 1A-NI-04 and 1A-IC-16 to 1A-IC-18 of the CSTA standards, and the ten targets in `course.json` on private information, digital identity, staying safe, reporting, cyberbullying, ways to communicate, connected devices, rules and logins. The standards were read in the list that Washington State publishes, the targets in this repository
- [x] Reading level, text length and new words fit the age band. Grade -0.1 by Flesch-Kincaid, at most two new words in a lesson
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. The eleven sentences were approved by the owner and compared word for word. That a grown-up at home or a teacher may help with a password is the author's own wording, because the poster says to share it with no one. It fits this age
- [x] Assessment items cover every skill at three difficulties, and none gives away another. The check has a floor for each skill
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner. Wrong moves were tried in the labs, also after a step was done
- [x] The whole course was finished in 3D. The course says why it has no study model
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

| Place                                      | What was wrong                                                                                          | Level     | Fixed in                                                                |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------- | --------- | ----------------------------------------------------------------------- |
| `how-messages-travel`, test                | Social media, which the target names, was missing. A text and a test pair were added                    | Fix first | [#1702](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1702) |
| `tell-a-grown-up`, test                    | No question asked for the picture that people get of you online. A check and a test question were added | Fix first | [#1702](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1702) |
| `t-find-private`, `t-after-phone`          | Repeated a check with nearly the same answer                                                            | Fix first | [#1702](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1702) |
| `tell-a-grown-up#mean`                     | The source did not say "again and again". Two pages of StopBullying.gov were added                      | Fix first | [#1702](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1702) |
| `before-and-after`                         | Had no source for how it was before                                                                     | Fix first | [#1702](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1702) |
| Lab and test task                          | Said "The your drawing" when a thing was put down in the wrong place                                    | Fix first | [#1702](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1702) |
| `private.svg`, `joined.svg`, `strange.svg` | Words ran together, or a line crossed them                                                              | Fix first | [#1702](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1702) |

## Not checked

- The helper task was read on a phone screen. No helper has tried it with a child yet.
- The read-aloud voice was not listened to.
- No teacher has read the course.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).

## Later changes

- 2026-12-31: changed in [#1746](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1746) after the evaluation of the four courses. A step said that there were no phones when a great-grandma was a kid, which stopped a release. Now it says no cell phones. The test task on logging off could be done in the wrong order and is an order question now. New are who may know a private thing, how a scanner changed the work of a clerk, the name digital identity, and reasons for a password and for telling a grown-up. The article of Smithsonian Magazine was read through a tool that sums up pages. Every change was read, every answer was worked out again, and every new picture was looked at. The changed lessons, labs and tests, apart from the lesson for a helper, were played in 3D and in flat view with the keyboard on a desktop. Two points were mended first: two test questions repeated questions of the lessons. The three new safety sentences were approved by the owner. The source of the first says only that one gives no answers to people one does not know. The rest is the wording of the author.
- 2027-01-01: changed in [#1771](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1771). The test question `t-is-bully` asks for three cases now, and `t-picture-you` says that Ida may be someone else. The change was read, and the changed part was played in 3D and in flat view with the keyboard on a desktop. The changed safety question was approved by the owner.
- 2027-01-01: changed in [#1847](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1847) after the evaluation. The test has one more question on digital identity. It was read, and the test was played in 3D and in flat view. No safety sentence is new or changed.
