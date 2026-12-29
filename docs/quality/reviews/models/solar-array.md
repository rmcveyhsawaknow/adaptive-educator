# Review of the study model solar-array

- Verdict: passed
- Fingerprint: 356eeaf25e55bda5
- Reviewed: 2026-12-29
- Reviewer: a separate review agent in [this session](https://claude.ai/code/session_012bX6k6YMCu71wwFP5YLhLp). Not the maker

## Points

- [x] The name and description of every part match its source
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked. The 60 swings a second, the usual length of a string and the size of a panel are general knowledge, without a source in the file
- [x] Every quote is on its page, word for word. Through a reader that answers partly from stored copies, so the raw pages were not seen
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. With labels and written descriptions and by measuring the positions, not with a picture side by side
- [x] Each part moves the right way, and in the right order
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier

## Compared with

| Picture or drawing                                                                                                                                                       | What was compared                                                                                                  |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| [University of Arizona, AZ1742](https://extension.arizona.edu/sites/extension.arizona.edu/files/pubs/az1742-2018.pdf), text and captions of figures 4, 6, 7 and 16 to 18 | Order: array, DC disconnect, inverter, AC disconnect, service panel. The inverter shuts down when the grid is down |
| [FirstEnergy, Sample PV Oneline Diagram](https://www.firstenergycorp.com/content/dam/feconnect/files/retail/Sample-PV-Oneline-Diagram.pdf), labels only                  | Array, inverter, AC disconnect, panel, meter. It labels no DC disconnect                                           |
| [SMA, STPTL-10-US](https://manuals.sma.de/STPTL-10-US/en-US/489941643.html) and [SBxx-1AV-41](https://manuals.sma.de/SBxx-1AV-41/en-US/489941643.html), text             | AC first and secured, then DC, wait, open, test the terminals. The second also tests to ground                     |

All were compared as text.

## Found and fixed

| Place                                                           | What was wrong                                             | Level         | Fixed in         |
| --------------------------------------------------------------- | ---------------------------------------------------------- | ------------- | ---------------- |
| Part inverter-case                                              | Meter test before opening, against the source              | Stops release | e46125db940055a5 |
| Step dead                                                       | Dead without a meter test                                  | Stops release | e46125db940055a5 |
| Step dead, dc-wires                                             | Live black wire ran above the "dead" inverter              | Stops release | e46125db940055a5 |
| Locks                                                           | AC switch unlocked while the DC switch opened              | Stops release | e46125db940055a5 |
| Source cfr-333                                                  | Quote cut and closed with a full stop                      | Stops release | e46125db940055a5 |
| Switch blades                                                   | Gap of 1.5 mm while closed                                 | Fix first     | e46125db940055a5 |
| Locks and tags                                                  | Not tied to the case, and sunk into its wall               | Fix first     | e46125db940055a5 |
| simplifies                                                      | Voltage to ground, wire colors, number of AC wires         | Fix first     | e46125db940055a5 |
| AC wires to the grid                                            | Hidden behind the DC wire                                  | Fix first     | e46125db940055a5 |
| Capacitors                                                      | One lead only                                              | Fix first     | e46125db940055a5 |
| Drain, moonlight fact, scale, order by maker, text of the locks | Small things                                               | Can wait      | e46125db940055a5 |
| Lamp at the panels                                              | Half covered by the black wire in the first view           | Can wait      | 356eeaf25e55bda5 |
| Empty capacitors                                                | A thin orange disk stayed                                  | Can wait      | 356eeaf25e55bda5 |
| Source sma-clamp                                                | Quote was about gloves, not about the test it is cited for | Can wait      | 356eeaf25e55bda5 |
| Roof                                                            | About 0.7 mm above the wall and gables, cannot be seen     | Can wait      | Left as it is    |

## Not checked

No outside picture was opened, so exact shapes and sizes are open. The raw source pages were not seen. Motion was checked in code, numbers and stills, not in the running app. No solar installer or electrician has looked at it. The safety steps need the owner's sign-off on the course.

## Later changes

None.
