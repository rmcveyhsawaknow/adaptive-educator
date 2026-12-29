# Review of Measurement and hand tools

- Verdict: passed
- Fingerprint: f2b61d1fe4224c12
- Reviewed: 2026-12-29
- Reviewer: [Improvements and quality team](https://claude.ai/code/session_012bX6k4vJF9875LQ2vSroma). Not the author
- Owner sign-off: https://github.com/rmcveyhsawaknow/adaptive-educator/issues/53#issuecomment-8193456176

## Points

- [x] Every fact was found in its cited source, and every link opens. Read through a tool that sums up pages. Five safety statements have no source or go beyond it. The list for the owner names them
- [x] Every answer, wrong option, number and lab range was worked out again. This includes the diagonals of the leaning frame, the tape pictures and the odd board
- [x] Every standard named is taught and tested, and quoted only where its license allows. 5.NF.A.2
- [x] Reading level, text length and new words fit the age band. Grade 0.8 to 2.0 by Flesch-Kincaid. The limit is 6
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. Hammering without glasses, with an unchecked hammer or on loose work was tried in the box lab, and is stopped
- [x] Assessment items cover every skill at three difficulties, and none gives away another
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner
- [x] The whole course was finished in 3D. Both labs and the joint to nail were played again after the last fix
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

| Place                           | What was wrong                                       | Level         | Fixed in                                                                                          |
| ------------------------------- | ---------------------------------------------------- | ------------- | ------------------------------------------------------------------------------------------------- |
| `labs/build-a-box`, side 2      | The learner hammered on a frame that nothing held    | Stops release | [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/53#issuecomment-8129581890) |
| `lessons/join-it`, `hammer-how` | No source said where the fingers go. Now 4-H Alberta | Fix first     | [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/53#issuecomment-8129581890) |
| `lessons/join-it`, `three-ways` | The page cited for glue was only a summary           | Fix first     | [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/53#issuecomment-8129581890) |
| `media/tape-*.svg`              | The marks for sixteenths were too small to count     | Fix first     | [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/53#issuecomment-8129581890) |
| `labs/build-a-box`, side 1      | Hammering on the loose side was accepted             | Fix first     | [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/53#issuecomment-8130342777) |

## Not checked

- No tradesperson has read the course. Their view on gloves, the jaws of the vise and pilot holes would help most.
- A learner can miss two of the three questions on protective gear in the first assessment and still pass, with 7 of 9. A floor now asks for one of them. The second check has no floor for protective gear.
- In the joint to nail in the assessment, a blow on the side board joins the boards in the room, but it does not count. The goal names the end board.
- Sources were read through a tool that sums up pages, because the review session could not open the sites directly.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).

## Later changes

- 2026-12-28: two industry examples. Nothing else has changed. Every number was worked out again, and each was tried with the keyboard on a phone screen. No safety sentence has changed, so the sign-off of the owner still holds.
- 2026-12-29: two lesson steps, a first lab stage and a test task with the model of a screw joint. Everything that changed was read again, the new sources were opened, and the whole course was played again in 3D and in flat view. No safety sentence, hazard or safe setting has changed, so the sign-off of the owner still holds. Verdict in this [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/53#issuecomment-8173173378).
- 2026-12-29: the gaps of [#1069](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1069) and [#1070](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1070) were closed. The boards of `build-a-box` have the sizes of the plan, and the right nail line is measured from the left end. Its steps, and the task `nail-a-joint`, say that the hammer is used on the board in the vise. `sort-the-boards` has new hazards for each measurement without safety glasses, and no longer shows the odd board. The question on diagonals was made exact, and both checks have floors. Both labs and the task were played, also with the hammer on the side board, which leaves the step open and says why. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks named here were played in code, with single unsafe or undone moves before each step. They were not played again in a browser. Safety sentences and hazards changed. The owner [signed them](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/53#issuecomment-8185779356) on 2026-12-29. The rest of the safety text was [signed before](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/53#issuecomment-8132781334).
- 2026-12-29: the new safety rules of [#1119](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1119) were added. In `build-a-box` and `sort-the-boards`, the safety glasses have to be on until the end. In the task `nail-a-joint`, using a hammer that nobody checked now decides that the test is not passed. The goal says so. In both labs, each worn item was taken off before each later step and put on again, and the labs could always be finished. Each critical hazard that the room does not stop first was tried in the task and then put right, and the test is still not passed. Tidying up after good work costs nothing. The goal also asks for safety glasses. Without them the room refuses the hammer, so nobody hammers with bare eyes, but leaving the nails out costs only points. A board that can move costs only points. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code, not again in a browser. The goal and what decides the test are safety text, so the owner has to sign them.
- 2026-12-29: points of [#1165](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1165) were fixed. In the lab `build-a-box` and the task `nail-a-joint`, the hammer goes on the end board that the vise holds. In the lab, a blow on a loose end 1 or end 2 is stopped, and the lab still ends. A blow on side 1 no longer sets off an alarm, and it does not count as nailing. In the task, hammering before the vise holds the board decides that the test is not passed, and so do missing nails. The goal says so. Each was played. The summary of the check gives the right number of questions. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code, not again in a browser. Safety content changed, so the owner has to sign it.
- 2026-12-29: points of [#1226](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1226) were fixed. The goal of the lab `build-a-box` now says which end comes first, which board the vise holds, and on which board the hammer is used. Someone who only follows the goal finishes without a stop, which was played. A blow on a loose side 2 is still stopped. The points about a loose side 1 and the check for square need a change in the room and are in [#1178](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1178). Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code, not again in a browser. Safety content changed, so the owner has to sign it.
- 2026-12-29: the rooms of the workshop changed for [#1178](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1178). In `build-a-box`, the last joint now comes out a little crooked, and the goal and the feedback of `check-square` tell the learner to tap side 2 and check again. Played from the goal only: one tap after the measurement, two or three blows before it, a measurement before nailing, and no tap at all. A square box always ends the lab, and a crooked one never does. The room now refuses the hammer when nothing is in the vise. This closes the points about the loose side 1 and the check for square. The labs and tasks were played in order. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code, not again in a browser. Safety content changed under #1226, so the owner has to sign it. This edit changed no safety sentence.
