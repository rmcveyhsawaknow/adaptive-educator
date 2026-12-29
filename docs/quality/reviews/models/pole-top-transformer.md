# Review of the study model pole-top-transformer

- Verdict: passed
- Fingerprint: d00d0ecc39463619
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

| Picture or drawing                                                                                                              | What was compared                                                                                                                                         |
| ------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Wikipedia, Distribution transformer](https://en.wikipedia.org/wiki/Distribution_transformer)                                   | Bushings on top, oil, core of steel sheets, three wires to the house                                                                                      |
| [Wikipedia, Fuse cutout](https://en.wikipedia.org/wiki/Fuse_cutout)                                                             | Tube, hinge at the lower end, how it drops, slant                                                                                                         |
| [Border States, Core type vs. shell type](https://solutions.borderstates.com/core-type-vs-shell-type-distribution-transformers) | Order of the coils. Half of the low-voltage coil is outside there; `simplifies` says so                                                                   |
| [US patent 4679113](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/4679113)                                   | Arrester between the winding and the grounded tank, three low-voltage bushings. It shows another kind of transformer, with the bushings on the front wall |
| [Midwest Energy, What's On a Utility Pole?](https://www.teammidwest.com/whats-on-a-utility-pole)                                | Ground wire, neutral wire, insulator, depth of the pole                                                                                                   |

All five were compared as text.

## Found and fixed

| Place                   | What was wrong                                                                                     | Level     | Fixed in         |
| ----------------------- | -------------------------------------------------------------------------------------------------- | --------- | ---------------- |
| `neutral`               | In the group "What has 7,200 volts"                                                                | Fix first | d00d0ecc39463619 |
| `high-coil`, `low-coil` | Order had no source, and the outer half was not mentioned                                          | Fix first | d00d0ecc39463619 |
| `arrester`, `lightning` | Way to the ground had no source                                                                    | Fix first | d00d0ecc39463619 |
| `pole`                  | Treatment against rot had no source                                                                | Can wait  | d00d0ecc39463619 |
| `sources`               | The full title of the patent is "Electrical distribution apparatus having draw-out surge arrester" | Can wait  | Open             |

## Not checked

No photo or drawing was opened: exact shapes and sizes are open. Pages were read as stored copies through a fetch tool. The cover, hangers, house and soil have no source. Movement was checked in code, tests and stills. No line worker has looked at it.

## Later changes
