# Review of Line work and substations

- Verdict: passed
- Fingerprint: 89c4ebc588ba7f7b
- Reviewed: 2026-12-31
- Reviewer: [Improvements and quality team](https://claude.ai/code/session_012bX6k4vJF9875LQ2vSroma). Not the author
- Owner sign-off: https://github.com/rmcveyhsawaknow/adaptive-educator/issues/715#issuecomment-8223882620

## Points

- [x] Every fact was found in its cited source, and every link opens. Read through a tool that sums up pages. A few right facts go beyond their source. They are named in the [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/715#issuecomment-8180408687)
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. O*NET 49-9051.00, because no school standard covers this level
- [x] Reading level, text length and new words fit the age band. Grade -2.6 to 2.2 by Flesch-Kincaid
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. `npm test` tries the move, and it is stopped: working in the yard without hard hat, face shield or gloves
- [x] Assessment items cover every skill at three difficulties, and none gives away another. Six or seven questions for each of the three skills, with one practical task
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner
- [x] The whole course was finished in 3D
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

Nothing had to be fixed before release. The points that can wait are in the [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/715#issuecomment-8180408687).

## Not checked

- Sources were read through a tool that sums up pages, because the review session could not open the sites directly.
- No line worker has read the course.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).

## Later changes

- 2026-12-29: points of [#1221](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1221) were fixed. In the lab `a-line-to-make-safe` and the task `check-line-task`, taking off the ground, the locks or the tags before all are clear is a new danger, and the line has to be back in service at the end. In the task, both decide that the test is not passed, and so do missing gear, a line without a ground and a wrong card about the crew. The goal says so. It also says that a real detector is tried again after the test, and why that is not possible here. Each wrong move was played. A wrong card that is taken off again costs nothing in the task. The order of clear, ground and tags was compared with the text of 29 CFR 1926.961. The questions `brief-missing` and `check-better` are new, and the home-hours were worked out again. The check has a floor for each of its three skills. The task was played in order, without each of its steps, and with each pair of neighboring steps swapped. The right way costs nothing. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code, not again in a browser. Safety content changed, so the owner has to sign it.
- 2026-12-29: points of [#1294](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1294) were fixed. In the task `check-line-task`, opening the breaker before the detector was tried on the live line is a new alarm. It costs one step and does not decide. Played: never tried, tried after the alarm, tried twice, the storm cards first, and the breaker opened again at the end. It fires only when the detector was not tried. The part on poles, cables and transformers now has a floor of 0.4, so the small task alone does not reach it. The task and one question do. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks were played in code at the level independent, not again in a browser. The cited pages were not opened again. Safety content changed, so the owner has to sign it again.
- 2026-12-30: small points of [#1407](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1407) were fixed. In the task `check-line-task`, putting up the card about the crew before the line is grounded is a new alarm. It costs one step and does not decide. Taking off the ground or the lock without the right card still decides that the test is not passed. The card step by itself no longer does, which replaces what is said above. Played: the right way, the ground or the lock taken off with no card, the ground with a wrong card, the card first of all, a wrong card and then the right one, and the card put up again at the end. A learner who never brings the line back loses six of 20 steps, and can pass. The line is then grounded and safe. This can wait. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks named here were played in code, not in a browser. What stops a learner has changed, so the owner has to sign it.
- 2026-12-30: points of [#1416](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1416) were fixed. In the task `check-line-task`, the alarm about the card on the crew now says that the card is only for the time while the ground is on. That is true at the start and after the ground is off. Played: the card first of all, before the ground, off and on with the ground on, and laid down again after the ground is off. Who then closes the ground switch again can put the card down and finish. The alarm costs one step and does not decide. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. Only the edits and what depends on them were read. The labs and tasks named here were played in code, not in a browser. The cited pages were not opened again. A stop or a safety sentence has changed, so the owner has to sign it.
- 2026-12-31, [#1465](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1465), rechecked by the Quality team, not the author. Every change was read. Only four replies in the practical task changed. Before, they were not true when an earlier step was left out, such as “still open” for something that nobody had opened. The task was handed in empty, and once without each of its steps, and the new words are true each time. It was also played the right way in 3D and in flat view with the keyboard on a desktop. No safety sentence that the owner signed changed, so the sign-off stands.
