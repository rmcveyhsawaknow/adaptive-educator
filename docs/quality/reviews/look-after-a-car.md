# Review of Look after a car

- Verdict: passed
- Fingerprint: ef667ddaf7ecc950
- Reviewed: 2026-12-28
- Reviewer: [Improvements and quality team](https://claude.ai/code/session_012bX6k4vJF9875LQ2vSroma). Not the author
- Owner sign-off: https://github.com/rmcveyhsawaknow/adaptive-educator/issues/320#issuecomment-8193459741

## Points

- [x] Every fact was found in its cited source, and every link opens. Read through a tool that sums up pages. A few right facts go beyond their source. They are named in the [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/320#issuecomment-8168537509)
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. RST.9-10.3
- [x] Reading level, text length and new words fit the age band. Grade 0.9 to 1.8 by Flesch-Kincaid
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. The lab says why nuts may be tightened in the air there, and that this is wrong with a jack
- [x] Assessment items cover every skill at three difficulties, and none gives away another. Three to five questions for each of the five skills, with two tasks
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner
- [x] The whole course was finished in 3D
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

Nothing had to be fixed before release. The points that can wait are in the [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/320#issuecomment-8168537509).

## Not checked

- Sources were read through a tool that sums up pages, because the review session could not open the sites directly.
- No mechanic has read the course.
- No industry example yet. It can wait, and belongs to a later change.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).

## Later changes

- 2026-12-29: the gaps of [#1069](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1069) and [#1070](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1070) were closed. The lab `by-the-card` and the task `check-wheel-task` now end with a last round over the nuts with the torque wrench, set to the number on the card. The set number has to stay, and a new hazard stops tightening without safety glasses. The check has floors. Both were played with nuts that were loosened again, a wrong number, no glasses and a skipped last round. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks named here were played in code, with single unsafe or undone moves before each step. They were not played again in a browser. Safety sentences and hazards changed. The owner [signed them](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/320#issuecomment-8185780391) on 2026-12-29. The rest of the safety text was [signed before](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/320#issuecomment-8167803062).
- 2026-12-29: the new safety rules of [#1119](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1119) were added. In `by-the-card`, the safety glasses have to stay on, and the last round over the nuts counts only until the wheel is worked on again. In the task `check-wheel-task`, loosening the nuts before a look at how the car stands now decides that the test is not passed, and so do nuts that are not proved tight at the end. The goal says so. In the lab, each worn item was taken off before each later step and put on again, and the lab could always be finished. Each critical hazard that the room does not stop first was tried in the task and then put right, and the test is still not passed. Tidying up after good work costs nothing. The torque wrench may be turned down after the last round. Without glasses, the room refuses the wrenches, so the nuts cannot be proved tight. Tightening without the right number costs only points, because it can be put right. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code, not again in a browser. The goal and what decides the test are safety text, so the owner has to sign them.
- 2026-12-29: points of [#1165](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1165) were fixed. In `by-the-card` and the task `check-wheel-task`, the old filter has to stay in the pan. It was taken out again, which was noticed, and the lab ended after it was put back. In `push-of-a-liquid`, the step `pressure` no longer speaks of a course that is no prerequisite, and a hint speaks of the small piston. The hint now says that the fluid that leaves one pipe goes into the other, which is right. The look at a wheel with loose nuts still says that they are tight, which needs a change in the room. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code, not again in a browser. Safety content changed, so the owner has to sign it.
- 2026-12-29: points of [#1226](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1226) were fixed. The goal of `check-wheel-task` now says that the torque wrench proves the nuts last of all, which decides whether the test is passed. No step has changed. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code, not again in a browser. Safety content changed, so the owner has to sign it.
- 2026-12-29: the rooms of the workshop changed for [#1178](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1178). The gauge now shows the pressure of the tire: 32 psi in `by-the-card` and 33 psi in `check-wheel-task`. Both agree with their job cards. The sentence that the gauge gives no number is gone. A close look at the wheel now says that a look alone does not tell whether the nuts are tight. This closes that point. The lab and the tasks were played in order. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code, not again in a browser. Safety content changed under #1226, so the owner has to sign it. This edit changed none.
- 2026-12-29: one text step on how people get into this work was added to the last lesson, for [#1117](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1117). Michigan and California are in the source, an article from 2019. That some learn in a school or on the job goes beyond it, and is common knowledge. Checked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only this step was read, and compared with the rest of the course. Its sources were read on this day through a tool that sums up pages, some from a copy that is a few days old. It was not looked at in a browser. It is no safety sentence, and nothing else has changed, so the sign-off of the owner still holds.
- 2026-12-30: small points of [#1407](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1407) were fixed. The step `check-nuts` in `by-the-card` no longer waits for a click that the room does not give. It says that a wrench of this kind clicks in a real shop, as the lesson does. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks named here were played in code, not in a browser. No safety sentence, goal or stop has changed, so the sign-off of the owner still holds.
