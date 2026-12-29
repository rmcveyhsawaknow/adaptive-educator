# Review of the study model Induction motor

- Verdict: passed
- Fingerprint: a96d2a194fbdf2f6
- Reviewed: 2026-12-29
- Reviewer: a second agent that did not make the model, for the course of #655

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match their source. One thing was not found in the readable part of a source: air that flows along the fins. The shapes are our own design, and `simplifies` says so
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked
- [x] Every quote is on its page, word for word. Through a reader that gives extracts
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. The owner was shown pictures of the model, whole and cut open, with links to the pictures named below, and answered on 2026-12-29 that they match. The agents compared written descriptions only.
- [x] Each part moves the right way, and in the right order. From the script, its tests and still pictures
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier

## Compared with

| Picture or drawing                                                                                                                                                                     | What was compared                                                                |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| [Photo of a motor cut open, Technical Museum Vienna](<https://commons.wikimedia.org/wiki/File:TMW_50906_Schnittmodell_einer_Drehstrommaschine_(Asynchronmaschine).jpg>), by the owner  | Shape and place of the parts                                                     |
| [Photo of stator and rotor](https://en.wikipedia.org/wiki/File:Stator_and_rotor_by_Zureks.JPG), by the owner                                                                           | Shape and place of the parts                                                     |
| [WEG, Specification of electric motors](https://static.weg.net/medias/downloadcenter/ha0/h5f/WEG-motors-specification-of-electric-motors-50039409-brochure-english-web.pdf), text only | Frame, end shields, bearings, fan, fan cover, terminal box, shaft and both cores |
| [US Navy, NEETS module 5](https://www.tpub.com/neets/book5/18c.htm), text only                                                                                                         | Cage, air gap and slip                                                           |

## Found and fixed

| Place                      | What was wrong                                                                                           | Level     | Fixed in |
| -------------------------- | -------------------------------------------------------------------------------------------------------- | --------- | -------- |
| Reading of the rotor speed | It kept a slip of 3% at every frequency. At the same torque, the lag in turns a minute stays the same    | Fix first | #655     |
| Step `falls-behind`        | The strips passed the white mark too rarely, and later the mark lay under a strip                        | Fix first | #655     |
| Sources of eight parts     | The guide did not describe their shapes. The WEG brochure names them                                     | Fix first | #655     |
| Ends of the coils          | The three phases ran through each other                                                                  | Improve   | #655     |
| Step `field-turns`         | In the transparent view, the solid core hid the field                                                    | Improve   | #655     |
| Fan cover                  | The slit where the air leaves was almost closed                                                          | Improve   | #655     |
| `simplifies`               | Currents that travel with the field, the missing wires and grille, and cages of aluminum were not listed | Improve   | #655     |

## Not checked

- No agent has opened the pictures. That comparison is the owner's alone.
- The running motor, watched on a screen. The reviewer judged it from the script, the code and still pictures.

## Later changes

- 2026-12-29: a new reviewer, who did not make the model, looked at step `falls-behind` again. The white mark is clear of the strips in the transparent and the cutaway view, on every tier. While the motor runs, the solid core hides the mark in the transparent view, and the 2D mode shows stills. The text now holds in each case, in the wording that the reviewer gave.
- 2026-12-29: step `stays-cool` names two more sources, WEG and ABB. ABB says that a fan on the shaft cools less at lower speeds. The reviewer confirmed the quote. The shapes did not change. Only the comparison with a photo or drawing is open.
