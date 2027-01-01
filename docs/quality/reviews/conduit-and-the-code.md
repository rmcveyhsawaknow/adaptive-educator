# Review of Conduit and the electrical code

- Verdict: passed
- Fingerprint: 06e895f8b5937ce3
- Reviewed: 2026-12-31
- Reviewer: [Improvements and quality team](https://claude.ai/code/session_012bX6k4vJF9875LQ2vSroma). Not the author
- Owner sign-off: https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1465#issuecomment-8261156582

## Points

- [x] Every fact was found in its cited source, and every link opens. Read through a tool that sums up pages. A few right facts go beyond their source. They are named in the [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1114#issuecomment-8196865888)
- [x] Every answer, wrong option, number and lab range was worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. HSN.Q.A.1, HSA.CED.A.4
- [x] Reading level, text length and new words fit the age band. Grade 1.0 to 2.4 by Flesch-Kincaid
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. The task is not passed if wires go in before the box is locked and proved dead
- [x] Assessment items cover every skill at three difficulties, and none gives away another. Three or four questions for each of the five skills, with two practical tasks
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner
- [x] The whole course was finished in 3D
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

Two lessons held tables, which the app shows as raw text with bars. The author turned them into lists with the same numbers, the owner signed off the new wording, and the changed steps [were played again](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1114#issuecomment-8198923075). The points that can wait are in the [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1114#issuecomment-8196865888).

The state evaluation ([#1360](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1360)) found more, and the author corrected it in [#1363](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1363). The proof of a dead box stayed good after somebody had touched the breaker. The lab, the test and the tasks were played again. The new warnings use sentences that were signed off before, so the sign-off still covers the course. The verdict is in this [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1114#issuecomment-8215931609).

The state evaluation ([#1392](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1392)) found more, and the author corrected it in [#1393](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1393). The lab refused a lock that was put on before the glasses. The lab was played again. No safety sentence changed, so the sign-off still covers the course. The verdict is in this [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1114#issuecomment-8219419335).

## Not checked

- Sources were read through a tool that sums up pages, because the review session could not open the sites directly.
- No electrician has read the course.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).

## Later changes

- 2026-12-30, [#1465](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1465), rechecked by the Quality team, not the author. The reply on a larger breaker says that it can start a fire. The guide of the CPSC was opened and says so. Points and floors were counted again: the task with the model cannot fill the part of its skill alone. The owner approved the changed safety sentences on 2026-12-30 at 22:45 UTC (https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1465#issuecomment-8237050266). The rest of the list stands as signed before (https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1114#issuecomment-8198892620). Every change was read. Only one reply changed, so nothing had to be played.
- 2026-12-31, [#1465](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1465), rechecked by the Quality team, not the author. Every change was read. When the lock comes off the breaker, the test for zero from before does not count any more. In code, the lock was taken off and put back before each single step on the wires: the alarm about the test stops every one. After a new zero, all the rest can be done. Without the lock, the learner reads about the lock. The alarm about the lock now stands before the one about the test, with the same words. The labs with this rule were played in 3D and in flat view with the keyboard on a desktop, with the lock taken off and put back: the alarm comes, a new zero is enough, and the lab can be finished. The test was played there in the right order, and all is right. The owner approved the rule on 2026-12-31 at 11:32 UTC (https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1465#issuecomment-8252778716). The rest of the list stands as signed before (https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1465#issuecomment-8237050266).
- 2026-12-31, [#1465](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1465), rechecked by the Quality team, not the author. Every change was read. When the box is tested for zero again, the meter has to be tried again before the wires go in, in the lab and in the test. The alarm about a box that nobody has proved dead now ends with "Proved dead means: the breaker is locked, and the meter was tried before and after the test." Both were played in 3D and in flat view on a desktop, with a new zero and no new try of the meter: the alarm comes, and in the test it is critical. After the meter, the work can go on. The test was played in the right order, and all is right. The owner approved the new words and the rule on 2026-12-31 at 12:38 UTC (https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1465#issuecomment-8254192220). The rest of the list stands as signed before (https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1465#issuecomment-8252778716).
- 2026-12-31, [#1465](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1465), rechecked by the Quality team, not the author. Every change was read. The goals, the reply and the caution about the code page now say to leave the page open. No later step needs another page. The reply in the test names both tries of the meter, and it was seen with the first one left out. The lab and the test were played in the right order in 3D and in flat view on a desktop. A box that is tested once more, only to be sure, does not ask for the meter again any more (#1621). The owner approved that rule on 2026-12-31 at 13:45 UTC (https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1465#issuecomment-8255659875). The owner approved the longer caution on 2026-12-31 at 15:46 UTC (https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1465#issuecomment-8258635723). The rest of the list stands as signed before (https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1465#issuecomment-8254192220).
- 2026-12-31, [#1465](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1465), rechecked by the Quality team, not the author. Every change was read. The goal of the lab and one step now say that the lock comes before the first try of the meter. The rule is as before. The lab was played in 3D and in flat view with the keyboard on a desktop. The owner approved both sentences on 2026-12-31 at 17:36 UTC (https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1465#issuecomment-8261156582). The rest of the list stands as signed before (https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1465#issuecomment-8258635723).
