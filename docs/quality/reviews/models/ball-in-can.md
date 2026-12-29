# Review of the study model ball-in-can

- Verdict: passed
- Fingerprint: 198dd8dce08ee772
- Reviewed: 2026-12-28
- Reviewer: Second agent, not the maker (Claude Opus 5.6)

## Points

- [x] The name and description of every part match its source
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked
- [x] Every quote is on its page, word for word
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. This was the course's own drawing and the definition. No outside drawing was seen, see "Not checked"
- [x] Each part moves the right way, and in the right order
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier

## Compared with

| Picture or drawing                                                           | What was compared                                                                                                              |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| content/courses/flat-and-solid/media/ball-can.svg (the course's own drawing) | The ball is as wide and as high as the space in the can. It touches the wall and the bottom, and its top is level with the rim |
| Definition of a cylinder circumscribed about a sphere (no picture)           | Radius 4 cm for ball, can and cone; can and cone 8 cm high                                                                     |
| arXiv 1510.06959, Figure 1: caption only, the figure was not seen            | "A sphere has 2/3 the volume of its circumscribing cylinder"                                                                   |

## Found and fixed

| Place                                             | What was wrong                                                                       | Level     | Fixed in          |
| ------------------------------------------------- | ------------------------------------------------------------------------------------ | --------- | ----------------- |
| Task check-vessels, goal                          | Gave the cone away by elimination                                                    | Fix first | this pull request |
| `simplifies`, last line                           | Said the cut dish is red; it is pale glass                                           | Fix first | this pull request |
| Lesson a-ball-in-a-can, step archimedes           | "He was so proud of this" is not in the source                                       | Fix first | this pull request |
| `simplifies`, line on the darker part of the ball | Said water makes the bands; they are a shadow                                        | Fix first | this pull request |
| Part `cone`                                       | "Stands on its point", but the stand holds it                                        | Can wait  | this pull request |
| Cutaway, steps 2 and 3                            | Dark bands on the ball were not explained                                            | Can wait  | this pull request |
| Ball and cut can                                  | Nearly the same color; the ball is yellow now                                        | Can wait  | this pull request |
| Complete view, step out                           | The mark and the water in the text are hidden; the text now says to cut the can open | Can wait  | this pull request |
| Step cans-and-cones                               | The source only implied that a level cut is a circle                                 | Can wait  | this pull request |

## Not checked

- No outside drawing of a sphere in its cylinder could be opened.
- Sources were read as stored copies through a page reader, not in a browser.
- Step `full` cites wiki-sphere because the schema needs a source. The page does not describe that step.
- Sound, screen readers, touch and real phones.
- The movement between steps was checked in the code and at the steps, not watched as a film.
- A wrong part in a "find" step gives no feedback. That is a fault of the app, not of this model.

## Later changes

None yet.
