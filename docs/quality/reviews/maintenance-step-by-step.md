# Review of Maintenance step by step

- Verdict: passed
- Fingerprint: 07028e2d8d2f0be5
- Reviewed: 2026-12-31
- Reviewer: [Improvements and quality team](https://claude.ai/code/session_012bX6k4vJF9875LQ2vSroma). Not the author
- Owner sign-off: https://github.com/rmcveyhsawaknow/adaptive-educator/issues/714#issuecomment-8219056366

## Points

- [x] Every fact was found in its cited source, and every link opens. Read through a tool that sums up pages. A few right facts go beyond their source. They are named in the [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/714#issuecomment-8179413579)
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. O*NET 49-9041.00 and 49-9071.00, because no school standard covers this level
- [x] Reading level, text length and new words fit the age band. Grade -2.2 to 2.9 by Flesch-Kincaid
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. `npm test` tries the move, and it is stopped: reaching into the machine without glasses, lock, try, or test
- [x] Assessment items cover every skill at three difficulties, and none gives away another. Six or seven questions for each of the three skills, with one practical task
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner
- [x] The whole course was finished in 3D
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

Nothing had to be fixed before release. The points that can wait are in the [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/714#issuecomment-8179413579).

## Not checked

- Sources were read through a tool that sums up pages, because the review session could not open the sites directly.
- No maintenance technician has read the course.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).

## Later changes

- 2026-12-29: points of [#1221](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1221) were fixed. In the task `check-bearing-task`, reaching in without the lock, the try or the test now decides that the test is not passed, and so does the bad part. The goal says so. In the lab `conveyor-four`, the glasses, the belt and its tension have to be right at the end. A rounded answer is right in `check-deflect`. The check has a floor for each of its three skills. The task was played in order, without each of its steps, and with each pair of neighboring steps swapped. The right way costs nothing. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code, not again in a browser. Safety content changed, so the owner has to sign it.
- 2026-12-29: points of [#1294](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1294) were looked at. The step “Look closely: did anything move?” is gone from the lab `conveyor-four` and the task `check-bearing-task`. The alarm “Reaching in without trying the start button” now looks at the press itself. It stays silent when start was pressed after the power was off, also when the press comes after the meter or with the panel open. It fires when nobody pressed start, or when the power was on again after the press. This needs the change of [#1298](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1298) in the engine. An answer from 0.12 to 0.13 is right in `gap-48`, and no wrong answer that is worked out falls into this range. **One point is open, so the verdict is “changes needed”:** the goal of the lab does not name the look if it is safe to work. Someone who works in the order of the goal has the new belt refused with “Something else has to be done before that”, and is not told what. The goal of the task names the look. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code at the level independent, not again in a browser. The cited pages were not opened again. Safety content changed, so the owner has to sign it again.
- 2026-12-29: The open point of the line above is fixed. The goal of the lab `conveyor-four` now names the look if it is safe to work. The lab was played in the order of its goal: the new belt goes in, no alarm comes, and it ends with score 1. The owner still has to sign the changes of [#1294](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1294). Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only these edits were read, and they were played in code at the level independent, not in a browser.
- 2026-12-30, [#1465](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1465), rechecked by the Quality team, not the author. The points of the task changed. Points and floors were counted again: the task with the model cannot fill the part of its skill alone. Every change was read. Only points and floors changed, so nothing had to be played.
- 2026-12-31, [#1465](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1465), rechecked by the Quality team, not the author. Every change was read. Only two replies in the practical task changed. Before, they were not true when an earlier step was left out, such as “still open” for something that nobody had opened. The task was handed in empty, and once without each of its steps, and the new words are true each time. It was also played the right way in 3D and in flat view with the keyboard on a desktop. No safety sentence that the owner signed changed, so the sign-off stands.
