# Review of Pipes and water systems

- Verdict: passed
- Fingerprint: 3ac14bd3239ea55b
- Reviewed: 2026-12-29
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
- `content:lint` says that a learner can pass with no right answer about pressure in buildings or backflow. It can wait.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).

## Later changes

- 2026-12-29: points of [#1221](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1221) were fixed. In the lab `a-line-for-the-preventer`, the line has to stay joined, and the test counts only with the valve open and the lengths of the job card. In the task `check-line-task`, both smooth edges, the pressure test, the closed valve and glasses for smoothing now decide whether the test is passed. The goal says so. The room keeps the cutter from bare eyes. Played as well: the other pipe first, both cuts before the smoothing, the joints before the depth, and the drain first. None costs anything. A pipe that was never cut is noticed, and the words about it are true. A rounded answer is right in `check-fall`. The check has a floor for each of its three skills. The task was played in order, without each of its steps, and with each pair of neighboring steps swapped. The right way costs nothing. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code, not again in a browser. Safety content changed, so the owner has to sign it.
