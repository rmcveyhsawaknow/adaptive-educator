# Review of the study model Two-stage gearbox

- Verdict: passed
- Fingerprint: 1135c334157c1145
- Reviewed: 2026-12-29
- Reviewer: a second agent that did not make the model, for the course of #651

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match their source
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked. There are no settings or readings
- [x] Every quote is on its page, word for word, as far as a reader that gives extracts can show
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. The owner was shown pictures of the model, whole and cut open, with links to the pictures named below, and answered on 2026-12-29 that they match. The agents compared written descriptions only.
- [x] Each part moves the right way, and in the right order. From the script, its tests and still pictures
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier

## Compared with

| Picture or drawing                                                                                                         | What was compared                 |
| -------------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| [Photos of a gearbox cut open for training](https://tech-labs.com/node/1049), by the owner                                 | Shape and place of the parts      |
| [Gearing, NASA RP-1152](https://fab.cba.mit.edu/classes/865.18/mechanisms/gears/nasa-gearing.pdf), text only               | The push of the teeth, the losses |
| [Gear units 5010en, Siemens](https://cache.industry.siemens.com/dl/files/502/45171502/att_866832/v1/5010en.pdf), text only | Bearings, seals and oil           |

## Found and fixed

| Place                   | What was wrong                                                                                                    | Level         | Fixed in |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------- | -------- |
| Who holds the shafts?   | It said that the slow shaft carries the most. It carries the largest torque, not the largest load on its bearings | Stops release | #651     |
| Weak spots              | The rings sat on the outer edge of each step, not in the corner where cracks start                                | Stops release | #651     |
| Bolts                   | On the low tier, three were drawn, and the text says six                                                          | Stops release | #651     |
| Second fact             | The loss is 0.5 to 3%, not 1 to 3%                                                                                | Stops release | #651     |
| Bearings, covers, seals | They cut into each other, and the seals did not touch the shafts                                                  | Fix first     | #651     |
| Balls                   | They hung in the air where their rings were cut away                                                              | Fix first     | #651     |
| White marks             | They could not be seen at the first step. Each shaft now has a white line                                         | Fix first     | #651     |
| Oil drops               | They went through the second small gear. On the low tier, they were on one side only                              | Fix first     | #651     |
| What is simplified      | The oil pump of such a box and the joint of the housing were missing                                              | Fix first     | #651     |

After the second look, the drops, the place of the upper arrow and one sentence on the bearings were changed to the reviewer's wording, and not read again.

## Not checked

- No agent has opened the pictures. That comparison is the owner's alone.
- The last parts of the long PDF files, and the efficiency of helical gears in the NASA table.
- The model in motion.
- A look by a mechanical engineer.
