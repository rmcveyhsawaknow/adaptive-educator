# Review of the study model Heat pump

- Verdict: passed
- Fingerprint: 87d0f775098d8fc5
- Reviewed: 2026-12-29
- Reviewer: an agent that did not make the model, in [this session](https://claude.ai/code/session_012bX6k7XJjBQSG5DzTUeEDM). It reviewed once, and once more after the fixes

## Points

- [x] The name and description of every part match its source. What the cases, the wall and the fins do is general knowledge, and so is the safety sentence on the compressor
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked
- [x] Every quote is on its page, word for word. Through a reader that answers from copies of the pages
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. With written descriptions, not with a drawing side by side
- [x] Each part moves the right way, and in the right order. Checked in the script, in the unit tests and in still pictures
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier

## Compared with

| Picture or drawing                                                                                                                                            | What was compared                                                  |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| [Natural Resources Canada, Heating and Cooling With a Heat Pump](https://natural-resources.canada.ca/energy-efficiency/energy-star/heating-cooling-heat-pump) | The round trip of the refrigerant, its states, what each part does |
| [US patent 4,976,286](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/4976286)                                                               | The slide in the reversing valve and its four pipes                |
| US patent 4,475,360 and [ACHR News](https://www.achrnews.com/articles/84669-scroll-technology-starts-to-take-off)                                             | Scrolls, and the way of the pockets to the middle                  |
| DOE, [Air-Source Heat Pumps](https://www.energy.gov/energysaver/air-source-heat-pumps)                                                                        | The two coils, the fins, the way of the air                        |

All were compared as text.

## Found and fixed

| Place                | What was wrong                                                                                             | Level      | Fixed in                                                    |
| -------------------- | ---------------------------------------------------------------------------------------------------------- | ---------- | ----------------------------------------------------------- |
| Scrolls              | They circled the wrong way, so the pockets moved outward                                                   | must fix   | heat-pump-motion.ts, with a new test                        |
| Sources              | A quote ended with a period where the sentence goes on                                                     | must fix   | heat-pump.json                                              |
| Both valves, scrolls | The sources did not carry the claims                                                                       | should fix | Three sources were added                                    |
| Slide                | It could hardly be seen in its own step                                                                    | should fix | It is white now                                             |
| Readings             | At 55 °F, they went beyond the “up to three times” of the fact                                             | should fix | They go from 5 to 45 °F now                                 |
| Refrigerant          | The four colors were not explained                                                                         | should fix | heat-pump.json                                              |
| `simplifies`         | Three things were missing: no balls in the compressor, how ice is melted, and that the slide does not move | should fix | heat-pump.json                                              |
| Safety               | Nothing said that a real one must not be opened                                                            | should fix | Text of the compressor’s can. It needs the owner’s sign-off |

## Not checked

- No drawing or photo was put side by side with the model.
- The pages of the sources were read through a reader that answers from copies. The raw pages were not seen.
- The motion was checked in the script, in the unit tests and in still pictures, not by watching it run.
- The corner close-up, the labels, the keyboard, a screen reader and the 2D pictures were not looked at. The frame rate on a real phone was not measured.
- After the fixes, only what had changed was looked at again.
- No heating technician has looked at it.
- Many machines have two expansion valves. The model shows one, and no source was found to say more.

## Later changes
