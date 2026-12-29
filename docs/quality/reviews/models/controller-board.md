# Review of the study model Microcontroller board

- Verdict: passed
- Fingerprint: 4304c6f504a0655d
- Reviewed: 2026-12-29
- Reviewer: a second agent that did not make the model, for the course of #666

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match their source. The sensor, the motor, the wires and the stand are our own design and name none
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked
- [x] Every quote is on its page, word for word. All pages were read through a reader that gives extracts, so punctuation is not certain
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. The owner was shown pictures of the model, whole and cut open, with links to the pictures named below, and answered on 2026-12-29 that they match. The agents compared written descriptions only.
- [x] Each part moves the right way, and in the right order. From the script, its tests and still pictures
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier

## Compared with

| Picture or drawing                                                                                                                                | What was compared                   |
| ------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| [Photo of an Arduino Uno](https://commons.wikimedia.org/wiki/File:Arduino_Uno_-_R3.jpg), by the owner                                             | Shape and place of the parts        |
| [Photo of an Uno with a square chip](https://commons.wikimedia.org/wiki/File:ArduinoUnoSMD.jpg), by the owner                                     | Shape and place of the parts        |
| [SparkFun, Driving a motor](https://learn.sparkfun.com/tutorials/sik-experiment-guide-for-arduino---v32/experiment-12-driving-a-motor), text only | Diode, motor, transistor and supply |
| [Arduino UNO R3, reference manual](https://docs.arduino.cc/resources/datasheets/A000066-datasheet.pdf), text only                                 | List of the parts of the board      |

## Found and fixed

| Place        | What was wrong                                                                 | Level     | Fixed in |
| ------------ | ------------------------------------------------------------------------------ | --------- | -------- |
| Load wires   | One wire led past the motor and the diode, a short circuit                     | Fix first | #666     |
| Transistor   | The words “open” and “closed” said the opposite of what they mean for a switch | Fix first | #666     |
| Diode        | Its source showed another place for the diode                                  | Fix first | #666     |
| Return wire  | It met the metal tab of the transistor                                         | Improve   | #666     |
| `simplifies` | Missing wires, resistors and legs were not listed                              | Improve   | #666     |

## Not checked

- No agent has opened the pictures. That comparison is the owner's alone.
- A look by an electronics engineer.

## Later changes

- 2026-12-29: a new reviewer, who did not make the model, read every quote on its page again. One joined the title of a slide with a line under it. It was replaced by a full sentence of the same lecture, and the reviewer confirmed it. The shapes did not change. Only the comparison with a photo or drawing is open.
