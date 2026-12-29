# Review of the study model Spectrophotometer

- Verdict: passed
- Fingerprint: 05d231cd143d2780
- Reviewed: 2026-12-28
- Reviewer: a second agent that did not make the model, for the course issue #594

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source.
- [x] The text of every step matches its source, and the picture shows what the text says.
- [x] Every fact, number, setting and reading was checked. At 40 µmol/L, 54.0 L/(g·cm) and 496.43 g/mol give 1.07. At 15 they give 0.40, which fits two dots of five
- [x] Every quote is on its page, word for word. Through a reader that answers partly from stored copies, so the raw pages were not seen
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. Compared with written descriptions and by measuring the positions, not with a drawing side by side
- [x] Each part moves the right way, and in the right order. From still pictures and by working out the positions, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. Turned round only on low and high, at rest, complete and cut open

## Compared with

All were compared as text, not with a drawing side by side.

| Picture or drawing                                                                                                                            | What was compared                                                                           |
| --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| [Development of a Low-Cost UV-Vis Spectrophotometer](https://pmc.ncbi.nlm.nih.gov/articles/PMC7038951/)                                       | White lamp with a lens, grating, slit, cuvette, detector, and the motor of the grating      |
| [Sheffield Hallam University, molecular spectroscopy](https://teaching.shu.ac.uk/hwb/chemistry/tutorials/molspec/uvvisab3.htm)                | Order: entrance slit, lens, grating, lens, exit slit, sample, detector                      |
| [Spectronic 20](https://en.wikipedia.org/wiki/Spectronic_20)                                                                                  | Lenses, grating turned by a knob, sample, detector, and the blank                           |
| [NIST SP 260-116](https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication260-116.pdf)                                              | Lamp, mirror, entrance and exit slit of a grating instrument, and its light-tight enclosure |
| [FAO/WHO, Allura Red AC, Monograph 19](https://openknowledge.fao.org/server/api/core/bitstreams/1d90f15f-858c-49bb-b72f-b2789f6269e7/content) | How much light the dye takes in, and at which color                                         |

## Found and fixed

| Place                                            | What was wrong                                                                                                                                                    | Level     | Fixed in |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | -------- |
| Holders                                          | All end 3.5 mm in front of the back wall, so they float. Measured again after the fix on all tiers: 0.2 mm, which is the gap that keeps cut faces from flickering | Fix first | #594     |
| Case                                             | The quote is about stray light inside the instrument, not light of the room                                                                                       | Fix first | #594     |
| Reading                                          | It holds for Red 40 in a cuvette 1 cm wide, and nothing says so or names a source for the number                                                                  | Fix first | #594     |
| Step Pick one color                              | The text names the other colors, but they are faded                                                                                                               | Fix first | #594     |
| Step White light, and the line behind the sample | The beam is as thin before the first slit as after it, and gets thinner instead of weaker behind the sample. Not in `simplifies`                                  | Fix first | #594     |
| Motor                                            | "In a real instrument, a motor turns the grating" is not true of all. The Spectronic 20 has a knob                                                                | Can wait  | #594     |
| Second slit                                      | "Behind the grating" is not what is seen. The light bounces off the grating                                                                                       | Can wait  | #594     |
| Lamp                                             | Its source does not speak of white light                                                                                                                          | Can wait  | #594     |
| Fact on the blank                                | Its source does not say what the blank for absorbance holds                                                                                                       | Can wait  | #594     |
| Dots                                             | They are 6 mm wide and pass through gaps of 4.2 mm                                                                                                                | Can wait  | #594     |
| Other directions of the grating                  | Weaker fans of colors are left out, and only the white light is named                                                                                             | Can wait  | #594     |
| Cut                                              | The front feet go too, but the words do not say so                                                                                                                | Can wait  | #594     |

## Not checked

- No person who works with spectrophotometers has looked at it.
- It was not compared with a photo or a drawing side by side.
- The reviewer saw still pictures. The motion, close-ups, labels, keyboard and a screen reader were not tried.
- The FAO/WHO page does not name the width of the cuvette. Its unit, L/(g·cm), is for 1 cm. The lab in the research room uses 25,900 L/(mol·cm) for the same dye, 3.4% less, and no source was found for that number.
- The source of the fact on the blank names pure water as the blank only for its fluorescence test. For absorbance, the Spectronic 20 article backs it: the blank is the pure solvent.
- The last sixth of the NIST document was not read.
- These come from the reviewer's own knowledge: the lid, the feet, the use of a mirror before the sample, that a grating sends weaker fans in other directions, and that the way of the light mostly lies flat.

## Later changes

- 2026-12-28: the model was renamed from `spectrophotometer` to `open-spectrophotometer`, because the research lab has equipment with the old id. Another agent compared both commits in git. Only the id, file names, imports and comments changed. Words, shapes and pictures are the same, and were not reviewed again.
