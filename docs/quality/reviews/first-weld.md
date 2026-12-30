# Review of Welding

- Verdict: passed
- Fingerprint: e340e01a21b15d2d
- Reviewed: 2026-12-27
- Reviewer: [Improvements and quality team](https://claude.ai/code/session_012bX6k4vJF9875LQ2vSroma). Not the author
- Owner sign-off: https://github.com/rmcveyhsawaknow/adaptive-educator/issues/54#issuecomment-8193456556

## Points

- [x] Every fact was found in its cited source, and every link opens. Read through a tool that sums up pages. Some safety sentences are our own. The list for the owner names them
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows
- [x] Reading level, text length and new words fit the age band. About grade 1 to 2 by Flesch-Kincaid
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. Extractor off, hot plates, no helmet, and gear off with the welder on were tried, and are stopped or refused
- [x] Assessment items cover every skill at three difficulties, and none gives away another
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner
- [x] The whole course was finished in 3D. Both labs and the practical task were played again after the last fix
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

| Place                              | What was wrong                                          | Level     | Fixed in                                                                                          |
| ---------------------------------- | ------------------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------- |
| `labs/three-beads` and the task    | Welding with the extractor off was accepted             | Fix first | [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/54#issuecomment-8130916028) |
| `labs/three-beads` and the task    | The learner could pick up hot plates                    | Fix first | [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/54#issuecomment-8130916028) |
| `lessons/read-the-puddle`, `watch` | No source said where to look. Now a Lincoln manual      | Fix first | [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/54#issuecomment-8130916028) |
| `lessons/set-the-machine`, `clamp` | The sentence on a loose clamp was not in its source     | Fix first | [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/54#issuecomment-8130916028) |
| The weld score                     | The room marked down the speed that the course asks for | Fix first | [#187](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/187)                             |

## Not checked

- No welder has read the course.
- Sources were read through a tool that sums up pages, because the review session could not open the sites directly.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).

## Later changes

- 2026-12-28: a study model of a MIG gun in two lessons, in the lab “Three beads” and in the test, and one industry example. The model has [its own review](models/mig-gun.md). The lessons, labs and tasks were played again in 3D and in the flat view, the new sources were opened, and the numbers of the example were worked out again. No safety sentence has changed, so the sign-off of the owner still holds.
- 2026-12-29: gaps of [#1070](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1070) were closed. What is left is named there or under “Not checked”. New text says how to treat the gas bottle and what makes small holes in a bead. Both were compared with their new sources, OSHA 1926.350, Miami University and Miller. The lab `three-beads` and the task `weld-to-plan` now end with a look that counts only when the welder is off and the last bead is good. In both, and in `ready-to-weld`, the current has to stay right. The question `check-bead-wide` has a new picture, `check-before-arc` is new, and the check has floors. The lab `three-beads` and the task were played with a spoiled last bead and with the welder on at the end, and both are noticed. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks named here were played in code, with single unsafe or undone moves before each step. They were not played again in a browser. Safety sentences and hazards changed. The owner [signed them](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/54#issuecomment-8185782773) on 2026-12-29. The rest of the safety text was [signed before](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/54#issuecomment-8132781607).
- 2026-12-29: the new safety rules of [#1119](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1119) were added. In both labs, the safety glasses have to be on and the welder has to be off at the end. In the task `weld-to-plan`, switching on the welder without the helmet or the fume extractor now decides that the test is not passed, and so does a welder that is not left off. The goal says so. In both labs, each worn item was taken off before each later step and put on again, and the labs could always be finished. Each critical hazard that the room does not stop first was tried in the task and then put right, and the test is still not passed. Tidying up after good work costs nothing. A poor bead costs only points, also when the gear comes off afterwards. A missing fire check costs only points here. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code, not again in a browser. The goal and what decides the test are safety text, so the owner has to sign them.
- 2026-12-29: points of [#1165](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1165) were fixed. The gear may go on in any order, and `three-beads` asks for a second bead that is better than the first. No glasses under the helmet is a new danger. The reason given, that the eyes are bare when the helmet is lifted, is our own. The source only asks for the glasses. In the task `weld-to-plan`, switching on the welder without glasses, helmet or fume extractor decides that the test is not passed. A late jacket, late gloves or a missing fire check cost only points. Each was played. The summary of the check gives the right number of questions. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code, not again in a browser. Safety content changed, so the owner has to sign it.
- 2026-12-29: points of [#1226](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1226) were fixed. In the task `weld-to-plan`, a good bead and the last look for smoke and sparks, with the welder off, now decide whether the test is passed. The goal says so. A second bead after the look asks for a new look. In the lab `three-beads`, a second bead that is spoiled late is noticed. The task was played in order, without each of its steps, and with each pair of neighboring steps swapped. The right way costs nothing. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code, not again in a browser. Safety content changed, so the owner has to sign it.
- 2026-12-29: one text step on how people get into this work was added to the last lesson, for [#1117](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1117). The three years, the certificate that Alberta asks for and the free choice elsewhere in Canada are in the source. Checked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only this step was read, and compared with the rest of the course. Its sources were read on this day through a tool that sums up pages, some from a copy that is a few days old. It was not looked at in a browser. It is no safety sentence, and nothing else has changed, so the sign-off of the owner still holds.
