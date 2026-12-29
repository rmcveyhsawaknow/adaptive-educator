# Review of the study model Shaft in a bearing

- Verdict: passed
- Fingerprint: 0597e10dbeaf7d7e
- Reviewed: 2026-12-28
- Reviewer: a second agent that did not make the model, https://claude.ai/code/session_012bX6k7zbYnQ4RfkeEy1wCM

The words, numbers and motion hold. The owner made the comparison of the shapes, because the agents could not open a picture.

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source. Some plain descriptions name no source: housing, shoulder, drive end, key, oil cup and bolts
- [x] The text of every step matches its source, and the picture shows what the text says. In the complete view, the housing hides what happens in its hole
- [x] Every fact, number, setting and reading was checked. All limits of H8/f7 at 25 mm and H7/p6 at 30 mm were worked out again from the table
- [x] Every quote is on its page, word for word. Through a reader that answers from copies of the pages, so the raw pages were not seen
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. The owner was shown pictures of the model, whole and cut open, with links to the pictures named below, and answered on 2026-12-29 that they match. The agents compared written descriptions only. The links led to collections of drawings and pictures, because no single good photo was found
- [x] Each part moves the right way, and in the right order. From still pictures and the code of the motion, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. Turned round only on low and high, at rest, complete and cut open

## Compared with

| Picture or drawing                                                                                                                                                                                                                          | What was compared                                                |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| [Drawings of plain bearings on Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:Drawings_of_plain_bearings), by the owner                                                                                                     | Shape and place of the parts                                     |
| [Pictures of plain bearings](https://commons.wikimedia.org/wiki/Category:Plain_bearings), by the owner                                                                                                                                      | Shape and place of the parts                                     |
| [ANSI B4.2 fit tables, King Saud University](https://faculty.ksu.edu.sa/sites/default/files/2_-_n7h6_ansi_b4_2_fit.pdf)                                                                                                                     | Limits and clearances of both fits                               |
| [Engineers Edge, Journal Bearings](https://engineersedge.com/lubrication/hydrodynamic_fluid_film_lubrication_journal_bearings.htm)                                                                                                          | Shaft at rest on the bearing, and lifted by the oil as it turns  |
| [GGB, press-fit installation](https://ggbearings.com/en/tribou/design-press-fit-installation) and [NHBB, Bearing Installation](https://www.nhbb.com/knowledge-center/engineering-reference/rod-end-spherical-bearings/bearing-installation) | Press tool, stretch of the housing, slope at the edge            |
| [GlobalSpec, Pillow Block Bearings](https://www.globalspec.com/learnmore/mechanical_components/bearings_bushings/pillow_block_bearings)                                                                                                     | Base parallel to the shaft, holes in the feet, cast iron, bronze |

All were compared as text. None is a drawing that the reviewer could see.

## Found and fixed

| Place                                | What was wrong                                                                       | Level     | Fixed in           |
| ------------------------------------ | ------------------------------------------------------------------------------------ | --------- | ------------------ |
| Oil, bushing, journal, steps 4 and 5 | They rested on Wikipedia, which the authoring guide rules out                        | Fix first | first pull request |
| Fact on letters and numbers          | Its source did not explain them                                                      | Fix first | first pull request |
| Setting                              | It starts at a shaft that a check would reject, and nothing said so. A fact now does | Can wait  | first pull request |
| What the cut removes                 | The list of parts was not complete                                                   | Can wait  | first pull request |

## Not checked

- No agent has opened the pictures. That comparison is the owner's alone.
- No person who knows the subject, such as a machinist or a mechanical engineer, has looked at it.
- The pages of the sources were read through a reader that answers from copies. The raw pages were not seen.
- The running model, the close-ups, the keyboard and a screen reader were not tried.

## Later changes

None yet.
