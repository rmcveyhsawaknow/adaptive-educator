# Review of the study model Quantum computer refrigerator

- Verdict: passed
- Fingerprint: e5c21a20689bfa72
- Reviewed: 2026-12-28
- Reviewer: a second agent that did not make the model, for the course issue #685

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source. Some details come from the reviewer's own knowledge or were not looked up one by one. They are under "Not checked"
- [x] The text of every step matches its source, and the picture shows what the text says. In step 5 the pulse has passed the first of three attenuators, and the text says "on its way"
- [x] Every fact, number, setting and reading was checked. There are no settings or readings. The values in °C and °F were worked out, not looked up
- [x] Every quote is on its page, word for word. Through a reader that answers partly from stored copies, so the raw pages were not seen. For the second quote from Bluefors, the reader confirmed the exact phrase and did not show the whole sentence
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. Compared with the written descriptions in the sources and by working out the positions, not with a drawing side by side
- [x] Each part moves the right way, and in the right order. From still pictures and by working out the positions, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. Turned round only on low and high, at rest, complete and cut open. After that, only words changed

## Compared with

| Picture or drawing                                                                                                                                               | What was compared                                                                                                          |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| [Fermilab, Cryogenics lecture](https://indico.fnal.gov/event/60408/sessions/22939/attachments/170007/228411/USQIS_SummerSchool_Cryogenics_Hollister.pdf)         | Order and temperature of the five stages, which liquid floats, where helium-3 becomes a liquid and where it is pumped away |
| [Bluefors, Components of the Dilution Refrigerator Measurement System](https://bluefors.com/stories/components-of-the-dilution-refrigerator-measurement-system/) | Vacuum can on the top flange, three shields, pulse tube with two stages, cooling of the lower plates before the start      |
| [Krinner and others, Engineering cryogenic setups](https://doi.org/10.1140/epjqt/s40507-019-0072-0)                                                              | Heat shields, attenuators on three plates, amplifier at 4 kelvin, 124 lines for 50 qubits                                  |

All three were compared as text.

## Found and fixed

| Place                   | What was wrong                                                                                         | Level         | Fixed in |
| ----------------------- | ------------------------------------------------------------------------------------------------------ | ------------- | -------- |
| 4 kelvin plate          | It said that the pulse tube can't cool any lower plate. It does, before the helium-3 starts to flow    | Stops release | #685     |
| Mixing chamber          | "Two kinds of liquid helium" hid that the dark liquid is mostly ordinary helium with a little helium-3 | Stops release | #685     |
| Size                    | "About ten times this size" had no source and gave a can that is too large                             | Fix first     | #685     |
| Step Helium-3 goes down | The pipe and the upper plates that the text names were faded                                           | Fix first     | #685     |
| Pipe down               | It enters the pot of the still, and nothing said that the two streams stay apart. Now in `simplifies`  | Fix first     | #685     |
| Pipe up                 | It starts above the light liquid. A real one starts in the dark liquid. Now in `simplifies`            | Fix first     | #685     |
| Pulse                   | One ball stood for the pulse that turns a qubit and the one that reads it. Now in `simplifies`         | Fix first     | #685     |
| Attenuators             | No source was found for "steel". They are now "metal"                                                  | Fix first     | #685     |
| Fact on heat            | It gave heat as the only reason for the cold                                                           | Can wait      | #685     |
| Step A pulse goes down  | The text read as if all three attenuators were passed                                                  | Can wait      | #685     |
| Shields and still       | A fourth shield in some machines and the heater of the still were not mentioned. Now in `simplifies`   | Can wait      | #685     |
| 4 kelvin plate          | Its sources did not name Bluefors, which backs the new sentence                                        | Can wait      | #685     |

## Not checked

- No person who works with dilution refrigerators has looked at it.
- It was not compared with a photo, a drawing or a real refrigerator side by side.
- The reviewer saw still pictures. The motion, the close-ups, the labels, the keyboard and a screen reader were not tried.
- These come from the reviewer's own knowledge and not from an opened source: the dark liquid is mostly helium-4, the pipe up starts in the dark liquid, the still has a heater, and a real one can be taller than a person.
- These were not looked up one by one in the sources: that the heat exchangers and the holder of the chip are copper, the silver powder and coiled pipes in real heat exchangers, the bends in real wires, the magnetic shield and the filters around the chip, how the pulse tube squeezes its gas, and that air is solid at 50 kelvin. The reviewer knows of nothing against them.

## Later changes
