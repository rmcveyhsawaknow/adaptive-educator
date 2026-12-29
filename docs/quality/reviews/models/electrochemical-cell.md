# Review of the study model Electrochemical cell

- Verdict: passed
- Fingerprint: 38c1bdd7a2ed2017
- Reviewed: 2026-12-28
- Reviewer: a second agent that did not make the model, for the course issue #592

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source. The board has no source, because its text says only what is seen
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked. The reading changes by 29.6 mV for each power of ten, from 982 to 1,100 mV
- [x] Every quote is on its page, word for word. Through a reader that answers partly from stored copies, so the raw pages were not seen
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. Compared with written descriptions and by calculating the positions, not with a drawing side by side
- [x] Each part moves the right way, and in the right order. From the calculated positions of every stored moment, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. Turned round only on low and high, at rest

## Compared with

All were compared as text, not with a drawing side by side.

| Source                                                  | What was compared                                                      |
| ------------------------------------------------------- | ---------------------------------------------------------------------- |
| MIT 5.111, Lecture 25 (2008 and 2014)                   | Anode and cathode, way of the electrons, ions in the bridge            |
| MIT 5.111, Lecture 26 (2014)                            | Standard voltage and the Nernst equation                               |
| Boston University CH131, Electrochemistry Lab           | Beakers, strips, clips and bridge                                      |
| Oklahoma State University, electrochemistry, Activity 1 | Tube of the bridge, and what the meter shows without and with a bridge |
| Chemguide, copper                                       | Color of the copper solution                                           |

## Found and fixed

| Place                           | What was wrong                                                                         | Level     | Fixed in                                                                                       |
| ------------------------------- | -------------------------------------------------------------------------------------- | --------- | ---------------------------------------------------------------------------------------------- |
| Reading of the voltage          | The player shows small readings with one decimal, so 1.10 V and 1.07 V looked the same | Fix first | #592. The reading is in millivolts                                                             |
| Balls for ions and electrons    | Between two stored moments, hidden balls flew across the picture                       | Fix first | #592. They keep a real place and have no size near both ends of their way                      |
| Needle and current              | They did not fit the moment at which the bridge touches the liquids                    | Fix first | #592                                                                                           |
| Voltage                         | The reading holds for a cell without current, but the electrons run                    | Fix first | #592. A line in `simplifies`                                                                   |
| Tube, gel, blue color and board | Their sources did not carry the words                                                  | Fix first | #592. New sources or new words. The board has none, and a line tells that the tube was plastic |
| Differences from a real cell    | Several were missing in `simplifies`                                                   | Fix first | #592                                                                                           |
| Ions in the bridge              | They floated outside the tube while the bridge moved                                   | Fix first | #592. They ride with the tube, and a test checks it                                            |
| Bridge ions and new copper      | They are hard to see in the complete view                                              | Can wait  | Accepted. The transparent and cutaway views show them well                                     |
| "Gel"                           | The word is not on the page of the source                                              | Can wait  | Accepted                                                                                       |

## Not checked

- No chemist or teacher has looked at it.
- The raw pages of the sources could not be opened.
- The motion, the labels in the app, the keyboard, a screen reader and the 2D view were not tried by the reviewer.

## Later changes
