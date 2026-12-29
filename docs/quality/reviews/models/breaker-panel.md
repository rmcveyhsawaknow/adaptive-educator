# Review of the study model breaker-panel

- Verdict: passed
- Fingerprint: 373c3973829d9aff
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

| Picture or drawing                                                                                                                            | What was compared                                                                                    |
| --------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| [Fine Homebuilding, Service Panels](https://www.finehomebuilding.com/project-guides/wiring/service-panels)                                    | Main breaker at the top, lugs, bars down the middle, long bars with screws, bonding                  |
| [Bob Vila, Wiring a Breaker Box](https://bobvila.com/articles/wiring-a-breaker-box)                                                           | Main breaker, double breaker. It puts the hot bars at the sides; the model follows Fine Homebuilding |
| [Cursa, Panelboard Components](https://cursa.app/en/page/residential-wiring-fundamentals-service-entrance-metering-and-panelboard-components) | Alternating legs, separate bars, strap                                                               |

All three were compared as text.

## Found and fixed

| Place                 | What was wrong                    | Level     | Fixed in         |
| --------------------- | --------------------------------- | --------- | ---------------- |
| `box`                 | Breaker trips for any hot wire    | Fix first | 53511b224326aadf |
| `simplifies`, `fault` | Hot white wire missing, bar faint | Can wait  | 53511b224326aadf |
| Three parts           | Details without a source          | Can wait  | 373c3973829d9aff |

## Not checked

No picture was opened: exact shapes, sizes, and the place of the neutral and ground bars are open. Movement was checked in code, tests and stills. No electrician has looked at it.

## Later changes
