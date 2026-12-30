# Review of Heating and cooling systems

- Verdict: passed
- Fingerprint: 19c4a3d4984571d3
- Reviewed: 2026-12-29
- Reviewer: [Improvements and quality team](https://claude.ai/code/session_012bX6k4vJF9875LQ2vSroma). Not the author
- Owner sign-off: https://github.com/rmcveyhsawaknow/adaptive-educator/issues/712#issuecomment-8221672656

## Points

- [x] Every fact was found in its cited source, and every link opens. Read through a tool that sums up pages. A few right facts go beyond their source. They are named in the [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/712#issuecomment-8170514842)
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. O*NET 49-9021.00
- [x] Reading level, text length and new words fit the age band. Grade 1.5 to 2.8 by Flesch-Kincaid
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. The lessons and the lab matched the safety list that the owner signed, before the changes of 2026-12-29. Taking the gauges without glasses and gloves, and opening the filter slot while the fan runs, were tried and are stopped
- [x] Assessment items cover every skill at three difficulties, and none gives away another. Six to eight questions for each skill, with two tasks
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner
- [x] The whole course was finished in 3D
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

Nothing had to be fixed before release. The points that can wait are in the [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/712#issuecomment-8170514842).

## Not checked

- Sources were read through a tool that sums up pages, because the review session could not open the sites directly.
- No heating and cooling technician has read the course.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).

## Later changes

- 2026-12-29: the gaps of [#1069](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1069) and [#1070](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1070) were closed. The lab `the-air-feels-right` and the task `check-hidden-task` now end with a look that counts only when the cut-off is off. The new step `how-full` says how to work out the limit of a recovery cylinder. It was compared with its new source, HVAC School, and its example was worked out again. Two items now say that the pounds are of this refrigerant, one question counts for another skill, and the check has floors. The lab and the task were played with the power left on, and the task with the last look skipped. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks named here were played in code, with single unsafe or undone moves before each step. They were not played again in a browser. Safety sentences and hazards changed. The owner [signed them](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/712#issuecomment-8185781573) on 2026-12-29. The rest of the safety text was [signed before](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/712#issuecomment-8168829110).
- 2026-12-29: the new safety rules of [#1119](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1119) were added. In `the-air-feels-right`, the safety glasses have to be on and the cut-off has to be off at the end. In the task `check-hidden-task`, cleaning the outdoor unit without glasses or gloves, with the power on, or before a look at it now decides that the test is not passed, and so does a unit that is left with power. The look counts only until the power is switched again. The goal says so. In the lab, each worn item was taken off before each later step and put on again, and the lab could always be finished. Each critical hazard that the room does not stop first was tried in the task and then put right, and the test is still not passed. Tidying up after good work costs nothing. The room itself refuses the gauges without glasses and gloves, so that try costs nothing. The filter slot with the fan running costs only points. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code, not again in a browser. The goal and what decides the test are safety text, so the owner has to sign them.
- 2026-12-29: points of [#1165](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1165) were fixed. In the task `check-hidden-task`, the fins have to be clean to pass, and the goal says so. Played: the task with dirty fins is not passed. Opening the filter slot while the fan runs costs only points. The summary of the check gives the right number of questions. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code, not again in a browser. Safety content changed, so the owner has to sign it.
- 2026-12-29: points of [#1226](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1226) were fixed. In the task `check-hidden-task`, the unit without power and a last look at it now decide whether the test is passed, and no longer the step of switching off. A unit that was never switched on again passes, too. The goal says so. The task was played in order, without each of its steps, and with each pair of neighboring steps swapped. The right way costs nothing. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code, not again in a browser. Safety content changed, so the owner has to sign it.
- 2026-12-30: small points of [#1407](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1407) were fixed. In the lab `the-air-feels-right`, opening the filter slot is stopped as long as the fan runs, also when the learner takes out the filter that is in. The fan counts as stopped with the thermostat at 80 °F or more, which is when the room shows it standing still. Played: the thermostat at 79, 80, 82 and 85, the filter out with the fan running, and the filter out and in with the fan stopped. The alarm comes only when the fan runs, and the lab still ends. In the task `check-hidden-task`, the same limit of 80 °F holds, and the last step says more clearly how to leave the unit. The right way gives all steps. This needs the change of [#1409](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1409) in the engine, and was played with a prototype of it. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks named here were played in code, not in a browser. What stops a learner has changed, so the owner has to sign it.
