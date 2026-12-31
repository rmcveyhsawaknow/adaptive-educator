# Review of Kind and safe on a screen

- Verdict: passed
- Fingerprint: def1de684bc0b52b
- Reviewed: 2026-12-31
- Reviewer: [Kindergarten to grade 2 review](https://claude.ai/code/session_012bX6k4rubvXbxfEUTfE23z). Not the author
- Owner sign-off: not a trades course. Ryan approved the [safety sentences of the four computing courses](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1684#issuecomment-8264782922) on 2026-12-31 on a decision card in the project thread, noted in the comments of that issue. The review compared them word for word with the course, and none was changed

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

- Can wait: the lab shows "log off" as a sign on the door, the test as a sign at the computer.
- The helper task was read on a phone screen. No helper has tried it with a child yet.
- The read-aloud voice was not listened to.
- No teacher has read the course.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).
