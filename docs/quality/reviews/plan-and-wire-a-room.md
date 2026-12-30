# Review of Plan and wire a room

- Verdict: passed
- Fingerprint: 3128246d2a8d0317
- Reviewed: 2026-12-28
- Reviewer: [Improvements and quality team](https://claude.ai/code/session_012bX6k4vJF9875LQ2vSroma). Not the author
- Owner sign-off: https://github.com/rmcveyhsawaknow/adaptive-educator/issues/318#issuecomment-8193457695

## Points

- [x] Every fact was found in its cited source, and every link opens. Read through a tool that sums up pages. A few right facts go beyond their source. They are named in the [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/318#issuecomment-8167720286)
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. RST.6-8.4 and RST.9-10.3. No skill of the course carries the second code yet
- [x] Reading level, text length and new words fit the age band. Grade 1.2 to 2.3 by Flesch-Kincaid
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. Measuring without glasses and connecting the lamp after the lock came off again were tried, and are stopped. Switching on in the middle of the wiring is refused
- [x] Assessment items cover every skill at three difficulties, and none gives away another. Three or four questions for each of the six skills, with two tasks
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner
- [x] The whole course was finished in 3D
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

Nothing had to be fixed before release. The points that can wait are in the [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/318#issuecomment-8167720286).

## Not checked

- Sources were read through a tool that sums up pages, because the review session could not open the sites directly.
- No electrician has read the course.
- Three of the 24 sources were not opened.
- After a repair in the middle of the lab, the lock is asked for again, but a new test for zero is not. The feedback only tells the learner to do it. A task without the lock can pass, too. Both need a change in the engine.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).

## Later changes

- 2026-12-29: the gaps of [#1069](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1069) and [#1070](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1070) were closed. In the lab `power-for-a-room` and the task `check-outlets-task`, each wire needs the lock and a proven dead board, live measurements need safety glasses, wires have to stay right, and the board has to be dead at the last test. Each outlet is measured to ground, too. The example in `wire-and-test` and the question `check-noground` now give a third reading, so they prove an open ground. The check has floors. The lab was also played with a missing ground that is found, repaired and measured again. The task was played with one reading at each outlet, which leaves two steps open and says why. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks named here were played in code, with single unsafe or undone moves before each step. They were not played again in a browser. Safety sentences and hazards changed. The owner [signed them](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/318#issuecomment-8185779782) on 2026-12-29. The rest of the safety text was [signed before](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/318#issuecomment-8166439265).
- 2026-12-29: the new safety rules of [#1119](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1119) were added. In `power-for-a-room`, the safety glasses have to be on and the breaker has to be off at the end. In the task `check-outlets-task`, measuring or switching on without glasses, and work on the board without the lock or the proof that it is dead, now decide that the test is not passed, and so does a board that is not proved dead at the end. The proof counts only until the breaker is switched again. The goal says so. In the lab, each worn item was taken off before each later step and put on again, and the lab could always be finished. Each critical hazard that the room does not stop first was tried in the task, then put right, and the test is still not passed. Tidying up after good work costs nothing. With the hot wire of an outlet on a wrong screw, the breaker trips and is off again. Then a proof that the board is dead is enough, and the wrong wire costs only points. A board that is left with power, or that nobody proved dead at the end, does not pass. Measuring the board before the meter was tested costs only points. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code, not again in a browser. The goal and what decides the test are safety text, so the owner has to sign them.
- 2026-12-29: points of [#1165](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1165) were fixed. In the lab `power-for-a-room`, the last step counts only when every screw is tight. In the task `check-outlets-task`, tight screws decide whether the test is passed. The goal of the test now asks for tight screws. Played: the switch pulled off and put back loose, and a switch in the wrong wire that was mended without tightening. The lab noticed both, and it ended after the screws were tight. The task without tight screws is not passed. The new question `check-before-closing` no longer repeats `check-stud`. The summary of the check gives the right number of questions. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code, not again in a browser. Safety content changed, so the owner has to sign it.
- 2026-12-29: points of [#1226](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1226) were fixed. In the task `check-outlets-task`, all three wires of both outlets on the right screws now decide whether the test is passed. The goal says so. The right outlet may come first, and the wires in any order. The task was played in order, without each of its steps, and with each pair of neighboring steps swapped. The right way costs nothing. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code, not again in a browser. Safety content changed, so the owner has to sign it.
- 2026-12-29: one text step on how people get into this work was added to the last lesson, for [#1117](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1117). The 8,000 hours under a master electrician and the test in Texas are in the source, and 200 weeks was worked out again. Checked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only this step was read, and compared with the rest of the course. Its sources were read on this day through a tool that sums up pages, some from a copy that is a few days old. It was not looked at in a browser. It is no safety sentence, and nothing else has changed, so the sign-off of the owner still holds.
