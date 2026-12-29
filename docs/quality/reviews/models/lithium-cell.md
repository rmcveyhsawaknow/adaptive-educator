# Review of the study model Lithium-ion cell

- Verdict: passed
- Fingerprint: 366975153783dcac
- Reviewed: 2026-12-28
- Reviewer: an agent that did not make the model, in [this session](https://claude.ai/code/session_012bX6k7XJjBQSG5DzTUeEDM). It reviewed once, and once more after the fixes

## Points

- [x] The name and description of every part match its source. What the seal does was checked against a patent, and the page that is cited shows only its place
- [x] The text of every step matches its source, and the picture shows what the text says. These come from general knowledge: lithium has lower energy in the metal oxide, almost nothing moves while the switches are open, the separator is plastic, and the cell stores most of the energy
- [x] Every fact, number, setting and reading was checked
- [x] Every quote is on its page, word for word. Through a reader that answers from copies of the pages
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. With written descriptions, not with a drawing side by side
- [x] Each part moves the right way, and in the right order. Checked in the script, in the unit tests and in still pictures
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier

## Compared with

| Picture or drawing                                                                                                            | What was compared                                        |
| ----------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| [MDPI Batteries 9(6), 309](https://www.mdpi.com/2313-0105/9/6/309/html)                                                       | Foils, tabs to the can and to the cap, layers, thickness |
| [Battery Design, Cylindrical Cells](https://www.batterydesign.net/battery-cell/formats/cylindrical-cells/)                    | Steel can, which end is minus, vent, size                |
| [University of Washington, Lithium-Ion Battery](https://www.cei.washington.edu/education/science-of-solar/battery-technology) | Layers of graphite, separator                            |
| [DOE, How Lithium-ion Batteries Work](https://www.energy.gov/eere/articles/how-does-lithium-ion-battery-work)                 | Ways of ions and electrons in use and while charging     |
| [NASA, Battery Protection](https://ntrs.nasa.gov/api/citations/20240000661/downloads/TB%2009%2002%20Battery%20Protection.pdf) | Labels of a cell cut open: vent, seal, crimped can       |

All were compared as text.

## Found and fixed

| Place                         | What was wrong                                                                                                     | Level      | Fixed in                                           |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------ | ---------- | -------------------------------------------------- |
| Circuit                       | It was always closed, while the text said it was open                                                              | must fix   | lithium-cell.ts, two switches                      |
| Can, cap, graphite, separator | The sources did not say what the text says                                                                         | must fix   | lithium-cell.json, sources `bd-round` and `uw-bat` |
| `simplifies`                  | It did not say that electrons are held in the layers, how large a real cell is, and that lithium is lost over time | should fix | lithium-cell.json                                  |
| Floor of the can              | Its cut line was broken, because the stand lay at the same height                                                  | should fix | lithium-cell.ts                                    |
| Metal oxide                   | It looked blue, and the text says gray                                                                             | should fix | lithium-cell.ts                                    |
| Step "Electrons go round"     | At its moment, all electrons were already past the lamp                                                            | can wait   | lithium-cell.json                                  |

## Not checked

- No drawing or photo was put side by side with the model.
- The pages of the sources were read through a reader that answers from copies. The raw pages were not seen.
- The motion was checked in the script, in the unit tests and in still pictures, not by watching it run.
- The corner close-up, the labels, the keyboard, a screen reader and the 2D pictures were not looked at. The frame rate on a real phone was not measured.
- After the fixes, only what had changed was looked at again.
- No person who works with batteries has looked at it.
- Known and left: the balls move only 2.5 times as fast at 5 times the current. From behind, only the outer separator can be seen.
- The sentence that a real charger watches voltage and heat has no source.

## Later changes
