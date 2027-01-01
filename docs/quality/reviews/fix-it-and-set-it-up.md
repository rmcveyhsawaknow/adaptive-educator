# Review of Fix it and set it up

- Verdict: passed
- Fingerprint: b05c20d9eb7bd946
- Reviewed: 2027-01-01
- Reviewer: [Kindergarten to grade 2 review](https://claude.ai/code/session_012bX6k4rubvXbxfEUTfE23z). Not the author
- Owner sign-off: not a trades course. Ryan approved the [safety sentences of the course](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1687#issuecomment-8268863758) on 2027-01-01. The review compared them word for word with the course. Ryan also approved the [passages of the corrections](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1667#issuecomment-8286371260) on 2027-01-01

## Points

- [x] Every fact was looked up in its cited source, and every source was opened. Most were read through a tool that sums up pages
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. 2-CS-02 and 2-CS-03 of the CSTA standards, and the state targets of the course on devices, data, updates, files and formats. The targets were read in the list in this repository
- [x] Reading level, text length and new words fit the age band. Grade 1.8 by Flesch-Kincaid
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. The sentences on a hot or damaged battery and on updates were compared word for word with the list. That one must not touch the battery is the wording of the author
- [x] Assessment items cover every skill at three difficulties, and none gives away another. The check has a floor for each skill
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner. Wrong moves were tried in two of the three labs
- [x] The whole course was finished in 3D. The small computer that runs the pump is a study model that the learner cuts open
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

| Place                              | What was wrong                                                         | Level     | Fixed in                                                                |
| ---------------------------------- | ---------------------------------------------------------------------- | --------- | ----------------------------------------------------------------------- |
| `which-one-fits#scores`, `t-weigh` | The source named had no weights. A page on weighted matrices was added | Fix first | [#1756](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1756) |
| `which-one-fits#try-total`         | The picture beside it showed the total that the question asks for      | Fix first | [#1756](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1756) |
| `t-321`                            | A reply said that the kinds of storage were the fault. The place is    | Fix first | [#1756](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1756) |
| `find-the-fault#stop`              | Smoke was missing among the signs of a damaged battery                 | Fix first | [#1756](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1756) |

## Not checked

- Can wait: the Montana page speaks of the information processing cycle, and does not set data against information.
- The helper task was read on a phone screen. No helper has tried it with a learner yet.
- The read-aloud voice was not listened to.
- No teacher has read the course.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).

## Later changes

- 2027-01-01: changed in [#1835](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1835) after the evaluation. The labs `run-the-tank` and `the-tank-that-runs-over` could be finished with a program that lets a tank run over. The first review had missed it. Now they look at the whole program again until the end. The review set each line to wrong numbers and values after the last trial, 47 in all, and each was noticed. New are tags, rights in a shared folder, how to follow a help text, and checks and test questions for all learners. Every change was read, each new source was opened, and the changed activities were played in 3D and in flat view with the keyboard on a desktop. No safety sentence is new or changed.
- 2027-01-01: changed in [#1852](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1852) after the evaluation. New are how to make a chart from a table and a test question on updates that were skipped. In the table of scores, a must is no longer one of the wishes. In `the-tank-that-runs-over`, tank A has to fill up and stop in time. Each line of both tank labs was set to wrong numbers and values after the last trial, and each was noticed. Every change was read, and the changed activities were played in 3D and in flat view with the keyboard on a desktop. The helper task was gone through on a phone screen. The new safety passages were compared with their sources and, word for word, with the list that Ryan [approved](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1667#issuecomment-8286371260).
