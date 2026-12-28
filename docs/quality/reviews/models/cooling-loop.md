# Review of the study model Cooling system

- Verdict: passed
- Fingerprint: 1a5236899783784a
- Reviewed: 2026-12-28
- Reviewer: a second agent that did not make the model, for the pull request #REPLACE-PR

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source. `wall`, `wide-pipe`, `thin-pipe`, `case`, `motor`, `piston`, `hot-pipe` and `air` name no source and were judged from general knowledge
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked. The model states no measurements. Its one fact follows from the page of Carrier
- [x] Every quote is on its page, word for word. Through a reader that answers partly from copies of the pages, so the raw pages were not seen
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. With the written descriptions in the sources and by working out the shapes, not with a drawing side by side
- [x] Each part moves the right way, and in the right order. From still pictures, the code and the tests, not by watching it run. The direction of the outdoor fan was worked out from the angle of its blades. The warm liquid shows no movement, and `simplifies` says so
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. Turned round on low and high, complete and cut open at rest

## Compared with

| Picture or drawing                                                                                                                                | What was compared                                                                                              |
| ------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| [Penn State, How Air Conditioners Work](https://courses.ems.psu.edu/egee102/node/2426)                                                            | Order of the four stages, where heat goes in and out, pressure and temperature at the compressor and the valve |
| [Carrier, How Do Air Conditioners Work?](https://www.carrier.com/us/en/residential/hvac-resources/air-conditioners/how-do-air-conditioners-work/) | What stands indoors and outdoors, the two fans, water on the cold coil                                         |

Both were compared as text.

## Found and fixed

| Place                  | What was wrong                                                         | Level     | Fixed in    |
| ---------------------- | ---------------------------------------------------------------------- | --------- | ----------- |
| `fan`                  | Its blades pushed the air down, against the arrows                     | Fix first | #REPLACE-PR |
| `compressor`           | Its feet ended above the floor                                         | Fix first | #REPLACE-PR |
| `simplifies`           | Nothing on ducts, holders, the drive of the piston, or the warm liquid | Fix first | #REPLACE-PR |
| `wide-pipe`            | The foam began halfway to the wall                                     | Can wait  | #REPLACE-PR |
| `hot-pipe`, `hot-coil` | Small gaps at the joints                                               | Can wait  | #REPLACE-PR |
| `refrigerant`          | White bubbles were not explained                                       | Can wait  | #REPLACE-PR |

## Not checked

- No heating and cooling technician has looked at it.
- It was not compared with a photo, a drawing or a real unit side by side.
- The reviewer saw still pictures. The motion, the labels, the keyboard and a screen reader were not tried.
- The model was not looked at in the room.

## Later changes
