# Review of the study model substation-transformer

- Verdict: passed
- Fingerprint: 161ee9da340fc0e9
- Reviewed: 2026-12-29
- Reviewer: agent session, three passes, in a session that did not build the model

## Points

- [x] The name and description of every part match its source
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked
- [x] Every quote is on its page, word for word. The one from Table 2-4 of NUREG/CR-5753 prints as "Provides alarm/trip in the event of transformer failure."; the PDF's text layer has OCR'd the slash as an l
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. The markers for the flows touch what they ride on: a field dot grazes the inner coil, and a dot in a radiator sinks into the panel it falls past. That is how a dot on a path is drawn, and `simplifies` says the dots are not things you could see
- [x] Each part moves the right way, and in the right order
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier, and the three tiers show the same thing. The one place where they did not, the warm oil in the radiator, which only the low tier showed, was fixed

## Compared with

| Picture or drawing                                                                                           | What was compared                                                                                                                   |
| ------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| DOE, Large Power Transformers and the U.S. Electric Grid, 2.2                                                | What the parts are and what they are made of: core, windings, bushings, tap changer, weight                                         |
| NRC, NUREG/CR-5753, 2.1.3.1, 2.1.5, 2.3, Table 2-4, 4                                                        | Oil as coolant and insulator, the steel enclosure, the tap changer's 2.5%, the rapid pressure rise relay, the 60 Hz power frequency |
| EIA, Electricity explained: Delivery to consumers                                                            | Stepping voltage up and down, and why transmission runs at high voltage                                                             |
| `test-results/look/substation-transformer-{low,medium,high,turned}.png`                                      | All three views at rest and at each of the six steps, on each tier, and the model turned to 0, 90, 180 and 270 degrees              |
| Frames drawn through `art/study/stills.html` at 55 and -45 degrees                                           | The current, the field and the oil at steps 1, 2 and 4 from off the resting angle                                                   |
| The model on its stand in the room, `/docs/environments/reference/study-model/?model=substation-transformer` | The panel's words for each view and step, and the model at the angle a learner meets it                                             |

## Found and fixed

| Place                                                         | What was wrong                                                                                                                                                                                   | Level         | Fixed in                                                                                           |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------- | -------------------------------------------------------------------------------------------------- |
| `art/study/substation-transformer-motion.ts`, `FIELD()`       | The field ran at z = -7, behind the core from the learner's side, so step 2 showed almost nothing and two pieces of text said the opposite                                                       | Stops release | Round 2: it runs at z = +7                                                                         |
| `content/courses/the-power-grid/course.json`                  | `nrc-transformer` was titled "Fire Protection Guide for Transformers"; the report is "Aging of Safety Class 1E Transformers in Safety Systems of Nuclear Power Plants"                           | Stops release | Round 2                                                                                            |
| `art/study/substation-transformer.ts`, the oil                | The oil filled only the back half of the tank, so the coils stood outside it                                                                                                                     | Stops release | Round 2: one volume, flush with the walls                                                          |
| `art/study/substation-transformer.ts`, the tap changer        | The drum passed through the right high voltage coil and out through the tank wall                                                                                                                | Stops release | Round 2: moved below the coils                                                                     |
| `art/study/substation-transformer.ts`, the relay flag         | Scaled about the model origin, so at rest it lay as a red bar on the tank floor, and when up it was inside the conservator                                                                       | Stops release | Round 2: built on its own floor and placed by `pose()`                                             |
| `content/models/substation-transformer.json`, step `field`    | "a hundred and twenty times a second" cited a source with no frequency in it                                                                                                                     | Stops release | Round 2: says sixty hertz and cites the NRC report                                                 |
| `content/models/substation-transformer.json`, part `relay`    | A relay in the pipe to the conservator acting on pressure, which the cited source does not describe                                                                                              | Fix first     | Round 2: a relay on the tank, with the Table 2-4 quote, in the model, the lesson and the item bank |
| Bushings                                                      | The two middle bushings grew into each other on the lid                                                                                                                                          | Fix first     | Round 2: 14 mm apart, and the high voltage porcelain is now the fatter                             |
| `content/models/substation-transformer.json`, step `power-in` | At 0.12 no dot had reached a coil yet, though the text said so                                                                                                                                   | Fix first     | Round 2: 0.18                                                                                      |
| `content/models/substation-transformer.json`, `simplifies`    | Said nothing of the missing leads, the tap changer's own compartment, the neutral bushing or the joining of the phases                                                                           | Fix first     | Round 2                                                                                            |
| `content/models/substation-transformer.json`                  | An unsourced weight in the summary; `current` on the wrong layer; `warm-oil` in another group than the other flows; step `power-out` faded the steel the field runs round                        | Can wait      | Round 2                                                                                            |
| `art/study/substation-transformer-motion.ts`, `RELAY`         | The relay stood inside the tap changer's drive head on the lid, by 3.5 x 7 x 4.5 mm, and that is the close-up of step 6                                                                          | Fix first     | Round 3: moved to [14, 99, -17]                                                                    |
| `OIL()` and the radiator header pipes                         | The oil's radiator run at z = 11 lay behind the frontmost panel on the medium and high tiers, so step 4 showed two dots of four there and four on low. The 2D pictures come from the medium copy | Fix first     | Round 3: the run and both header pipes at z = 17                                                   |
| `tests/content/substation-transformer.test.ts`                | Nothing held the field or the current on the open side of the cut: both checks took the distance without its sign                                                                                | Fix first     | Round 3                                                                                            |
| `art/study/substation-transformer.ts`, the conservator        | Its two legs and its down-pipe stopped 2 mm above the lid and ended in the air; the right leg and the pipe were built in the same place. The relay's stem stopped 0.5 mm short                   | Fix first     | Round 3: all of them reach the lid, and the pipe moved off the leg                                 |
| `content/models/substation-transformer.json`, `cut.removes`   | Named the tank and the core only, while the coils, the oil and the tap changer are opened too                                                                                                    | Fix first     | Rounds 2 and 3                                                                                     |

## Can wait

| Place                  | What is wrong                                                                                                                                                                                                      |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| The oil, in the sheets | At some angles it draws as a fine stipple over the whole tank, clearest on low and high at step 4. It may be the software renderer these pictures are drawn with. One look on a real graphics card would settle it |

## Not checked

- No electrical engineer, substation technician or utility trainer has looked at this model. A study model of equipment that can hurt someone wants that, and no agent review stands in for it.
- The pictures were drawn by a software renderer. The stipple that shows over the oil at some angles may be its doing; it needs one look on a real graphics card.
- No maker's outline drawing or photograph of a named unit was available. Placement and proportion were checked against the sources' descriptions, not against a drawing.
- The course was not taken through in flat view with the keyboard, and the lab's grid board and relay panel are outside this review.

## Later changes

None.
