# Review of Larger programs

- Verdict: passed
- Fingerprint: aec33b7111a711fd
- Reviewed: 2027-01-01
- Reviewer: [Kindergarten to grade 2 review](https://claude.ai/code/session_012bX6k4rubvXbxfEUTfE23z). Not the author
- Owner sign-off: not a trades course. Ryan approved the [safety sentences of the course](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1689#issuecomment-8278960542) on 2027-01-01. The review compared them word for word with the course. Ryan also approved the [passages of the corrections](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1667#issuecomment-8286371260) on 2027-01-01

## Points

- [x] Every fact was looked up in its cited source, and every source was opened. Most were read through a tool that sums up pages
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. 3A-AP-16, 3B-AP-13, 3B-AP-15, 3B-AP-18, 3B-AP-19 and 3B-AP-20 of the CSTA standards. The targets were read in the list in this repository
- [x] Reading level, text length and new words fit the age band. Grade 1.8 by Flesch-Kincaid
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. The two passages on installing tools and on real names were compared word for word with the list. The parts on weak points show how to close them, and give no recipe for an attack
- [x] Assessment items cover every skill at three difficulties, and none gives away another. The check has a floor for each skill
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner. Wrong moves were tried in two of the four labs
- [x] The whole course was finished in 3D. It has no physical focus point, so it has no study model
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

| Place                                                                      | What was wrong                                                             | Level     | Fixed in                                                                |
| -------------------------------------------------------------------------- | -------------------------------------------------------------------------- | --------- | ----------------------------------------------------------------------- |
| `t-returns`, `t-what-is`, `t-criteria`, `t-back`, `t-injection`, `t-steps` | Repeated a question or an example of a lesson with the same answer         | Fix first | [#1771](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1771) |
| `two-changes-one-line#conflict`, `four-people-one-release`                 | Showed `main` where Git shows `HEAD`                                       | Fix first | [#1771](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1771) |
| `tidy-code-that-works`                                                     | Put speed under refactoring, which the source rules out                    | Fix first | [#1771](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1771) |
| `do-not-trust-the-input#check`                                             | The source named did not speak of range, length or the check on the server | Fix first | [#1771](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1771) |
| `build-it-for-real#real-program`                                           | The helper ticked two points that no step asked for                        | Fix first | [#1771](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1771) |
| `hide-the-details#leak`                                                    | Dollar signs showed inside code                                            | Fix first | [#1771](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1771) |

## Not checked

- Can wait: the page on UnboundLocalError explains the error, but does not speak of returning a value instead.
- Can wait: the page on web apps does not speak of tests on real devices.
- Can wait: `t-close` has the same three pairs as the lab on the ferry.
- Can wait: the group project of 3B-AP-20 is played in a lab.
- The helper task was read on a phone screen. No helper has tried it with a learner yet.
- The read-aloud voice was not listened to.
- No teacher has read the course.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).

## Later changes

- 2027-01-01: changed in [#1847](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1847) after the evaluation. New are the lesson `build-it-together`, tasks in which learners put code in order, and a part of the lab `four-people-one-release` on small commits, in which wrong cards were tried. The review had a question that repeated the test and a helper task that did not ask for a note in the code corrected first. The new lesson repeats the two sentences that Ryan approved for `build-it-for-real`, word for word. The helper task was read on a phone screen. Every change was read, each new source was opened, and the changed activities were played in 3D and in flat view with the keyboard on a desktop. No safety sentence is new or changed.
- 2027-01-01: changed in [#1852](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1852) after the evaluation. New are the Git commands from the first commit to the merge, how to stop a program in the debugger, and a task on shorter and faster code. The commands were tried in an empty folder. The review had the name and the email for Git corrected first, since a commit failed without them. Every change was read, and the changed activities were played in 3D and in flat view with the keyboard on a desktop. The helper task was gone through on a phone screen. The new safety passages were compared with their sources and, word for word, with the list that Ryan [approved](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1667#issuecomment-8286371260).
