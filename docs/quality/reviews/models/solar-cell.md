# Review of the study model Solar cell

- Verdict: passed
- Fingerprint: b69db62880dec9c8
- Reviewed: 2026-12-28
- Reviewer: an agent that did not make the model, in [this session](https://claude.ai/code/session_012bX6k7XJjBQSG5DzTUeEDM). It reviewed once, and once more after the fixes

## Points

- [x] The name and description of every part match its source
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked. The low voltage of one cell is from general knowledge
- [x] Every quote is on its page, word for word. Through a reader that answers from copies of the pages
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. With written descriptions, not with a drawing side by side
- [x] Each part moves the right way, and in the right order. Checked in the script, in the unit tests and in still pictures
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier

## Compared with

| Picture or drawing                                                                                            | What was compared                                                               |
| ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| [DOE, Solar Photovoltaic Cell Basics](https://www.energy.gov/cmei/systems/solar-photovoltaic-cell-basics)     | Silicon, contacts, what light does                                              |
| [DOE, PV Cells 101](https://www.energy.gov/eere/solar/articles/pv-cells-101-primer-solar-photovoltaic-cell)   | Way of the electrons through the lines and the circuit, limit of the efficiency |
| [EIA, Photovoltaics and electricity](https://eia.gov/energyexplained/solar/photovoltaics-and-electricity.php) | Photons that pass, are reflected or are caught                                  |
| [Penn State, EME 812](https://courses.ems.psu.edu/eme812/node/606)                                            | Phosphorus and boron, charges at the border, direction of the field             |
| [Penn State, Earth 104](https://courses.ems.psu.edu/earth104/node/913)                                        | Band gap, pair of electron and hole                                             |

All were compared as text.

## Found and fixed

| Place                    | What was wrong                                                               | Level      | Fixed in                                           |
| ------------------------ | ---------------------------------------------------------------------------- | ---------- | -------------------------------------------------- |
| Part and step "Light"    | "Dark red" light was said to have too little energy. Only infrared light has | must fix   | solar-cell.json, "Infrared light"                  |
| Metal lines              | They end in the coat. In a real cell, they touch the silicon                 | should fix | solar-cell.json, `simplifies`                      |
| Steps                    | Nothing said that the arrow for the current points the other way             | should fix | solar-cell.json, `simplifies`                      |
| Lamp                     | One cell has too little voltage for most lamps                               | should fix | solar-cell.json, `simplifies`                      |
| Coat, metal lines, light | The sources did not say what the text says                                   | should fix | solar-cell.json, sources `slac-silver`, `doe-perf` |

## Not checked

- No drawing or photo was put side by side with the model.
- The pages of the sources were read through a reader that answers from copies. The raw pages were not seen.
- The motion was checked in the script, in the unit tests and in still pictures, not by watching it run.
- The corner close-up, the labels, the keyboard, a screen reader and the 2D pictures were not looked at. The frame rate on a real phone was not measured.
- After the fixes, only what had changed was looked at again, in eight stills over the three tiers.
- No person who works with solar cells has looked at it.
- Known and left: at step 4, one of the three electrons is hidden in the foot of the lamp.

## Later changes
