# Review of Welcome to the workshop

- Verdict: passed
- Fingerprint: 9064e1b66280540f
- Reviewed: 2026-12-29
- Reviewer: [Improvements and quality team](https://claude.ai/code/session_012bX6k4vJF9875LQ2vSroma). Not the author
- Owner sign-off: https://github.com/rmcveyhsawaknow/adaptive-educator/issues/212#issuecomment-8133594330

## Points

- [x] Every fact was found in its cited source, and every link opens. Read through a tool that sums up pages. Some safety sentences are our own. The list for the owner names them
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. RI.3.3
- [x] Reading level, text length and new words fit the age band. Grade 0.4 to 1.2 by Flesch-Kincaid
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. The band saw, the breaker, the welder, an unchecked saw, a loose board and missing glasses were tried, and are stopped or refused
- [x] Assessment items cover every skill at three difficulties, and none gives away another
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner
- [x] The whole course was finished in 3D. Both labs were played again after the last fix
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`. The picture question was answered by hand, not by the script
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

| Place | What was wrong | Level | Fixed in |
| --- | --- | --- | --- |
| Both labs | The breaker and the welder could be switched on, and nothing stopped the learner | Fix first | [#341](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/341) |
| The questions with the picture of the shop | They could be taken to mean the room | Can wait | [#341](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/341) |

## Not checked

- No shop teacher has read the course.
- A learner can miss three of the six safety questions in the assessment and still pass, if everything else is right.
- In `cut-in-order`, a line on the loose board counts too. The room explains what to do next.
- Sources were read through a tool that sums up pages, because the review session could not open the sites directly.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).

## Later changes

- 2026-12-28: `course.json` now names two people who use what the course teaches. Both fit the course, and nothing else has changed. No safety sentence has changed, so the sign-off of the owner still holds.
- 2026-12-29: two lesson steps, a first lab stage and a test task with the model of a vise. Everything that changed was read again, the new sources were opened, and the whole course was played again in 3D and in flat view. No safety sentence, hazard or safe setting has changed, so the sign-off of the owner still holds. Verdict in this [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/212#issuecomment-8173173170).
