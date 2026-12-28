# Review of the study model Beaker of water

- Verdict: passed
- Fingerprint: 11b6182394b20345
- Reviewed: 2026-12-28
- Reviewer: an independent agent that did not make the model, in https://claude.ai/code/session_012bX6k7BaKYo2AKf9g4aJ3x

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match their source. The beaker, lid, liquid, plate, arrows, thermometer, red column, probe and stand name no source, and were checked only against the picture
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked. 6.0 kJ/mol and 18 g/mol give 18 g of ice in a minute at 100 W and 90 g at 500 W. The heights of 46 mm of ice and 42 mm of water give 9.5% more space
- [x] Every quote is on its page, word for word. Through a reader that answers from copies of the pages
- [x] Each part is in the right place and has the right shape. Compared with descriptions in the sources, not with a drawing side by side
- [x] Each part moves the right way, and in the right order. Judged from the code, 193 stored moments and still pictures, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. In still pictures. In the last round, every step was enlarged cut open on all three tiers, and in the other two views on high. The model turned round was looked at mostly at rest, on low and high, in the second round. The shapes have not changed since

## Compared with

| Picture or drawing                                                                                                                                                                                                                   | What was compared                                                                                                   |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| [Essentials of Oceanography, section 3.2](<https://geo.libretexts.org/Bookshelves/Oceanography/Essentials_of_Oceanography_(Richardson)/03%3A_From_Rock_to_Salt/3.02%3A_Ice_Water_and_Vapor>), Fig. 1 and 2                           | The bent molecule with both H on one side, and the six-sided pattern in ice. Only from a description of the figures |
| [Middle School Chemistry, Chapter 1](https://www.acs.org/content/dam/acsorg/msc/downloads/chapter-1/ch1-student-reading.pdf) and [Chapter 2](https://www.acs.org/content/dam/acsorg/msc/downloads/chapter-2/ch2-student-reading.pdf) | How molecules move and how far apart they are in the three states, as text                                          |
| [Chemistry 2e, section 10.3](https://openstax.org/books/chemistry-2e/pages/10-3-phase-transitions)                                                                                                                                   | The flat parts of the heating curve, as text                                                                        |

## Found and fixed

A fingerprint in the last column names the version in which the fix was checked. The first round was of commit 5b49d9a.

| Place                       | What was wrong                                                                                                               | Level     | Fixed in         |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | --------- | ---------------- |
| Steps Melting and Freezing  | New after the first fixes: the red balls of two molecules ran into each other, and looked like two joined oxygen atoms       | Fix first | 3185a6322a84c310 |
| Step Melting                | The freed molecules still stood in neat rows, so nothing looked freed                                                        | Fix first | 7a486739ccc31b7d |
| Step Boiling, bubbles       | The molecules trailed behind the bubble, and one crossed its edge. Only one bubble was there                                 | Fix first | 7a486739ccc31b7d |
| Step Boiling, vapor         | Two molecules of the vapor were as close as in the liquid                                                                    | Fix first | 7a486739ccc31b7d |
| Fact about a spoon of water | The source says a tablespoon                                                                                                 | Fix first | 7a486739ccc31b7d |
| Probe                       | The wire ran through the glass, and the rod touched it                                                                       | Fix first | 7a486739ccc31b7d |
| `simplifies`, air           | Did not say that the air is left out                                                                                         | Fix first | 7a486739ccc31b7d |
| `simplifies`, vapor and lid | Did not say that the gaps in vapor are much wider, that drops also form while water boils, and what the thermometer measures | Fix first | 7a486739ccc31b7d |
| Molecules in the ice        | Every second one had no H toward the molecule below it                                                                       | Can wait  | 7a486739ccc31b7d |
| Ice, top right corner       | Two places of the pattern were empty on one side. Now the two upper corners are left out evenly                              | Can wait  | 7a486739ccc31b7d |
| Drops                       | Two did not touch the lid, and a molecule stuck out of one                                                                   | Can wait  | 7a486739ccc31b7d |
| `simplifies`, bubbles       | Did not say that the bubbles are half shells. From behind they look like solid white balls                                   | Can wait  | 3185a6322a84c310 |

## Not checked

- No person who knows the subject, such as a chemist or a science teacher, has looked at it.
- The pages of the sources were read through a reader that answers from copies. The raw pages and their figures were not seen.
- The motion was not watched running.
- In the room it was seen only at the start of the lab, in 3D and in 2D, and not again after the last change to the motion. The scenes of the lesson and the task were read, not opened in the app. Tests play the lab and the task.
- The keyboard, a screen reader and a real phone were not tried.
- Known and left, can wait: shadows of the molecules lie as gray blots on the back wall at Boiling and Back to a liquid.
- Known and left, can wait: in the transparent view, the block of ice is hard to see at Melting and Freezing.
- Known and left, can wait: while it runs, a few molecules make sudden moves. One is pushed 16 mm aside near the end of melting. At the end of freezing, two that already belong to the ice still travel through the block to their places.

## Later changes

**2026-12-28, sources only.** Checked by an independent agent that made neither the model nor this change. The OpenStax page was replaced by four others: NASA, "How Fast Does Water Warm as Ice Melts?" (step Melting) and "How Hot Can You Make Water?" (step Boiling); Royal Society of Chemistry, "Melting and freezing stearic acid", and University of Florida, "Microsprinkler Irrigation for Cold Protection of Florida Citrus" (step Freezing). All five new quotes are word for word. The Royal Society page shows with stearic acid that the temperature holds while a liquid freezes, at the same value as while it melts. The value of 0 °C for water comes from the NASA and Florida pages. The reading was worked out again: 80 calories per gram is 335 J per gram, which gives 17.9 g of ice a minute at 100 W and 89.6 g at 500 W, shown as 18 g and 90 g. Shapes, motion and media are the same as in 774bae8, so the pictures were not looked at again. The 6.0 kJ/mol and the OpenStax row above belong to the earlier version. Verdict: passed, on fingerprint 9d85c99a61a00909. After that, only the title of one source was corrected, as the reviewer had asked. Fingerprint now: 11b6182394b20345.
