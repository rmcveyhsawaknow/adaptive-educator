# Review of Pipes that hold

- Verdict: passed
- Fingerprint: e489abf726dcefa7
- Reviewed: 2026-12-28
- Reviewer: [Improvements and quality team](https://claude.ai/code/session_012bX6k4vJF9875LQ2vSroma). Not the author
- Owner sign-off: missing for the safety changes of 2026-12-29. For the text before them: https://github.com/rmcveyhsawaknow/adaptive-educator/issues/321#issuecomment-8167803599

## Points

- [x] Every fact was found in its cited source, and every link opens. Read through a tool that sums up pages. A few right facts go beyond their source. They are named in the [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/321#issuecomment-8168537930)
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. 5.NF.A.2 and 7.G.B.4
- [x] Reading level, text length and new words fit the age band. Grade 0.7 to 2.0 by Flesch-Kincaid
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. The course and its safety list were compared sentence by sentence, before the changes of 2026-12-29
- [x] Assessment items cover every skill at three difficulties, and none gives away another. Three or four questions for each of the six skills, with two tasks
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner
- [x] The whole course was finished in 3D
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

Nothing had to be fixed before release. The points that can wait are in the [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/321#issuecomment-8168537930).

## Not checked

- Sources were read through a tool that sums up pages, because the review session could not open the sites directly.
- No plumber has read the course.
- No industry example yet. It can wait, and belongs to a later change.
- The source `wiki-trap` is a Wikipedia page. Another source of the course says the same.
- The message of the room about a steep drain repeats what the lesson calls a myth. A pipe that is taken off after the test and put back passes without a new test.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).

## Later changes

- 2026-12-29: the gaps of [#1069](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1069) and [#1070](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1070) were closed. In the lab `a-line-that-holds` and the task `check-line-task`, a new hazard stops smoothing a pipe without safety glasses. The pipes have to stay joined, the fall has to stay right, and the valve has to be closed at the end. The feedback on a leak and on a pipe that is too short was corrected. The check has floors. Both were played with the glasses off, an open valve and a line taken apart. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks named here were played in code, with single unsafe or undone moves before each step. They were not played again in a browser. **Safety sentences and hazards changed, and the owner’s sign-off for them is still missing.** It belongs on [#321](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/321). The sign-off linked above covers only the text before this change.
