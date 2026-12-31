# Review of Cut and choose metals

- Verdict: passed
- Fingerprint: 76688171f3c2833a
- Reviewed: 2026-12-31
- Reviewer: [Improvements and quality team](https://claude.ai/code/session_012bX6k4vJF9875LQ2vSroma). Not the author
- Owner sign-off: https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1465#issuecomment-8262642469

## Points

- [x] Every fact was found in its cited source, and every link opens. Read through a tool that sums up pages. A few right facts go beyond their source. They are named in the [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1113#issuecomment-8197466622)
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. HSN.Q.A.1
- [x] Reading level, text length and new words fit the age band. Grade 1.5 to 1.9 by Flesch-Kincaid
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. The task is not passed if the gas bottles stay open
- [x] Assessment items cover every skill at three difficulties, and none gives away another. Three or four questions for each of the five skills, with two practical tasks
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner
- [x] The whole course was finished in 3D
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

The goal of the practical task held a table, which the app shows as raw text with bars. The author turned them into lists with the same numbers, the owner signed off the new wording, and the changed steps [were played again](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1113#issuecomment-8198922064). The points that can wait are in the [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1113#issuecomment-8197466622).

The state evaluation ([#1360](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1360)) found more, and the author corrected it in [#1363](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1363). A bottle could be opened with a tight regulator, and beside the arc, without a warning. The lab, the test and the tasks were played again. Ryan McVey signed off the new sentences. The verdict is in this [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1113#issuecomment-8215930553).

The state evaluation ([#1392](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1392)) found more, and the author corrected it in [#1393](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1393). After the leak repair, both bottles were opened again with tight regulators. The lab, the lesson, the test and its tasks were played again. Ryan McVey signed off the new wording. The verdict is in this [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1113#issuecomment-8219418621).

The next evaluation ([#1408](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1408)) found that the lab and the test wanted tight regulators at the end, too. The author corrected it in [#1410](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1410). Both were played again to the end with loose regulators. No safety sentence changed, so the sign-off still covers the course. The verdict is in this [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1113#issuecomment-8220323335).

The state evaluation ([#1416](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1416)) found more, and the author corrected it in [#1419](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1419). Somebody who loosened the regulator screws after the look at the closed bottles was stopped by a warning, although all was safe. The screws are now steps of the lab and the test, and the goal says when to look again. The lab and the tasks of the test were played again, also with the look before the screws. Ryan McVey signed off the new wording. The verdict is in this [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1113#issuecomment-8223877507).

## Not checked

- Sources were read through a tool that sums up pages, because the review session could not open the sites directly.
- No welder has read the course.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).

## Later changes

- 2026-12-30, [#1465](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1465), rechecked by the Quality team, not the author. Only the final test changed. In `check-cut-task`, a look that is left out is now named by its own step. The feedback and the explanation were completed. The part "Cut with gas" now needs a right answer besides its task. In code, each of the steps of `check-cut-task` was left out once, before and after the change. Only the two looks count differently now, and they are named rightly. All warnings came as before. The change was compared with every safety list on [#1113](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1113). No signed sentence changed. The new sentences of the explanation repeat step 3 of the goal, which the owner signed, so the sign-off stays. The whole test was opened in 3D and in flat view with the keyboard on a desktop, both tasks were finished with every step right. The last picture of each view was looked at.
- 2026-12-30, [#1465](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1465), rechecked by the Quality team, not the author. The goal of the lab says to look closely after the screws are loose. The owner approved the changed safety sentences on 2026-12-30 at 22:45 UTC (https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1465#issuecomment-8237050266). The rest of the list stands as signed before (https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1113#issuecomment-8223868862). Every change was read. The changed activities were played in 3D and in flat view with the keyboard on a desktop, and the pictures were looked at.
- 2026-12-31, [#1465](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1465), rechecked by the Quality team, not the author. Every change was read. Three replies of the test say what went wrong: the jet did not cut, or the cut is not clean or nobody looked at it. The test was played on the branch with #1483, in 3D and in flat view with the keyboard on a desktop: all steps count. Without the two looks, only the looks are lost, and the replies are true. No safety sentence, hazard or setting has changed, so the sign-off of the owner still holds.
- 2026-12-31, [#1465](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1465), rechecked by the Quality team, not the author. Every change was read. Only eight replies in the practical task changed. Before, they were not true when an earlier step was left out, such as “still open” for something that nobody had opened. The task was handed in empty, and once without each of its steps, and the new words are true each time. It was also played the right way in 3D and in flat view with the keyboard on a desktop. Two of them, on opening the bottles again, were found in this review and mended. No safety sentence that the owner signed changed, so the sign-off stands.
- 2026-12-31, [#1465](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1465), rechecked by the Quality team, not the author. Every change was read. The lab and the test ask for the test of a joint with soap before its repair, and say what to do when a joint leaks. The caution now names the setup guide of the maker as its source, which says it. In code, 17 orders of testing and mending were tried, and no safe order is stopped. The lab and the test were played in 3D and in flat view with the keyboard on a desktop. The owner approved the new words on 2026-12-31 at 18:46 UTC (https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1465#issuecomment-8262642469). The rest of the list stands as signed before (https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1465#issuecomment-8237050266).
- 2026-12-31, [#1465](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1465), rechecked by the Quality team, not the author. Every change was read. Only the goal of the lab changed: it now names the three things to do at the large model. With the steps hidden, the three were done from the goal alone, in 3D and in flat view with the keyboard on a desktop, and the lab went on to the bottles. The whole lab was played both ways, too. Can wait: the goal says “cutaway”, and the button says “Cut open”. No safety sentence changed, so the sign-off of the owner still holds.
- 2026-12-31, [#1465](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1465), rechecked by the Quality team, not the author. In the lab “One cut with gas, one with air”, the stage with the large model is the last one now. Before, one missed step at the model stopped the first bottle with a reason that was not true. All stages and steps are the same as before. In the goal, only the opening and part 5 changed. No hazard and no safety sentence changed, so the owner sign-off still holds. The lab was played with the keyboard from the goal alone, in 3D and in flat view on a desktop, twice each: once right, and once with a wrong step set at the model before the first bottle. The bottles were not stopped by it, and the reply named the model. Nothing else changed. The old and the new lab were compared step by step.
