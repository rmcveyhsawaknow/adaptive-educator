# Review of Cut, drill and join

- Verdict: passed
- Fingerprint: d03bd513ae87a582
- Reviewed: 2026-12-28
- Reviewer: [Improvements and quality team](https://claude.ai/code/session_012bX6k4vJF9875LQ2vSroma). Not the author
- Owner sign-off: https://github.com/rmcveyhsawaknow/adaptive-educator/issues/313#issuecomment-8193461038

## Points

- [x] Every fact was found in its cited source, and every link opens. Read through a tool that sums up pages. A few right facts go beyond their source. They are named in the [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/313#issuecomment-8168536498)
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. 4.MD.A.1 and RST.6-8.3
- [x] Reading level, text length and new words fit the age band. Grade 0.1 to 1.2 by Flesch-Kincaid. See the [first review](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/313#issuecomment-8164379577)
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. Band saw, breaker and welder were tried, and each is stopped
- [x] Assessment items cover every skill at three difficulties, and none gives away another, apart from one pair named under “Not checked”. Four to seven questions for each of the four skills, with two tasks
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner
- [x] The whole course was finished in 3D
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

| Place                       | What was wrong                                                | Level     | Fixed in                                                              |
| --------------------------- | ------------------------------------------------------------- | --------- | --------------------------------------------------------------------- |
| Both labs                   | the band saw, the breaker and the welder could be switched on | Fix first | [#821](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/821) |
| Lab `frame-for-a-playhouse` | a leaning frame could be finished                             | Fix first | [#821](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/821) |

## Not checked

- Sources were read through a tool that sums up pages, because the review session could not open the sites directly.
- No one from the trade has read the course.
- The page behind the source `inspect` came up empty in the reading tool, so it was not compared. What the lesson says is common practice.
- The question `check-drill-why` says that a bit can catch gloves, which helps with one option of `check-ready-drill`. It can wait.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).

## Later changes

- 2026-12-29: gaps of [#1070](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1070) were closed. What is left is named there or under “Not checked”. In `build-a-planter-box`, new hazards stop the use of a hammer that nobody checked. The boards go on the base in any order, and the feedback on a board that is too short says to start again. In `frame-for-a-playhouse`, safety glasses come first, a new hazard stops carrying studs without them, and the goal speaks of clamps and pilot holes. The task `check-a-cut` has a hazard for a saw that nobody checked. The new question `check-ready-drill` has several right answers, and the check has floors. Both labs were played in other orders, with the screws in a frame that leans, and with a board cut too short. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks named here were played in code, with single unsafe or undone moves before each step. They were not played again in a browser. Safety sentences and hazards changed. The owner [signed them](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/313#issuecomment-8185783895) on 2026-12-29. The rest of the safety text was [signed before](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/313#issuecomment-8168809756).
- 2026-12-29: the new safety rules of [#1119](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1119) were added. In `build-a-planter-box` and `frame-for-a-playhouse`, the safety glasses have to be on until the end. In the task `check-a-cut`, sawing a loose board, or switching on the band saw, the breaker or the welder, now decides that the test is not passed. The goal names them. In both labs, each worn item was taken off before each later step and put on again, and the labs could always be finished. Each critical hazard that the room does not stop first was tried in the task, then put right, and the test is still not passed. Tidying up after good work costs nothing. The goal also asks for safety glasses. Without them the room refuses the saw, so nobody saws with bare eyes, but leaving the board uncut costs only points. A board that is cut to a wrong length costs only points, too. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code, not again in a browser. The goal and what decides the test are safety text, so the owner has to sign them.
- 2026-12-29: points of [#1165](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1165) were fixed. In `build-a-planter-box`, a board may be marked before or after it goes into the vise, and the box can only be nailed when all four boards have the length of the plan. In `frame-for-a-playhouse`, a new hazard stops carrying rough studs with bare hands. Each was played, and the labs end after the mistake was put right. There is still no spare board, as named under “Not checked”. The summary of the check gives the right number of questions. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code, not again in a browser. Safety content changed, so the owner has to sign it.
- 2026-12-29: points of [#1226](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1226) were fixed. In the task `check-a-cut`, measuring a piece of the right length now decides whether the test is passed, so nobody passes without glasses and a cut. The goal says so. The finished piece may be taken out of the vise. One case is left: a learner who draws a new line after the measurement and cuts the good piece again still passes. It can wait, because nobody is in danger. The task was played in order, without each of its steps, and with each pair of neighboring steps swapped. The right way costs nothing. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code, not again in a browser. No safety sentence and no critical danger has changed, so the sign-off of the owner still holds.
- 2026-12-29: the rooms of the workshop changed for [#1178](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1178). A learner can now take a new board, so the feedback in `build-a-planter-box` and `check-a-cut` no longer says to start again. Played: an end and the back cut too short, a short board found at the corners, short boards found only at the nails, and a short cut in the task. After a new board and a right cut, the lab ends and the task is passed. A new board that is sawn loose still decides that the test is not passed. In both labs and the task, the warning at the breaker now says that the switch feeds the practice board, as the room does. Both labs and the tasks were played in order. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code, not again in a browser. Safety content changed, so the owner has to sign it.
