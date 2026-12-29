# Review of the study model Microphone and oscilloscope

- Verdict: passed
- Fingerprint: bd4f2f27fdcd8847
- Reviewed: 2026-12-29
- Reviewer: a second agent that did not make the model, for the course issue #599

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source. Grille, case, stand, cable, box, board and signal say only what is seen and name no source
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked. The reading is half the setting: 2 to 40 gives 1 to 20 kHz. The voltage follows the speed of the coil
- [x] Every quote is on its page, word for word. Through a reader that used stored copies, so the raw pages were not seen. The last part of the text of Tektronix was not read
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. Compared with the source texts, not with a drawing
- [x] Each part moves the right way, and in the right order. From calculated positions and still pictures, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. All views and steps on high, two steps in the cutaway on every tier, and the turned sheet. After the fixes, the cutaway on high and low

## Compared with

All were compared as text.

| Source                                              | What was compared                                                              |
| --------------------------------------------------- | ------------------------------------------------------------------------------ |
| University of Illinois, Physics 406, Lecture 13     | Diaphragm, coil and magnet, and that the voltage goes with the speed           |
| Tektronix, XYZs of Oscilloscopes                    | Order of amplifier, converter, memory and screen, what the axes and knobs mean |
| MIT, Sampling and Aliasing                          | The limit at half the sampling rate                                            |
| National Instruments, Field Wiring, copy at Boulder | That cables pick up noise                                                      |

## Found and fixed

| Place                | What was wrong                                                          | Level        | Fixed in                                                                    |
| -------------------- | ----------------------------------------------------------------------- | ------------ | --------------------------------------------------------------------------- |
| F1, step `cable-run` | Its source was missing                                                  | Fix first    | #599. Source added, "small" removed                                         |
| F2, coil             | It was not joined to the diaphragm                                      | Fix first    | #599                                                                        |
| F3, diaphragm        | Its edge hung free                                                      | Should fix   | #599. Held between two rings, and `simplifies` says that it slides          |
| F4, magnet           | Most of the coil was outside the gap                                    | Should fix   | #599                                                                        |
| F5, signal path      | No wire from the coil to the cable, and a gap at the socket             | Should fix   | #599. The wires from the coil to the edge are named in `simplifies`         |
| F6, step `amplify`   | The dots did not get larger                                             | Should fix   | #599                                                                        |
| F7, knobs            | Not all four set the squares                                            | Should fix   | #599                                                                        |
| F8, `simplifies`     | Thick wires, few turns, rings that stop and the low rate were missing   | Should fix   | #599                                                                        |
| F9, rings            | They were out of step with the diaphragm                                | Nice to have | #599                                                                        |
| F10, words           | Ocher, pale gray, and a memory that no step spoke of                    | Nice to have | #599                                                                        |
| R1, signal           | The dots on the cable are larger than those that stand for more voltage | Should fix   | #599. The text now speaks of the board only. The reviewer gave this wording |

## Not checked

- The raw pages of the sources, and a photo or drawing of a real microphone or oscilloscope
- The model while it runs, the frame rate on a phone, a screen reader used by a person
- A look by a technician or physics teacher
