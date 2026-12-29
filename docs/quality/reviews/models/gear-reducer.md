# Review of the study model gear-reducer

- Verdict: passed
- Fingerprint: 4f3e119fc4b5cd63
- Reviewed: 2026-12-29
- Reviewer: https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH, a separate review agent. Not the maker

## Points

- [x] The name and description of every part match its source. Parts without one are named under "Not checked"
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked
- [x] Every quote is on its page, word for word
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. Compared as text only
- [x] Each part moves the right way, and in the right order
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. After the fixes, only the high one again

## Compared with

| Picture or drawing                                                                                                                                                            | What was compared                                                                            |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| [Wikipedia, Gear](https://en.wikipedia.org/wiki/Gear)                                                                                                                         | 15 and 45 teeth, 3 to 1, three times the turning force, opposite directions, the word pinion |
| [Wikipedia, Ball bearing](https://en.wikipedia.org/wiki/Ball_bearing)                                                                                                         | One ring stands still and one turns with the shaft, the balls roll, the cage carries no load |
| [Wikipedia, Radial shaft seal](https://en.wikipedia.org/wiki/Radial_shaft_seal)                                                                                               | The lip touches the shaft on a line, with a spring around it                                 |
| [SEW-Eurodrive, malfunction table](https://download.sew-eurodrive.com/download/html/31981496/en-EN/25440305419.html)                                                          | Three causes of oil at the seal, loose cover bolts, noise and heat of a bearing              |
| [SEW-Eurodrive, service and maintenance](https://media.sew-eurodrive.com/sew_us/media/sew_eurodrive/training_resources/online_training/gear_unit_service_and_maintenance.pdf) | The breather lets the pressure even out                                                      |
| [Timken, seal damage](https://www.timken.com/wp-content/uploads/2019/04/TechTip-LV13-Seal-Damage-Analysis-and-Troubleshooting.pdf)                                            | Lip hardened by heat, worn lip, plugged vents                                                |
| [Machinery Lubrication, oil levels](https://machinerylubrication.com/Articles/Print/30500?id=30500)                                                                           | Parts sit partly in the oil. Foam with too much of it, wear with too little                  |
| [NSK, damage](https://www.nsk.com/tools-resources/abc-bearings/damage-and-countermeasures/)                                                                                   | Pits in the track and their causes                                                           |
| [Caterpillar, magnetic plugs](https://cat.com/en_US/blog/inspect-drive-train-magnetic-plugs.html)                                                                             | Bits of steel on the magnet                                                                  |

All were compared as text.

## Found and fixed

| Place         | What was wrong                                                           | Level         | Fixed in         |
| ------------- | ------------------------------------------------------------------------ | ------------- | ---------------- |
| `facts`       | Said that grinding is often the first sign. The source does not say this | Stops release | 2d1700147e97b27e |
| `lip-holds`   | The hard lip had no source                                               | Fix first     | 2d1700147e97b27e |
| `base`        | In the group that keeps oil in and dirt out                              | Fix first     | 2d1700147e97b27e |
| `simplifies`  | Speed, and the missing cage on the low tier                              | Fix first     | 2d1700147e97b27e |
| `lip-holds`   | The worn lip had no source of its own                                    | Can wait      | 4f3e119fc4b5cd63 |
| `input-shaft` | Cites a page that does not mention the key                               | Can wait      | Open             |

## Not checked

The key, the housing, the cover, the oil window, the base, the brass cage, its slower turning and the way of the oil to the bearings were judged from general knowledge, without a source. No photo or drawing was opened, so exact shapes and sizes are open. Pages were read as stored copies through a fetch tool. Moving close-ups were judged from code and tests. No mechanic has looked at it.

## Later changes
