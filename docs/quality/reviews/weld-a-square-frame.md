# Review of Weld a square frame

- Verdict: passed
- Fingerprint: 2484941f635b5713
- Reviewed: 2026-12-28
- Reviewer: [Improvements and quality team](https://claude.ai/code/session_012bX6k4vJF9875LQ2vSroma). Not the author
- Owner sign-off: https://github.com/rmcveyhsawaknow/adaptive-educator/issues/319#issuecomment-8193456954

## Points

- [x] Every fact was found in its cited source, and every link opens. Read through a tool that sums up pages. A few right facts go beyond their source. They are named in the [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/319#issuecomment-8168535937)
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. RST.9-10.3
- [x] Reading level, text length and new words fit the age band. Grade 1.0 to 1.8 by Flesch-Kincaid
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. Picking up steel that can be hot and switching the welder on too early were tried, and are stopped
- [x] Assessment items cover every skill at three difficulties, and none gives away another. Three or four questions for each of the six skills, with two tasks
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner
- [x] The whole course was finished in 3D
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

Nothing had to be fixed before release. The points that can wait are in the [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/319#issuecomment-8168535937).

## Not checked

- Sources were read through a tool that sums up pages, because the review session could not open the sites directly.
- No one from the trade has read the course.
- The sign-off field links the main safety list. The five points from the lab are signed off in a [second comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/319#issuecomment-8168810059).
- No industry example yet. It can wait, and belongs to a later change.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).

## Later changes

- 2026-12-29: gaps of [#1070](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1070) were closed. What is left is named there or under “Not checked”. The lab `four-corners` and the task `check-weld-task` now end with a look that counts only when the welder is off and the beads are good, and the settings have to stay right. The step `not-bigger` gives the right number, almost 80%, and shows how to work it out. The explanation of `check-sequence` was made exact. The new question `check-report-faults` has several right answers, and the check has floors. The lab and the task were played with wrong settings, without each piece of gear, and with the welder on at the end. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks named here were played in code, with single unsafe or undone moves before each step. They were not played again in a browser. Safety sentences and hazards changed. The owner [signed them](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/319#issuecomment-8185784277) on 2026-12-29. The rest of the safety text was [signed before](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/319#issuecomment-8167341114).
- 2026-12-29: the new safety rules of [#1119](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1119) were added. In `four-corners`, the safety glasses have to be on and the welder has to be off at the end. In the task `check-weld-task`, switching on the welder without a fire check, the helmet or the fume extractor now decides that the test is not passed, and so does a welder that is not left off. The goal says so. In the lab, each worn item was taken off before each later step and put on again, and the lab could always be finished. Each critical hazard that the room does not stop first was tried in the task and then put right, and the test is still not passed. Tidying up after good work costs nothing. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code, not again in a browser. The goal and what decides the test are safety text, so the owner has to sign them.
- 2026-12-29: points of [#1165](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1165) were fixed. In the task `check-weld-task`, welding the frame before a good test piece is stopped and costs points. In `four-corners`, all four beads have to be good at the end. No glasses under the helmet is a new danger. The reason given, that the eyes are bare when the helmet is lifted, is our own. The source only asks for the glasses. Switching on the welder without glasses, helmet or fume extractor decides that the test is not passed. A late jacket, late gloves, no look at the machine or a poor test piece cost only points. Each was played. The summary of the check gives the right number of questions. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code, not again in a browser. Safety content changed, so the owner has to sign it.
- 2026-12-29: points of [#1226](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1226) were fixed. In the task `check-weld-task`, good beads on both corners and the last look, with the welder off, now decide whether the test is passed. The goal says so. The two corners may be welded in either order, and both orders were played. The task was played in order, without each of its steps, and with each pair of neighboring steps swapped. The right way costs nothing. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code, not again in a browser. Safety content changed, so the owner has to sign it.
- 2026-12-29: one text step on how people get into this work was added to the last lesson, for [#1117](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1117). The age, the application, the interview and the test in Oregon are in the source. It says that not every program asks for a diploma, so “most” goes a little beyond it. This can wait. The advice for the interview is our own. Checked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only this step was read, and compared with the rest of the course. Its sources were read on this day through a tool that sums up pages, some from a copy that is a few days old. It was not looked at in a browser. It is no safety sentence, and nothing else has changed, so the sign-off of the owner still holds.
- 2026-12-29: The step on how people get into this work now says “many programs” in place of “most”, as its source allows. No safety sentence has changed, so the sign-off of the owner still holds. Rechecked by the same [review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only this edit was read.
- 2026-12-30: small points of [#1407](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1407) were fixed. The explanation of `check-weld-task` now says that corner 1 or corner 3 can come first, as the goal does. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks named here were played in code, not in a browser. No safety sentence, goal or stop has changed, so the sign-off of the owner still holds.
