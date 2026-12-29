# Review of the study model Carts on an air track

- Verdict: passed
- Fingerprint: fd44098a861afd84
- Reviewed: 2026-12-29
- Reviewer: a second agent that did not make the model, for the course issue #595

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source. The mass of 200 g and the flag of 10 cm are marked as belonging to this model
- [x] The text of every step matches its source, and the picture shows what the text says. Positions and speeds were calculated at the moment of each step
- [x] Every fact, number, setting and reading was checked. 20 to 200 g·m/s, a gap about 200 times too large, a picture about six times too slow
- [x] Every quote is on its page, word for word. Through a reader that partly used stored copies, so the raw pages were not seen
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. Compared with text and numbers, not with a drawing. The width of the beam is inferred from the sides of real carts
- [x] Each part moves the right way, and in the right order. From calculated positions and still pictures, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. Turned round only on low and high, at rest, complete and cut open

## Compared with

All were compared as text.

| Source                                    | What was compared                                     |
| ----------------------------------------- | ----------------------------------------------------- |
| New York University, Motion 1 + 2         | Beam, holes, blower, one screw at one end             |
| New York University, Collisions           | Springs on the carts, gates and cards                 |
| University of Maryland, C5-11             | What the timer measures                               |
| MIT OpenCourseWare 8.01SC, chapter 15     | Elastic collisions, and equal masses                  |
| PASCO SF-9214, Rapid PH0362A, Edulab      | Three feet, size and mass of a cart, gap              |
| University of Toronto, Princeton, Physlab | Friction from the thin layer of air, lamps, the gates |

## Found and fixed

| Place                    | What was wrong                                                                                   | Level        | Fixed in                                  |
| ------------------------ | ------------------------------------------------------------------------------------------------ | ------------ | ----------------------------------------- |
| Blue cart and right stop | Its spring went 5 mm into the stop                                                               | Fix first    | #595, with a test                         |
| Step Compare             | Both carts stood still, while the text said that the momentum is the same                        | Fix first    | #595. A moment at which the blue one runs |
| Beam and carts           | About four times too wide for their length                                                       | Fix first    | #595. Now twice, and said so              |
| Feet                     | Four feet, where the cited page has three screws                                                 | Fix first    | #595                                      |
| Parts, facts             | 200 g and 10 cm were on no cited page. Speed was said where velocity is meant                    | Should fix   | #595                                      |
| `simplifies`             | The gap was said to be ten times too large. The speed of the picture was missing                 | Should fix   | #595                                      |
| Cutaway                  | Front holes and air balls hung in empty space                                                    | Should fix   | #595                                      |
| Lamps, stops, beam       | Lamps shone while the carts go back. The stop was faded at the launch. The carts "sat" on a beam | Nice to have | #595                                      |

## Not checked

- Frame rate on a phone, a screen reader used by a person
- Collisions of parts on the high tier
- A drawing or photo of a real track, and a look by a physics teacher
