# Review of Plan and wire a room

- Verdict: passed
- Fingerprint: de1cb1527014edff
- Reviewed: 2026-12-28
- Reviewer: [Improvements and quality team](https://claude.ai/code/session_012bX6k4vJF9875LQ2vSroma). Not the author
- Owner sign-off: missing for the safety changes of 2026-12-29. For the text before them: https://github.com/rmcveyhsawaknow/adaptive-educator/issues/318#issuecomment-8166439265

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

- 2026-12-29: the gaps of [#1069](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1069) and [#1070](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1070) were closed. In the lab `power-for-a-room` and the task `check-outlets-task`, each wire needs the lock and a proven dead board, live measurements need safety glasses, wires have to stay right, and the board has to be dead at the last test. Each outlet is measured to ground, too. The example in `wire-and-test` and the question `check-noground` now give a third reading, so they prove an open ground. The check has floors. The lab was also played with a missing ground that is found, repaired and measured again. The task was played with one reading at each outlet, which leaves two steps open and says why. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks named here were played in code, with single unsafe or undone moves before each step. They were not played again in a browser. **Safety sentences and hazards changed, and the owner’s sign-off for them is still missing.** It belongs on [#318](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/318). The sign-off linked above covers only the text before this change.
