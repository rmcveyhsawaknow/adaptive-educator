# Review of the study model motor-starter

- Verdict: passed
- Fingerprint: 03e2bf524e970811
- Reviewed: 2026-12-29
- Reviewer: https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH, a separate review agent. Not the maker

## Points

- [x] The name and description of every part match its source. Parts without one are named under "Not checked"
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked
- [x] Every quote is on its page, word for word
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. Compared as text only
- [x] Each part moves the right way, and in the right order
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. After the fixes, only steps 3 and 4, and step 5 cut open

## Compared with

| Picture or drawing                                                                                                                           | What was compared                                                                                                              |
| -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| [Wikipedia, Contactor](https://en.wikipedia.org/wiki/Contactor)                                                                              | The coil pulls the moving core and moves the contact, a spring returns it, silver contacts, wear by sparks, auxiliary contacts |
| [Wikipedia, Motor controller](https://en.wikipedia.org/wiki/Motor_controller)                                                                | The heater gets hotter with the current of the motor, the strip bends and trips, electronic relays                             |
| [DigiKey, start-stop circuit](https://forum.digikey.com/t/introduction-to-the-3-wire-start-stop-circuit/39176)                               | Holding contact beside the start button, stop has priority, an overload opens the circuit, reset button                        |
| [Control.com, trip classes](https://control.com/technical-articles/overcurrent-protection-motor-starter-trip-classes-for-industrial-motors/) | Six times the current at the start, and the seconds of the class                                                               |

All were compared as text.

## Found and fixed

| Place              | What was wrong                                                           | Level         | Fixed in         |
| ------------------ | ------------------------------------------------------------------------ | ------------- | ---------------- |
| `trip-contact`     | It began to open while the coil still had current                        | Stops release | 03e2bf524e970811 |
| `sources`          | The quote on trip classes had a full stop that is not on the page        | Stops release | 03e2bf524e970811 |
| `holds-itself`     | The current through the holding contact was not lit                      | Fix first     | 03e2bf524e970811 |
| `simplifies`       | The spring of the small contact, and the balls that run past the heaters | Can wait      | 03e2bf524e970811 |
| `too-much-current` | A small overload takes minutes, not only seconds                         | Can wait      | 03e2bf524e970811 |

## Not checked

Judged from general knowledge, without a source: the fixed core and its E shape, the path of the field lines, that the reset button comes out after a trip, the carrier, the terminals, the wires and their colors, the slider, both cases, the dial, the plate, "after the cause has been found", and that a motor that has tripped does not start again by itself, which follows from the circuit. No photo or drawing was opened, so exact shapes and sizes are open. Pages were read as stored copies through a fetch tool. The turned pictures were looked at only before the fixes, on the low and high tier. The moving model was judged from code, tests and stills. No electrician has looked at it.

## Later changes
