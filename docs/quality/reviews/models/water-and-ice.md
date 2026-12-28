# Review of the study model Ice that melts

- Verdict: passed
- Fingerprint: 7b86fbaeb809ba71
- Reviewed: 2026-12-28
- Reviewer: two agents of the [science courses thread](https://claude.ai/code/session_012bX6k83o2PiYEVE4HVgYdA) that did not make it. One reviewed the first version, and the other checked the fixes

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked. The model has no settings or readings
- [x] Every quote is on its page, word for word. Through a reader that works from copies of the pages
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. Compared with the numbers and descriptions in the sources, not with a drawing side by side
- [x] Each part moves the right way, and in the right order. From still pictures and from the numbers of the motion file, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. In still pictures. Turned round only at rest, on the low and the high tier

## Compared with

| Picture or drawing                                                                                                              | What was compared                                                      |
| ------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| [Hexagonal Ice](https://water.lsbu.ac.uk/water/hexagonal_ice.html), London South Bank University                                | Distance between oxygens, four neighbors, rings of six, open structure |
| [Experimental geometry of water](https://cccbdb.nist.gov/expgeom2x.asp?casno=7732185), NIST                                     | Angle and bond length of the molecule                                  |
| [How Water’s Properties Are Encoded in Its Molecular Structure and Energies](https://pmc.ncbi.nlm.nih.gov/articles/PMC5639468/) | Four neighbors in ice, about 3.5 hydrogen bonds in the liquid          |

## Found and fixed

| Place                      | What was wrong                                                       | Level      | Fixed in                                              |
| -------------------------- | -------------------------------------------------------------------- | ---------- | ----------------------------------------------------- |
| Step Rings with open space | Molecules of the ring went pale, so the ring ended in the air        | Must fix   | The course pull request                               |
| Step Melted                | The middle molecule went pale, although its covalent bonds are named | Must fix   | The course pull request                               |
| Cutaway                    | The cut faces look like negative charge                              | Should fix | Named in the step and in `simplifies`                 |
| Oxygen, open space         | The source did not say it                                            | Should fix | New sources and quotes                                |
| Liquid                     | Packed too tightly around the middle                                 | Should fix | Weaker pull, now about 11 percent denser than the ice |
| `simplifies`               | Lone pairs, colors, the angle in ice and new bonds were missing      | Should fix | Added                                                 |

Can wait: on the high tier, seen from behind, one cloud shows a hard, white reflection.

## Not checked

- No chemist has looked at it.
- The keyboard, a screen reader and the running motion are checked with the course that shows the model.

## Later changes

None.
