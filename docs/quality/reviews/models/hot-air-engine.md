# Review of the study model Stirling engine

- Verdict: passed
- Fingerprint: 9b946da726eb5cf7
- Reviewed: 2026-12-29
- Reviewer: a second agent that did not make the model, for the course issue #597

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source. Colors, frame, rods and the wall of the can describe this model and name no source
- [x] The text of every step matches its source, and the picture shows what the text says. Positions and pressures were calculated at the moment of each step. In the complete view the can hides the air
- [x] Every fact, number, setting and reading was checked. 15 mJ a turn gives 15 to 75 mW at 60 to 300 turns a minute. The 15 mJ is made up, and `simplifies` says so
- [x] Every quote is on its page, word for word. Through a reader that partly used stored copies, so the raw pages were not seen
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. Compared with text, not with a drawing. The can is taller than in real engines, and `simplifies` says so
- [x] Each part moves the right way, and in the right order. The displacer is a quarter of a turn ahead of the piston, both strokes give work, and the air streams against the displacer. From calculated positions and still pictures, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. Turned round only on low and high, at rest, complete and cut open. After the last fix, only the steps `over` and `return` were looked at again, transparent and cut open

## Compared with

All were compared as text.

| Source                                                         | What was compared                                                                                |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Ohio University, Gamma Type Stirling Engines                   | Two separate cylinders, a very wide displacer, an engine on a coffee cup                         |
| Animated Engines, Low Temperature Differential Stirling Engine | Short, wide can, short stroke, small cylinder on the top plate                                   |
| Romanelli, arXiv 2003.07157                                    | Loose displacer, closed cycle, pressure of the room on the piston, a quarter of a turn           |
| University of British Columbia, Physics 420                    | Loose displacer, sealed piston, a quarter of a turn                                              |
| Westminster University, Displacer Type Stirling Engine         | The displacer only moves the air, a quarter of a turn                                            |
| University of Alberta, thesis of C. Stumpf                     | A quarter of a turn. It is unclear on which part leads, so that was calculated from the pressure |

## Found and fixed

F1 to F12 are from the first round, R1 to R3 from the second. A third check found nothing more.

| Place                            | What was wrong                                                                                | Level        | Fixed in                                                     |
| -------------------------------- | --------------------------------------------------------------------------------------------- | ------------ | ------------------------------------------------------------ |
| F1, fact 1                       | It said that only heat goes in and out. Work comes out too                                    | Fix first    | #597                                                         |
| F2, fact 2                       | It said that every engine needs a hot and a cool place. That is true of heat engines          | Fix first    | #597                                                         |
| F3, parts and steps              | The loose displacer, the close piston and the pressure of the room were not on the cited page | Fix first    | #597. Two sources added                                      |
| F4, steps `push` and `back-in`   | Only one stroke seemed to do work                                                             | Should fix   | #597                                                         |
| F5, can                          | Much taller than in real engines, and not said                                                | Should fix   | #597, in `simplifies`                                        |
| F6, `simplifies`                 | It did not say how slow the picture is                                                        | Should fix   | #597. About 7 turns a minute                                 |
| F7, air balls                    | Always as many red as blue ones, while the text says "most of the air"                        | Should fix   | #597, in `simplifies`                                        |
| F8, hot water                    | Blue, like the cool air                                                                       | Should fix   | #597. Now pale green                                         |
| F9, purple balls                 | They lay away from the edge when the displacer was at the top or bottom                       | Nice to have | #597. They shrink there                                      |
| F10, cutaway                     | Air balls hung in empty space in front of the cut                                             | Should fix   | #597. Red and blue balls are cut                             |
| F11, step `back-in`              | The air of the room was called "stronger"                                                     | Nice to have | #597                                                         |
| F12, safety                      | Nothing says that hot water can scald                                                         | Nice to have | Not added. A safety sentence needs the sign-off of the owner |
| R1, purple balls                 | After the fix of F9 they moved along with the displacer, not against it                       | Fix first    | #597, with a test                                            |
| R2, cutaway, `over` and `return` | After the fix of F10 the stream around the displacer could hardly be seen                     | Should fix   | #597. The purple balls are not cut                           |
| R3, source `students`            | The title was not on the page                                                                 | Nice to have | #597                                                         |

## Not checked

- The raw pages of the sources, and a photo, drawing or measured size of a real engine
- The model while it runs, the frame rate on a phone, a screen reader used by a person
- Collisions on the medium and high tier, except those of the air balls. On low, all parts were checked at 24 moments
- A look by a mechanic or a physics teacher
