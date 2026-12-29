# Review of the study model Soil profile

- Verdict: passed
- Fingerprint: 8ff8ac0e80ddf01a
- Reviewed: 2026-12-29
- Reviewer: an agent that did not make the model, in [this session](https://claude.ai/code/session_012bX6k7XJjBQSG5DzTUeEDM). It reviewed once, and once more after the fixes

## Points

- [x] The name and description of every part match its source
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked
- [x] Every quote is on its page, word for word. Through a reader that answers from copies of the pages
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. With written descriptions, not with a drawing side by side
- [x] Each part moves the right way, and in the right order. Checked in the script, in the unit tests and in still pictures
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier

## Compared with

| Picture or drawing                                                                                                                                 | What was compared                                      |
| -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| University of Nebraska-Lincoln, [4.3 - Soil Profiles and Horizons](https://passel2.unl.edu/view/lesson/293965be23a0/3)                             | Order, color and look of the horizons O, A, B, C and R |
| University of Georgia, [Soil Profiles](https://soils.uga.edu/soils-hydrology/soil-profiles/)                                                       | Colors and borders of the layers                       |
| USDA Natural Resources Conservation Service, [A Soil Profile](https://www.nrcs.usda.gov/resources/education-and-teaching-materials/a-soil-profile) | What each horizon is made of, and its depth            |

All were compared as text.

## Found and fixed

| Place                        | What was wrong                                                                                                        | Level    | Fixed in                            |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------- | -------- | ----------------------------------- |
| Step “Slow in the clay”      | The drops sank faster in the clay than above it                                                                       | must     | The way of the drops, with a test   |
| Steps 5 and 6                | The soil above the drops was drawn dry                                                                                | should   | `simplifies`                        |
| Bedrock                      | The text said that water gets in only through cracks, and dark bands stood for the cracks                             | should   | Text and shapes                     |
| Groundwater                  | It looked like a layer of its own between the loose stuff and the rock, and its source did not say what the text said | should   | Text, `simplifies` and a new source |
| Litter and parent material   | A thick layer of leaves is not usual under grass, and C is often not made from the rock below                         | should   | `simplifies`                        |
| Roots                        | No source for the channels that dead roots leave                                                                      | should   | Sentence taken out                  |
| The reading                  | No source for the 2.4 inches                                                                                          | should   | Source added                        |
| Step “Rain soaks in”         | The moist band was too thin to see                                                                                    | should   | The moment of the step              |
| Step “Too fast for the soil” | Dark blots under the water that runs off, on the cut                                                                  | can wait | Shapes                              |

## Not checked

- No drawing or photo was put side by side with the model.
- The pages of the sources were read through a reader that answers from copies. The raw pages were not seen.
- The motion was checked in the script, in the unit tests and in still pictures, not by watching it run.
- The corner close-up, the labels, the keyboard, a screen reader and the 2D pictures were not looked at. The frame rate on a real phone was not measured.
- After the fixes, only what had changed was looked at again.
- The new shapes were seen by the reviewer in the finished pictures. The maker looked at every step on the low, medium and high tier once more after the last build.
- Thin, light gaps between the two halves can be seen from the side.
- No soil scientist has looked at it.

## Later changes
