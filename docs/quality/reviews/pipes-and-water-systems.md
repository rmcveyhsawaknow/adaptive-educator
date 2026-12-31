# Review of Pipes and water systems

- Verdict: passed
- Fingerprint: c6c808169ee52d5a
- Reviewed: 2026-12-30
- Reviewer: [Improvements and quality team](https://claude.ai/code/session_012bX6k4vJF9875LQ2vSroma). Not the author
- Owner sign-off: https://github.com/rmcveyhsawaknow/adaptive-educator/issues/713#issuecomment-8193455794

## Points

- [x] Every fact was found in its cited source, and every link opens. Read through a tool that sums up pages. A few right facts go beyond their source. They are named in the [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/713#issuecomment-8178798623)
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. O*NET 47-2152.00, because no school standard covers this level
- [x] Reading level, text length and new words fit the age band. Grade 0.5 to 2.3 by Flesch-Kincaid
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. `npm test` tries the move, and it is stopped: cutting without glasses, joining a pipe with a sharp edge, and water on before a pipe is in all the way
- [x] Assessment items cover every skill at three difficulties, and none gives away another. Six or seven questions for each of the three skills, with one practical task
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner
- [x] The whole course was finished in 3D
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

Nothing had to be fixed before release. The points that can wait are in the [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/713#issuecomment-8178798623).

## Not checked

- Sources were read through a tool that sums up pages, because the review session could not open the sites directly.
- No plumber has read the course.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).

## Later changes

- 2026-12-29: points of [#1221](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1221) were fixed. In the lab `a-line-for-the-preventer`, the line has to stay joined, and the test counts only with the valve open and the lengths of the job card. In the task `check-line-task`, both smooth edges, the pressure test, the closed valve and glasses for smoothing now decide whether the test is passed. The goal says so. The room keeps the cutter from bare eyes. Played as well: the other pipe first, both cuts before the smoothing, the joints before the depth, and the drain first. None costs anything. A pipe that was never cut is noticed, and the words about it are true. A rounded answer is right in `check-fall`. The check has a floor for each of its three skills. The task was played in order, without each of its steps, and with each pair of neighboring steps swapped. The right way costs nothing. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code, not again in a browser. Safety content changed, so the owner has to sign it.
- 2026-12-29: points of [#1294](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1294) were fixed. In the lab `a-line-for-the-preventer`, the pressure test counts only until a pipe or the coupling is changed. Played after the test: the coupling off and on, the coupling left off, a pipe pushed in less and right again, and a pipe cut to 12 inches. Each asks for a new test, and the lab ends after it, but not with the short pipe. There, the lab first asks to measure again, and names the wrong length only then. This can wait. In the task `check-line-task`, the drain has to be right at the end. The part on keeping water clean now has a floor of 0.4, so the small task alone does not reach it. The task and one question do. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code at the level independent, not again in a browser. The cited pages were not opened again. No safety sentence, hazard or critical step has changed, so the sign-off of the owner still holds.
- 2026-12-30, [#1465](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1465), rechecked by the Quality team, not the author. The lesson says that the angle for a cleanout differs from code to code. The main task counts 5 points and the floor is 0.47. A skipped task fails the test, because the pressure reading at the end is a critical step. Every change was read. The changed lesson was played in 3D and in flat view with the keyboard on a desktop, and the pictures of the new steps were looked at. In the test, only a reply, points or floors changed.
