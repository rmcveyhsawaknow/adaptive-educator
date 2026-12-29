# Review of the study model Cotton gin with wire teeth

- Verdict: passed
- Fingerprint: 20fd0b717cab86c4
- Reviewed: 2026-12-29
- Reviewer: An agent of session https://claude.ai/code/session_012bX6k8iB71kLZe7xCD4uBD that did not make the model

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source. The board has no source, because its text only describes this model. One small claim is not on its cited page, see "Not checked"
- [x] The text of every step matches its source, and the picture shows what the text says. In `turn`, the transparent view shows it, because the cut takes away the crank and the band. In `comb`, `stop` and `sweep`, the complete view shows only a closed box. From the front, the ribs show as separate bars, but one cannot look through the slots
- [x] Every fact, number, setting and reading was checked. The model has no settings or readings
- [x] Every quote is on its page, word for word. As reported by a reader that used stored copies, so the raw pages were not seen
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. With Whitney's descriptions in words only. No drawing was seen
- [x] Each part moves the right way, and in the right order. From the code, the test and still pictures, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. In still pictures. Turned round at rest on the low and the high tier, in the complete and cutaway views

## Compared with

All were compared as text.

| Picture or drawing                                                                                                        | What was compared                                                                                                                                                                     |
| ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Whitney's long description of the gin](https://founders.archives.gov/documents/Jefferson/01-27-02-0223), 28 October 1793 | Size of the cylinder, crank on its axis, teeth at 55 to 60 degrees to the tangent (55 here), slots, brush, its direction and speed, band and extra wheels, where seeds and fiber fall |
| [Whitney's short description](https://founders.archives.gov/documents/Jefferson/01-27-02-0225), 28 October 1793           | Leather band, brush turning against the cylinder and faster, seeds held back                                                                                                          |
| [Whitney to Jefferson](https://founders.archives.gov/documents/Jefferson/01-27-02-0407), 24 November 1793                 | Turned by hand by one man, 50 pounds a day                                                                                                                                            |
| [Editors' note on the drawing of 1793](https://founders.archives.gov/documents/Jefferson/01-27-02-0224)                   | Only that later drawings and models differ from Whitney's own drawing                                                                                                                 |

## Found and fixed

| Place                     | What was wrong                                                                                                              | Level      | Fixed in                                                                       |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------ |
| `simplifies`, teeth       | It said that Whitney wanted the rows of teeth less than half an inch apart. He wanted at least 7/16 of an inch between them | Must fix   | #1099. New text, with the distance between the teeth in a row                  |
| Part `band`, `simplifies` | The crossed rope was given as Whitney's. He used a leather band, and two extra wheels turned the brush the other way        | Must fix   | #1099. Both texts now say so                                                   |
| `simplifies`, people      | No source said that enslaved people worked at such gins                                                                     | Must fix   | #1099. New source, Whitney's letter, and a new fact                            |
| Part `frame`              | The cited page describes no cover and no legs                                                                               | Should fix | #1099. Named as a choice of this model                                         |
| `simplifies`, hopper      | The moving side, the wires that let seeds out and the wall below were not named                                             | Should fix | #1099                                                                          |
| Ribs, all tiers           | They looked like one solid plate in the steps `comb` and `stop`                                                             | Should fix | #1099. Light and dark in turn. `simplifies` says that real ribs all look alike |
| Ribs, ends                | The slots at the end walls were wider than a seed                                                                           | Should fix | #1099. A narrow rib at each wall                                               |
| Seeds, slots              | After the first change, the seeds of the low tier were narrower than a slot                                                 | Should fix | #1099. Slots of 7 mm and larger seeds on low                                   |
| Fact 1                    | The amount cleaned by hand had no time                                                                                      | Should fix | #1099                                                                          |
| Fact 2                    | The pages do not say that most people who planted and picked were enslaved                                                  | Should fix | #1099. New text                                                                |
| Fact on slave states      | Clumsy wording                                                                                                              | Should fix | #1099. It names the National Archives as the one who counts                    |
| Seeds on the board, low   | Some floated a little                                                                                                       | Note       | #1099                                                                          |
| One quote of Whitney      | It ended with a full stop where his sentence goes on                                                                        | Note       | #1099                                                                          |
| Hopper, high              | Two tiny white specks of cotton come through the left board                                                                 | Note       | Not changed                                                                    |

## Not checked

- No person who knows the subject has looked, such as a historian or someone who runs an old gin
- The shapes against a drawing, such as Whitney's of 1793 or the patent drawing. Only descriptions were read
- The raw pages. They were read through a tool that summarizes stored copies
- One claim without a cited page that says it: that the fiber holds on to the seed tightly. The New Georgia Encyclopedia speaks only of sticky seeds that are covered with fiber
- The motion as it runs, the model in the app, its labels and picking, the frame rate on a real device, the keyboard path and a screen reader. `npm run check:assets` was not run by the reviewer
- The course that will use the model. Whitney's letter uses an offensive word for the enslaved man, so the course should not quote that sentence

## Later changes
