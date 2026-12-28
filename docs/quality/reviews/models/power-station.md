# Review of the study model Power station

- Verdict: passed
- Fingerprint: f847ec96c6bddccf
- Reviewed: 2026-12-28
- Reviewer: an agent that did not make the model, in [this session](https://claude.ai/code/session_012bX6k7XJjBQSG5DzTUeEDM)

## Points

- [x] The name and description of every part match its source. The chimney, the two cases, the pump and the ground name no source. Their words were checked against general knowledge only
- [x] The text of every step matches its source, and the picture shows what the text says. TVA describes the condenser but gives no share of the heat, so the text says "a large part"
- [x] Every fact, number, setting and reading was checked. One third of the heat becomes electricity at every setting
- [x] Every quote is on its page, word for word. Through a reader that answers from copies of the pages, so the raw pages were not seen
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. With written descriptions of the places and the order, not with a drawing side by side. That the condenser is below the turbine was not in them, and rests on general knowledge
- [x] Each part moves the right way, and in the right order. Checked in the script, in the unit tests and in still pictures, not in the running model
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier

## Compared with

| Picture or drawing                                                                                                                         | What was compared                                                                                                                                                                                            |
| ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [USGS, A Coal-Fired Thermoelectric Power Plant](https://www.usgs.gov/water-science-school/science/a-coal-fired-thermoelectric-power-plant) | Coal powder, pipes in the boiler, turbine and generator joined by a shaft, condenser, way back to the boiler                                                                                                 |
| [TVA, How a Coal Plant Works](https://www.tva.com/energy/our-power-system/coal/how-a-coal-plant-works)                                     | River water in the tubes of the condenser, temperature, speed of the turbine                                                                                                                                 |
| [DOE Fundamentals Handbook, Boilers](https://nuclearpowertraining.tpub.com/h1018v2/css/Boilers-96.htm)                                     | Water in the tubes takes up the heat, steam leaves the drum                                                                                                                                                  |
| [Kentucky Geological Survey, Coal for electricity](https://www.uky.edu/KGS/coal/coal-for-elec.php)                                         | Belt, then mill, then fire. Pipes with water around the walls of the boiler. Turbine, generator, line. Exhaust gas leaves by the stack                                                                       |
| [Wikipedia, Thermal power station](https://en.wikipedia.org/wiki/Thermal_power_station)                                                    | Water enters the wall tubes at the bottom, drum at the top of the furnace, wheels of the turbine that get wider, one shaft, coils that stand still around a part that turns, transformer after the generator |
| [Wikipedia, Surface condenser](https://en.wikipedia.org/wiki/Surface_condenser)                                                            | Tubes inside a shell, cooling water in at one end and out at the other, water gathers at the bottom and is pumped back to the boiler                                                                         |

All six were compared as text.

## Found and fixed

| Place                                  | What was wrong                                                                        | Level      | Fixed in                                            |
| -------------------------------------- | ------------------------------------------------------------------------------------- | ---------- | --------------------------------------------------- |
| River pipe                             | The warm pipe ran through a leg of the generator                                      | must fix   | power-station.ts, legs moved                        |
| River pipes                            | Cut open, both pipes ended in the air in front of the condenser                       | should fix | power-station.ts, pipes end behind the cut          |
| Pump                                   | The pump and its motor floated above the ground                                       | should fix | power-station.ts, concrete added                    |
| `simplifies`                           | The tubes that heat the steam further, and the real place of the drum, were not named | should fix | power-station.json                                  |
| Step "Cool the steam"                  | "Most of the heat" goes into the river was not in the source                          | should fix | power-station.json, now "a large part"              |
| Steps "Burn the fuel" and "Make steam" | The exhaust heat and the drum were not in the cited page                              | should fix | power-station.json, sources `ornl` and `doe-boiler` |
| Facts                                  | The source `eia-rate` was not used                                                    | can wait   | power-station.json, fact added                      |
| Step "Push the blades"                 | The steam pipe was not among its parts                                                | can wait   | power-station.json                                  |

## Not checked

- It was not compared with a drawing or a photo of a real station. Picture sites could not be opened.
- No person who knows the subject, such as a power plant operator or engineer, has looked at it.
- The pages of the sources were read through a reader that answers from copies. The raw pages were not seen.
- The motion was checked in the script, in the unit tests and in still pictures, not by watching it run. The frame rate on a real phone was not measured.
- The lab was played in 2D mode only. The task in the test was not played.
- Known and left: in a real condenser, the cooling water passes through a box at each end that spreads it over the tubes. Here the river pipes meet the wall of the condenser directly.

## Later changes
