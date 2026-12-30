# Review of Frame a wall

- Verdict: passed
- Fingerprint: f4673e2e39fc4307
- Reviewed: 2026-12-28
- Reviewer: [Improvements and quality team](https://claude.ai/code/session_012bX6k4vJF9875LQ2vSroma). Not the author
- Owner sign-off: https://github.com/rmcveyhsawaknow/adaptive-educator/issues/317#issuecomment-8193458060

## Points

- [x] Every fact was found in its cited source, and every link opens. Read through a tool that sums up pages. A few right facts go beyond their source. They are named in the [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/317#issuecomment-8166683525)
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. RST.6-8.4, RST.9-10.3, 5.NF.A.2, 6.RP.A.3.c and 6.RP.A.3.d
- [x] Reading level, text length and new words fit the age band. Grade 0.8 to 1.5 by Flesch-Kincaid
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. Picking up the drill without glasses and using it before looking at the bit were tried, and are stopped
- [x] Assessment items cover every skill at three difficulties, and none gives away another. Three or four questions for each of the six skills, with two tasks
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner
- [x] The whole course was finished in 3D
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

| Place                                                         | What was wrong                                                                              | Level     | Fixed in                                                              |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | --------- | --------------------------------------------------------------------- |
| `lessons/what-the-wood-can-take`, `recall-hole`, `check-hole` | The page cited for the edge of a hole and for a hole beside a notch says nothing about them | Fix first | [#797](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/797) |

The points that can wait are in the [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/317#issuecomment-8166683525).

## Not checked

- Sources were read through a tool that sums up pages, because the review session could not open the sites directly.
- No carpenter or building inspector has read the course.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).

## Later changes

- 2026-12-29: gaps of [#1070](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1070) were closed. What is left is named there or under “Not checked”. In `a-wall-for-the-shed` and the task `check-frame-task`, a frame that leans or has the wrong spacing no longer counts when the screws go in. The feedback says how to take them out again, which was played. The goal of the lab speaks of nails, screws and the building code, and the step `edge` says what keeps nails away from a cable. Both were compared with their new sources. The course now names parts c and d of 6.RP.A.3, not all of it. The new question `check-which-pass` has several right answers, and the check has floors. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks named here were played in code, with single unsafe or undone moves before each step. They were not played again in a browser. Safety sentences and hazards changed. The owner [signed them](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/317#issuecomment-8185783127) on 2026-12-29. The rest of the safety text was [signed before](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/317#issuecomment-8166438704).
- 2026-12-29: the safety rule `stays` of [#1119](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1119) was added. In `a-wall-for-the-shed`, the safety glasses have to be on until the end. In the lab, each worn item was taken off before each later step and put on again, and the lab could always be finished. The test has not changed. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code, not again in a browser. No safety sentence has changed, so the sign-off of the owner still holds.
- 2026-12-29: points of [#1165](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1165) were fixed. In `a-wall-for-the-shed`, the feedback on a frame that leans or has the wrong spacing is now also right after the screws were taken out. Both were played in both orders, and the lab ends. The summary of the check gives the right number of questions. The marks of the small frame are still those named under “Not checked”. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code, not again in a browser. No safety sentence has changed, so the sign-off of the owner still holds.
- 2026-12-29: points of [#1226](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1226) were fixed. In the task `check-frame-task`, screwing the frame together when it is square and has the right spacing now decides whether the test is passed. The room keeps the drill from bare eyes, so nobody passes without glasses. The goal says so. The task was played in order, without each of its steps, and with each pair of neighboring steps swapped. The right way costs nothing. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code, not again in a browser. Safety content changed, so the owner has to sign it.
- 2026-12-29: the rooms of the workshop changed for [#1178](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1178). The room now says that the marks count from the middle of the first stud, and the goal of `a-wall-for-the-shed` says that the first panel starts there, as if the wall went on. Both agree with the numbers of the lab and the test. This closes the point about the marks. The lab and the tasks were played in order. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code, not again in a browser. Safety content changed under #1226, so the owner has to sign it. This edit changed none.
- 2026-12-29: one text step on how people get into this work was added to the last lesson, for [#1117](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1117). The age, the way in and the contractors of Oregon are in the sources. The word “framers” is not, and is common knowledge. Checked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only this step was read, and compared with the rest of the course. Its sources were read on this day through a tool that sums up pages, some from a copy that is a few days old. It was not looked at in a browser. It is no safety sentence, and nothing else has changed, so the sign-off of the owner still holds.
- 2026-12-30: points of [#1416](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1416) were fixed. The issue does not name this course, but it had the same sentence. The step on how people get into this work now says that most programs in Oregon ask for the age of 18, and not all. The page of the Oregon Bureau of Labor and Industries was opened again and says so. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The step was not looked at in a browser. No safety sentence, goal or stop has changed, so the sign-off of the owner still holds.
