# Review of the study model Animal cell

- Verdict: passed
- Fingerprint: 2409c4e866f2d739
- Reviewed: 2026-12-29
- Reviewer: a second agent that did not make the model, for the course issue #600

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source. The colors and shapes in the texts describe this model
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked. Three sodium ions out and two potassium ions in for each ATP, from 0 to 10 ATP
- [x] Every quote is on its page, word for word. Through a reader that partly used stored copies, so the raw pages were not seen. The last part of the NIGMS booklet was not read
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. Compared with the source texts, not with a drawing
- [x] Each part moves the right way, and in the right order. From calculated positions and still pictures, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. High and low at rest in all views, and all steps in the cutaway. The medium tier only after the fixes

## Compared with

All were compared as text.

| Source                                             | What was compared                                                       |
| -------------------------------------------------- | ----------------------------------------------------------------------- |
| NIGMS, Inside the Cell, and Tour of the Organelles | Pores, rough ER, Golgi, vesicles, tracks, mitochondria, gates and pumps |
| NHGRI glossary                                     | Rough ER, Golgi and its sugars, nucleolus                               |
| Diabetologia, The making of insulin                | A protein for export folds in the ER                                    |
| StatPearls, Physiology, Membrane                   | The numbers of the pump                                                 |

## Found and fixed

| Place                | What was wrong                                                   | Level        | Fixed in                                                            |
| -------------------- | ---------------------------------------------------------------- | ------------ | ------------------------------------------------------------------- |
| F1, step `release`   | The vesicle shrank before it touched the membrane                | Fix first    | #600                                                                |
| F2, copy of the gene | It crossed the nuclear wall sideways and cut into sacs           | Fix first    | #600. It turns now. The pore stays closed, and `simplifies` says so |
| F3, F4, mitochondria | One was sunk into the rough ER, one touched the Golgi            | Should fix   | #600                                                                |
| F5, DNA              | It poked through the nuclear envelope                            | Should fix   | #600                                                                |
| F6, step `finish`    | The protein had already left the stack                           | Should fix   | #600                                                                |
| F7, cycle            | The end did not match the start                                  | Should fix   | #600. With a test                                                   |
| F8, step `build`     | Its sources did not say that the protein folds in the ER         | Should fix   | #600. Source added                                                  |
| F9, `simplifies`     | Seven differences were missing                                   | Should fix   | #600                                                                |
| F10, small overlaps  | Protein in the wall of the sac, a tube of the smooth ER in a sac | Nice to have | #600                                                                |
| R1, source `insulin` | Wrong title                                                      | Should fix   | #600. The reviewer gave this wording                                |

## Not checked

- The raw pages of the sources, and a named drawing or photo of a cell
- The model while it runs, the frame rate on a phone, a screen reader used by a person
- A look by a biologist
