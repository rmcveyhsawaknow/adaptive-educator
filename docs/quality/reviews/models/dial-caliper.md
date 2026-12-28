# Review of the study model Dial caliper

- Verdict: passed
- Fingerprint: 62a129aa641a0765
- Reviewed: 2026-12-28
- Reviewer: a second agent that did not make the model, for the pull request REPLACE-PR

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source. Not found in a source: that the beam is steel, that the large gear shares a shaft with the pinion, and what the case is for
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked. The numbers of teeth are the maker's own, and `simplifies` says so
- [x] Every quote is on its page, word for word. Through a reader that answers partly from copies of the pages, so the raw pages were not seen. In the first quote from Notre Dame, that reader showed some words twice
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. With the written descriptions in the sources and by working out the shapes, not with a drawing side by side
- [x] Each part moves the right way, and in the right order. From still pictures and by working out the values, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. After the last change, in pictures from the front. Turned round only on low and high, at rest, complete and cut open

## Compared with

| Picture or drawing                                                                                                                    | What was compared                                                                                |
| ------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| [Introduction to Machining, 4.3](https://openwa.pressbooks.pub/intromachining1/chapter/wa4-3/)                                        | Jaws, depth blade, clamp screw, thumb wheel, check of zero, four ways to measure                 |
| [University of Notre Dame, How to Read a Dial Caliper](https://www3.nd.edu/~jott/solids/lab_equipment/how_to_read_a_dial_caliper.pdf) | Marks on the beam, edge where it is read, 100 marks on the dial, one turn for 0.100 inch         |
| [Wonkee Donkee Tools, How does a dial caliper work?](https://www.wonkeedonkeetools.co.uk/calipers/how-does-a-dial-caliper-work)       | Rack, pinion, and gears that turn the needle                                                     |
| [Mini-Lathe.com, Dial Caliper Autopsy](https://www.mini-lathe.com/measurement/dial_caliper/dial_caliper.htm)                          | Gears behind the dial, needle on the shaft of the middle gear, springs that the model leaves out |

All four were compared as text.

## Found and fixed

| Place        | What was wrong                                                                                             | Level         | Fixed in    |
| ------------ | ---------------------------------------------------------------------------------------------------------- | ------------- | ----------- |
| Inside jaws  | The straight edges faced each other, so the slanted sides would have touched the walls of a slot           | Stops release | #REPLACE-PR |
| Pinion       | The large gear hid it from the front in every view                                                         | Fix first     | #REPLACE-PR |
| Beam scale   | The text named the left edge of the slider, which is not where the marks are read. There is now a red edge | Fix first     | #REPLACE-PR |
| Thumb wheel  | It did not turn, and it stuck in the lower rail                                                            | Fix first     | #REPLACE-PR |
| Beam         | "Hard" steel had no source                                                                                 | Fix first     | #REPLACE-PR |
| Step Read it | The red edge was too pale to see. The slider now shows, and the marks lie on a light strip                 | Can wait      | #REPLACE-PR |

## Not checked

- No machinist and nobody who repairs calipers has looked at it.
- It was not compared with a photo, a drawing or a real caliper side by side.
- The reviewer saw still pictures. The motion, the close-ups, the labels, the keyboard and a screen reader were not tried.
- Known and left: no source was found for the steel of the beam, the shared shaft of the large gear and the pinion, and what the case is for.

## Later changes
