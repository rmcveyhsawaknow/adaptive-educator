# Review of the study model Wind turbine

- Verdict: passed
- Fingerprint: bc772369f350905f
- Reviewed: 2026-12-28
- Reviewer: an agent that did not make the model, in [this session](https://claude.ai/code/session_012bX6k7XJjBQSG5DzTUeEDM). It reviewed once, and once more after the fixes

## Points

- [x] The name and description of every part match its source
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked
- [x] Every quote is on its page, word for word. Through a reader that answers from copies of the pages
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. With written descriptions, not with a drawing side by side
- [x] Each part moves the right way, and in the right order. Checked in the script, in the unit tests and in still pictures
- [x] Every difference that could mislead is listed in `simplifies`. The clear air in a storm and the top that does not turn are named there
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier

## Compared with

| Picture or drawing                                                                                                    | What was compared                                                       |
| --------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| [DOE, How a Wind Turbine Works](https://www.energy.gov/cmei/systems/how-wind-turbine-works-text-version)              | Order of the parts, speeds, start and stop, pitch and yaw               |
| [NREL, Gearbox Reliability Collaborative](https://www.nrel.gov/docs/fy12osti/47773.pdf)                               | Order of the drive, planet stage, main bearing, brake on the fast shaft |
| [Penn State, AERSP 583](https://www.e-education.psu.edu/aersp583/node/471)                                            | The limit of 59%, and the air that slows and spreads                    |
| [EIA, How electricity is generated](https://www.eia.gov/energyexplained/electricity/how-electricity-is-generated.php) | Magnets and coils                                                       |

All were compared as text.

## Found and fixed

| Place                        | What was wrong                                              | Level      | Fixed in                                    |
| ---------------------------- | ----------------------------------------------------------- | ---------- | ------------------------------------------- |
| Source `psu-betz`            | The quote had inner quote marks that could not be confirmed | must fix   | wind-turbine.json, other quote              |
| Main bearing                 | It had balls. The bearing in the NREL report has rollers    | should fix | wind-turbine.ts and .json                   |
| Step "Too much wind"         | The arrows slow down as in ordinary wind                    | should fix | wind-turbine.json, `simplifies`             |
| Part "Wind"                  | It did not say that the air spreads out                     | should fix | wind-turbine.json                           |
| Part "Turning drive"         | Nothing said that the top does not turn here                | should fix | wind-turbine.json, `simplifies`             |
| Part "Blades"                | The twist had no source                                     | should fix | wind-turbine.json, source `princeton-twist` |
| Step "The gears speed it up" | "Three times faster" can be read as four times              | should fix | wind-turbine.json                           |
| Small dark parts             | They looked speckled close up                               | can wait   | wind-turbine.ts, other surface              |
| Middle shaft of the gearbox  | It ended in the air                                         | can wait   | wind-turbine.ts                             |

## Not checked

- No drawing or photo was put side by side with the model.
- The pages of the sources were read through a reader that answers from copies. The raw pages were not seen.
- The motion was checked in the script, in the unit tests and in still pictures, not by watching it run.
- The corner close-up, the labels, the keyboard, a screen reader and the 2D pictures were not looked at. The frame rate on a real phone was not measured.
- After the fixes, only what had changed was looked at again, in eight stills over the three tiers.
- No person who works with turbines has looked at it.
- Known and left: the magnets are partly hidden in the transparent view of step 4, the floor of the cover has no opening above the tower, the left end of the fast shaft has no bearing, one turning motor overlaps a cross beam, and the tower of a real turbine probably stands nearer the blades.

## Later changes
