# Review of Find the fault

- Verdict: passed
- Fingerprint: 8139185fb9586588
- Reviewed: 2026-12-28
- Reviewer: [Improvements and quality team](https://claude.ai/code/session_012bX6k4vJF9875LQ2vSroma). Not the author
- Owner sign-off: https://github.com/rmcveyhsawaknow/adaptive-educator/issues/316#issuecomment-8193459323

## Points

- [x] Every fact was found in its cited source, and every link opens. Read through a tool that sums up pages. A few right facts go beyond their source. They are named in the [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/316#issuecomment-8166683269)
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. RST.9-10.3
- [x] Reading level, text length and new words fit the age band. Grade 0.8 to 2.2 by Flesch-Kincaid
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. Brushing the battery with the key on, without glasses or without gloves was tried, and is stopped
- [x] Assessment items cover every skill at three difficulties, and none gives away another. Three to eight questions for each of the three skills, with two tasks
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner
- [x] The whole course was finished in 3D
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

Nothing had to be fixed before release. The points that can wait are in the [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/316#issuecomment-8166683269).

The owner signed the [main safety list](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/316#issuecomment-8166438176) first, and then the sentence that this review added.

## Not checked

- Sources were read through a tool that sums up pages, because the review session could not open the sites directly.
- No mechanic, electrician or building inspector has read the course.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).

## Later changes

- 2026-12-29: the gaps of [#1069](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1069) and [#1070](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1070) were closed. In the lab `it-only-clicks` and the task `check-start-task`, safety glasses now come before the first measurement, and new hazards stop each measurement, the key and the repair without them. The task also stops work on the battery with the key on. The goal of the lab no longer names the tool. It says in which order cables come off, and why the battery shows less after the repair. The check has floors for codes and dangers. The last step of the task `check-order` and two texts on what comes next were corrected. The lab and the task were played. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks named here were played in code, with single unsafe or undone moves before each step. They were not played again in a browser. Safety sentences and hazards changed. The owner [signed them](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/316#issuecomment-8185778411) on 2026-12-29. The rest of the safety text was [signed before](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/316#issuecomment-8167490653).
- 2026-12-29: the new safety rules of [#1119](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1119) were added. In `it-only-clicks`, the safety glasses have to be on and the key has to be off at the end. In the task `check-start-task`, turning the key, measuring or mending without glasses, and work on the battery with the key on, now decide that the test is not passed. The goal says so. In the lab, each worn item was taken off before each later step and put on again, and the lab could always be finished. Each critical hazard that the room does not stop first was tried in the task and then put right, and the test is still not passed. Tidying up after good work costs nothing. Mending first, before the key was ever turned, is no danger and is not stopped. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code, not again in a browser. The goal and what decides the test are safety text, so the owner has to sign them.
- 2026-12-29: points of [#1165](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1165) were fixed. In the task `check-start-task`, the fault has to be mended to pass, and the goal says so. The goal also says to run the starter of a real car for 10 seconds at most. Played: the task without the repair is not passed. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code, not again in a browser. Safety content changed, so the owner has to sign it.
- 2026-12-29: points of [#1226](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1226) were fixed. The task `check-start-task` now ends with the key off, and the goal says so. Leaving the key on costs points and does not decide. The task was played in order, without each of its steps, and with each pair of neighboring steps swapped. The right way costs nothing. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code, not again in a browser. Safety content changed, so the owner has to sign it.
- 2026-12-29: one text step on how people get into this work was added to the last lesson, for [#1117](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1117). The licenses of Oregon and the test for car inspectors in Maine are in the sources. The one on Maine is an article from 2019. That one can start at school or on the job goes beyond them, and is common knowledge. Checked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only this step was read, and compared with the rest of the course. Its sources were read on this day through a tool that sums up pages, some from a copy that is a few days old. It was not looked at in a browser. It is no safety sentence, and nothing else has changed, so the sign-off of the owner still holds.
