# Review of the study model Forest plot

- Verdict: passed
- Fingerprint: fd8cacf1c573d478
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

| Picture or drawing                                                                                                          | What was compared                                    |
| --------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| Minnesota Department of Natural Resources, [Layers](https://dnr.state.mn.us/forestry/education/foresttreasures/layers.html) | The layers from the canopy to the forest floor       |
| Arizona State University, Ask A Biologist, Anatomy of a temperate forest                                                    | Canopy, middle layer, small plants, forest floor     |
| Penn State Extension, Forest layers: the understory                                                                         | The height of the young trees                        |
| Appalachian State University, Temperate Deciduous Forest                                                                    | How deep most roots go, and the layer of dead leaves |

All were compared as text.

## Found and fixed

| Place                                               | What was wrong                                                                                                               | Level    | Fixed in                                               |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | -------- | ------------------------------------------------------ |
| `simplifies`                                        | It said the soil is four times as deep as the trees are high                                                                 | must     | Text                                                   |
| Steps 3 and 6                                       | No water or nitrogen could be seen in the ground, though the text tells of the roots                                         | must     | Moments of the steps, the way of the balls, and a test |
| Source on rot                                       | A quote ended before the end of the sentence                                                                                 | must     | Quote                                                  |
| Step “The trees breathe out”                        | It called a number measured that comes from a model based on measurements                                                    | must     | Text                                                   |
| Roots                                               | The roots of the trees behind the cut hung in the air without a trunk. After the first fix, one piece stuck out of the block | must     | Shapes, `simplifies` and the text of the part          |
| Step “Nitrogen goes round”                          | The open wood faded, so nitrogen seemed to climb the bark                                                                    | should   | Parts of the step                                      |
| Open trunk                                          | No source for sapwood and heartwood                                                                                          | should   | Source added                                           |
| Shrubs, ground in front, breath of trunks and roots | Left out without a word                                                                                                      | should   | `simplifies`                                           |
| Crown of the open tree                              | A gap at the cut                                                                                                             | can wait | Shapes                                                 |

## Not checked

- No drawing or photo was put side by side with the model.
- The pages of the sources were read through a reader that answers from copies. The raw pages were not seen.
- The motion was checked in the script, in the unit tests and in still pictures, not by watching it run.
- The corner close-up, the labels, the keyboard, a screen reader and the 2D pictures were not looked at. The frame rate on a real phone was not measured.
- After the fixes, only what had changed was looked at again.
- Soils at Hubbard Brook often have a pale gray band below the dark layer. The model leaves it out, because no source for it was read.
- No ecologist or forester has looked at the model.

## Later changes
