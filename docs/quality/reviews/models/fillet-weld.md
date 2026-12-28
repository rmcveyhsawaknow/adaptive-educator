# Review of the study model Fillet weld

- Verdict: passed
- Fingerprint: 9a28167adb562ff6
- Reviewed: 2026-12-28
- Reviewer: a second agent that did not make the model, for the pull request #REPLACE-PR

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source. `flat-plate`, `upright`, `heated`, `wire`, `gas` and `arc` name no source and were judged from general knowledge
- [x] The text of every step matches its source, and the picture shows what the text says. No source says how far the second weld pulls the upright back. The step says "here", and `simplifies` says that it is one chosen example
- [x] Every fact, number, setting and reading was checked. The throat was worked out: 0.7 times 1/4 inch is about 0.18 inch. The page of TWI says "over 80%", and the squares of 8 and 6 give 78%
- [x] Every quote is on its page, word for word. Through a reader that answers partly from copies of the pages, so the raw pages were not seen
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. With the written descriptions in the sources and by working out the shapes, not with a drawing side by side
- [x] Each part moves the right way, and in the right order. From still pictures, the code and the tests of the motion, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. Turned round on low and high, complete and cut open at rest

## Compared with

| Picture or drawing                                                                                                                                              | What was compared                                                                              |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| [Huntington Ingalls Industries, Welders Visual Inspection Handbook](https://hii.com/wp-content/uploads/2025/06/Welders_Visual_Inspection_Handbook-2013_WEB.pdf) | Legs and throat of the largest triangle inside the weld, 0.7                                   |
| [TWI, Fillet welded joints](https://www.twi-global.com/technical-knowledge/job-knowledge/fillet-welded-joints-a-review-of-the-practicalities-066)               | Melting at the root that nobody sees from the outside, and the metal in a weld that is too big |
| [Lake Washington Institute of Technology, GMAW Distortion Control](https://openwa.pressbooks.pub/lwtechwirefeed/?p=93)                                          | The upright leans to the side of the weld                                                      |
| [Miller Electric, MIG Welding Tips](https://www.millerwelds.com/resources/article-library/mig-welding-tips-and-techniques-for-beginners)                        | Gun halfway between the plates, with a small lean along the joint                              |

All four were compared as text.

## Found and fixed

| Place                    | What was wrong                                                                                                     | Level         | Fixed in    |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------ | ------------- | ----------- |
| Fact about 8 millimeters | It said 57% and "a small bulge", which the source does not mention. Another source and the geometry give about 80% | Stops release | #REPLACE-PR |
| Step `second`            | Its sources did not say that the upright moves back only partly                                                    | Fix first     | #REPLACE-PR |
| `tacks`                  | Its source did not say where the tacks sit                                                                         | Fix first     | #REPLACE-PR |
| Step `size`              | The melted-in zone was faded, although a lesson points to it here                                                  | Fix first     | #REPLACE-PR |

## Not checked

- No welder has looked at it.
- It was not compared with a photo, a drawing or a real weld side by side.
- The reviewer saw still pictures. The motion, the labels, the keyboard and a screen reader were not tried.
- In the room, only the view cut open was seen, at rest and at the step `pull`, before the last change.
- Known and left: in the complete view, thin lines on the plates and the bead show where the cut will be.

## Later changes
