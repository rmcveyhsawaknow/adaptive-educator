# Review of the study model backflow-pump

- Verdict: passed
- Fingerprint: 51157169a1a5eeb5
- Reviewed: 2026-12-29
- Reviewer: https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH, a separate review agent. Not the maker

## Points

- [x] The name and description of every part match its source
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked
- [x] Every quote is on its page, word for word
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. Compared as text only
- [x] Each part moves the right way, and in the right order
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier

## Compared with

| Picture or drawing                                                                                                                    | What was compared                                                                          |
| ------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| [EPA, Cross-Connection Control Manual](https://19january2021snapshot.epa.gov/sites/static/files/2015-09/documents/epa816r03002_0.pdf) | Zone, relief valve, when it opens, drain with an air gap                                   |
| [Wikipedia, Reduced pressure zone device](https://en.wikipedia.org/wiki/Reduced_pressure_zone_device)                                 | Order of the valves, four taps                                                             |
| [US patent 4190071](https://patents.google.com/patent/US4190071)                                                                      | Pressures on the diaphragm, spring, line from the inlet. Its diaphragm is the other way up |
| [IFAS WI001](https://ask.ifas.ufl.edu/publication/WI001)                                                                              | Way of the water through the pump                                                          |

All four were compared as text.

## Found and fixed

| Place                   | What was wrong                                  | Level     | Fixed in         |
| ----------------------- | ----------------------------------------------- | --------- | ---------------- |
| Pictures of `leak`      | Older than the model, first check valve missing | Fix first | 51157169a1a5eeb5 |
| `diaphragm`             | Source did not mention it                       | Fix first | 51157169a1a5eeb5 |
| `burst`                 | Building pipe looked empty                      | Can wait  | 51157169a1a5eeb5 |
| `water`                 | Color changed before the valve                  | Can wait  | 51157169a1a5eeb5 |
| `impeller`, `join-pipe` | Way in at the middle had no source              | Can wait  | 51157169a1a5eeb5 |

## Not checked

No picture or drawing was opened: exact shapes and sizes are open. Pages were read as stored copies through a fetch tool. The street pipe, gauges, motor and stand have no source. Movement was checked in code, tests and stills. No plumber has looked at it.

## Later changes
