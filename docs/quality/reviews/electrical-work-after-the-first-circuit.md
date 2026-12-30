# Review of Electrical work after the first circuit

- Verdict: passed
- Fingerprint: 24696dd1b482ab0c
- Reviewed: 2026-12-30
- Reviewer: [Improvements and quality team](https://claude.ai/code/session_012bX6k4vJF9875LQ2vSroma). Not the author
- Owner sign-off: https://github.com/rmcveyhsawaknow/adaptive-educator/issues/710#issuecomment-8223881282

## Points

- [x] Every fact was found in its cited source, and every link opens. Read through a tool that sums up pages. A few right facts go beyond their source. They are named in the [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/710#issuecomment-8179184142)
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. O*NET 47-2111.00, because no school standard covers this level
- [x] Reading level, text length and new words fit the age band. Grade 0.6 to 2.3 by Flesch-Kincaid
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. `npm test` tries the move, and it is stopped: near live parts without glasses, and working without the lock on the breaker or on a board that nobody tested
- [x] Assessment items cover every skill at three difficulties, and none gives away another. Six or seven questions for each of the three skills, with one practical task
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner
- [x] The whole course was finished in 3D
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

Nothing had to be fixed before release. The points that can wait are in the [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/710#issuecomment-8179184142).

## Not checked

- Sources were read through a tool that sums up pages, because the review session could not open the sites directly.
- No electrician has read the course.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).

## Later changes

- 2026-12-29: points of [#1221](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1221) were fixed. In the lab `the-breaker-that-will-not-stay-on` and the task `check-fault-task`, a test of the dead board counts only until the breaker is switched. Work on a wire without a new test is stopped in every round. The outlet counts at the end only with every wire on its screw and all screws tight. In the task, work without glasses, lock or dead test decides that the test is not passed, and so does the last measurement. The goal says so. Played as well: the white wire moved while the lock was off, the white wire on green, the bare wire put right in the second round, and a measurement with the breaker off. Each is noticed, the words are true, and the lab ends after the repair. The check has a floor for each of its three skills. The task was played in order, without each of its steps, and with each pair of neighboring steps swapped. The right way costs nothing. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code, not again in a browser. Safety content changed, so the owner has to sign it.
- 2026-12-29: points of [#1294](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1294) were fixed. In the task `check-fault-task`, testing the board without the lock on the breaker is a new alarm, in both rounds. It costs one step and does not decide. Played: the test before the lock in each round, only the meter tried before the lock, the outlet measured after the trip, and the board measured at the end. It fires only for a test of the board before the lock. In the first round, it costs the step of the second one, which has the same points. This can wait. The part on the load now has a floor of 0.4, so the small task alone does not reach it. The task and one question do. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code at the level independent, not again in a browser. The cited pages were not opened again. Safety content changed, so the owner has to sign it again.
- 2026-12-30: small points of [#1407](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1407) were fixed. In the task `check-fault-task`, each test of the board needs a new test of the meter right before it. Without one, an alarm comes. It costs one step and does not decide. Work on a board that nobody tested still decides. Played: the right way, the second round without a test of the meter, the same with the test done after the alarm, the meter tried before and after the lock, and the board measured at the very end. In the second round, the alarm costs a step of the first one. This can wait. This needs the change of [#1409](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1409) in the engine, and was played with a prototype of it. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks named here were played in code, not in a browser. What stops a learner has changed, so the owner has to sign it.
- 2026-12-30: points of [#1416](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1416) were fixed. In the lab `the-breaker-that-will-not-stay-on` and the task `check-fault-task`, taking the outlet off the board without the lock on the breaker is now stopped. In the task, it decides that the test is not passed, as the goal says. The goal now also says to measure only the garage outlet once the power is back on. Played: the outlet taken off without the lock in each round and at the end, which is always stopped, and taken off and wired again with the lock on, which never is. The lab ends, and the task gives all steps. An extra test of the test outlet at the end costs nothing. A test of the board without a test of the meter in one round still costs the step of the other round, which has the same points. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks named here were played in code, not in a browser. The cited pages were not opened again. A stop or a safety sentence has changed, so the owner has to sign it.
- 2026-12-30, [#1465](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1465), rechecked by the Quality team, not the author. The second test of the meter counts only before the wiring. The main task counts 5 points and the floor is 0.47. A skipped task fails the test, because the last measurement is a critical step and needs all three wires right and the board tight. Every change was read. The changed task was played in 3D and in flat view with the keyboard on a desktop.
