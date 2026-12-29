# Review of the study model Processor board

- Verdict: changes needed
- Fingerprint: 4fc7728475df281b
- Reviewed: 2026-12-28
- Reviewer: a second agent that did not make the model, for the course of #665

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source. The board and its stand are our own design, and `simplifies` says so
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked
- [x] Every quote is on its page, word for word. Through a reader that gives extracts
- [ ] Each part is in the right place and has the right shape, compared with a named picture or drawing. No drawing could be opened, only the text and labels of two
- [x] Each part moves the right way, and in the right order. From the script and still pictures
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier

## Compared with

| Picture or drawing                                                                                                                                        | What was compared                                                                                                                  |
| --------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| [I. J. Wassell, Introduction to Processor Architecture](https://www.cl.cam.ac.uk/teaching/2627/DigElec/Micro_26.pdf), slides 4 to 7, text and labels only | Counter to program memory, control unit to the other parts, two registers to the arithmetic unit, its result back to the registers |
| [R. Lawrence, Computer Organization](https://cmps-people.ok.ubc.ca/rlawrenc/teaching/122/Notes/122_7_ComputerOrganization.pdf), page 9, labels only       | The same blocks. That drawing has one shared bus instead                                                                           |

## Found and fixed

| Place        | What was wrong                                              | Level     | Fixed in |
| ------------ | ----------------------------------------------------------- | --------- | -------- |
| Data wires   | 4 and 5 wires carried an order of 8 bits. Now 8 do          | Fix first | #665     |
| Data wires   | They crossed each other at a corner                         | Improve   | #665     |
| Steps        | The inside of working chips faded and looked black          | Improve   | #665     |
| Third fact   | It was true only for an add order                           | Improve   | #665     |
| `simplifies` | Missing ways, wire ends and the slow picture were not named | Improve   | #665     |

## Not checked

- To close the open point, someone has to compare the arrangement with the drawing on slides 4 to 7.
- The last build after this review changed only sentences in `simplifies` that the reviewer had asked for.
- No computer engineer has looked at the model.
