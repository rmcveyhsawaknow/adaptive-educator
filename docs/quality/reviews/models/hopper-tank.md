# Review of the study model hopper-tank

- Verdict: passed
- Fingerprint: bd69c64c27cff077
- Reviewed: 2026-12-29
- Reviewer: Second agent, not the maker (Claude Opus 5.6). https://claude.ai/code/session_012bX6k5ba99t3r6ZWYpyay8

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source. The tank is made up, so no source describes its parts. They were checked against the shapes and sizes in the model
- [x] The text of every step matches its source, and the picture shows what the text says. The source backs the volume of a cone, not this tank. The heights in the steps were worked out again
- [x] Every fact, number, setting and reading was checked. The page gives V = ⅓Bh for cones and V = Bh for cylinders, which backs the one third. The heights 0, 0.75, 1.5, 2.5 and 3.5 meters follow from equal amounts of water in each second
- [x] Every quote is on its page, word for word. Both were found on the page itself on 2026-12-29. After the first one the page goes on with the fraction ⅓
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. The tank is made up, so this was the size of each part in its own text. No outside picture was seen, see "Not checked"
- [x] Each part moves the right way, and in the right order. From still pictures, the code and by calculation, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier

## Compared with

| Picture or drawing                                     | What was compared                                                                                     |
| ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| No outside picture. The sizes in the text of the model | Cone 2 m wide and 1.5 m high, wall 2 m high, half a ball with the radius 1 m, height marks 0 to 3.5 m |
| Illustrative Mathematics, Geometry, Unit 5 (text only) | A cone holds one third of a cylinder with the same base and height                                    |

## Found and fixed

| Place                                      | What was wrong                                                                        | Level     | Fixed in |
| ------------------------------------------ | ------------------------------------------------------------------------------------- | --------- | -------- |
| Water, steps `middle` and `full`, cut open | A second blue disk where the cone ends looked like another surface                    | Fix first | 9368c396 |
| Part `marks`                               | The text ended at 3 meters, the board has a mark at 3.5                               | Fix first | 9368c396 |
| Quote                                      | It stopped before the number and did not show the one third. A second quote was added | Fix first | 32b5e987 |
| `simplifies`                               | Did not mention the fast, even emptying, or the lid and pipes that stay whole         | Can wait  | 9368c396 |
| Falling water                              | Passed through the cone when the filling started                                      | Can wait  | 9368c396 |
| Sources                                    | Cited Wikipedia                                                                       | Can wait  | 9368c396 |
| `simplifies`, line on emptying             | Used "even" in two senses                                                             | Can wait  | 32b5e987 |

## Not checked

- No person who builds or runs tanks has looked at the model.
- No named photo or drawing of a real tank with a cone was compared.
- "A real tank of this size takes many minutes to fill" has no source of its own. It depends on the pipe.
- A real phone, touch and a screen reader.
- The motion was not watched as a film.

## Later changes

None yet.
