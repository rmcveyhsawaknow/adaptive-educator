# Review of Hard texts in history and science

- Verdict: passed
- Fingerprint: d767fd11fe2d84a2
- Reviewed: 2027-01-01
- Reviewer: [Improvements and quality team](https://claude.ai/code/session_012bX6k4vJF9875LQ2vSroma). Not the author
- Owner sign-off: not needed. This is not a trades course

## Points

- [x] Every fact was found in its cited source, and every link opens. The pages of the Park Service and the USGS were compared with every quote by machine, and the Avalon Project through a tool that reads single pages. In the USGS report on soil, only the passage on oven temperatures was read. Examples that are made up say so
- [x] Every answer, wrong option, number and lab range was worked out again. All shares, water contents and the sand of Method 7 were worked out again
- [x] Every standard named is taught and tested, and quoted only where its license allows. The codes in `course.json`, from RH and RST for grades 9 to 12. Reading a long text alone is checked by a helper in two lessons
- [x] Reading level, text length and new words fit the age band. `npm run content:lint` has no warning about the reading level
- [x] People, places, jobs and examples are fair and varied, taken together
- [x] Hazards are taught before the step where they matter, match their source, and unsafe moves are stopped. Nothing in the course asks the learner to do something dangerous. The procedure with the oven is made up, and it is only read
- [x] Assessment items cover every skill at three difficulties, and none gives away another. Twenty tasks on exact reading, key words, the plan of a text, explanations of the past, and procedures
- [x] Wrong answers get feedback that names the mistake, and nothing blames or compares the learner
- [x] The whole course was finished in 3D
- [x] The whole course was finished in flat view with the keyboard only, and every picture has a useful `alt`
- [x] Nothing is copied, and adapted media is in `THIRD-PARTY-NOTICES.md`. All pictures are our own

## Found and fixed

| Place                                                                              | What was wrong                                                                                        | Level     | Fixed in                                                                  |
| ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | --------- | ------------------------------------------------------------------------- |
| Lessons "What the writer asks" and "Boxes in boxes", lab "Three texts on the desk" | Four places had quotation marks around words that the cited pages do not say                          | Fix first | [#1805](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1805) |
| Lesson "Exactly what it says", `how-sure`                                          | Three steps were named, and two of them stood in one row of the table                                 | Fix first | [#1805](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1805) |
| Lesson "A word that grows"                                                         | Half of the definition of faction by Madison was missing: the lasting good of all                     | Fix first | [#1805](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1805) |
| Lesson "Nobody was there"                                                          | The cited page has six ideas, not five                                                                | Fix first | [#1805](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1805) |
| Test, `t-why-word`                                                                 | It gave away a card of `t-plan`                                                                       | Fix first | [#1805](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1805) |
| Lessons "A science text, alone" and "An old text, alone"                           | The helper ticked things that the learner was not asked for, and a text of 3,000 words needs two days | Fix first | [#1805](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1805) |

## Not checked

- No helper has tried the two helper lessons yet.
- No teacher has read the course.
- No child has tried the course yet. That is [#71](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/71).
- 2027-01-01, [#1805](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1805), rechecked by the Quality team, not the author. The course was changed after the evaluation of its standards: two statements about what the sources say are now exact, the lab `method-seven` asks for a look at the smooth sand before each new run, and the test has five more tasks. The quotes from the U.S. Geological Survey and Federalist No. 10 were compared with the pages. Every change was read, each new number and answer was worked out again, and every changed lesson, lab and test was played.
- 2027-01-01, [#1805](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1805), rechecked by the Quality team, not the author. The codes of standard 10 were taken off, since "Whole texts, alone" carries them. Two sentences on history and science, a hint and the goal of one test task are more exact. Every change was read, each new fact, number and answer was checked, and the changed lessons, labs and tests were played.
- 2027-01-01, [#1805](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1805), rechecked by the Quality team, not the author. Smaller points of the fourth evaluation. One sentence on the chart no longer suggests that the loss of 1622 stopped the colony. Every change was read and checked, and the changed lessons, labs and tests were played.
- 2027-01-01, [#1517](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1517), rechecked by the Quality team, not the author. Only the code RST.9-10.4 is new. The lesson on words and signs teaches it, and the test asks for signs and terms in texts. No lesson, lab or test changed.
