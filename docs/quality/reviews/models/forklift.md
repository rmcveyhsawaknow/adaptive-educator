# Review of the study model Forklift

- Verdict: changes needed
- Fingerprint: 6414105a5c233f7c
- Reviewed: 2026-12-29
- Reviewer: an agent that did not make the model, in [this session](https://claude.ai/code/session_012bX6k6YMCu71wwFP5YLhLp). It reviewed once, and again after the fixes

What is left is one point: somebody has to compare the shapes with a named picture or drawing.

## Points

- [x] The name and description of every part match its source. That oil pushes the rod and that the battery drives the pump is common knowledge, and no cited page says it
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked. The weights are made up, and the readings were worked out again: 6,000 to 2,250 pounds at the rear, 3,000 to 11,750 in front
- [x] Every quote is on its page, word for word. Through a reader that works from stored copies of the pages
- [ ] Each part is in the right place and has the right shape, compared with a named picture or drawing. Only written descriptions could be opened
- [x] Each part moves the right way, and in the right order
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see. The last wording of what the cut removes is the one the reviewer proposed
- [x] All three views and every step were looked at on the low, medium and high tier

## Compared with

| Picture or drawing                                                                                                               | What was compared                                                                                                   |
| -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| [29 CFR 1910.178, Appendix A](https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.178AppA), in words             | Three-point support, the pivot of the rear axle, the triangle                                                       |
| [OSHA eTool, Load Handling](https://www.osha.gov/etools/powered-industrial-trucks/operating-forklift/load-handling), in words    | Tilt of the mast, backrest, where the heaviest side goes                                                            |
| [Mast Lift Cylinder Operation](https://www.fork-lift-training.co.uk/m/forklifttechnical/lift-cylinder-and-chains.html), in words | One end of the chain fixed at the cylinder, over a wheel that rises, down to the carriage, which moves twice as far |

## Found and fixed

| Place                | What was wrong                                     | Level      | Fixed in                                                                |
| -------------------- | -------------------------------------------------- | ---------- | ----------------------------------------------------------------------- |
| Lift cylinder        | The rod left its cylinder when the load was up     | Fix first  | A longer rod, and a test                                                |
| Front wheels         | "Carry most of the weight" is wrong without a load | Fix first  | The text of the part                                                    |
| Mast                 | Chains and rod went through the top crossbar       | Should fix | The crossbar moved back                                                 |
| Chains               | Both ends hung in the air                          | Should fix | Anchors on the cylinder and the carriage                                |
| Battery              | It hung above the frame                            | Should fix | A taller battery                                                        |
| Balance points       | The orange ball was hidden in the cartons          | Should fix | The load is cut open, too, and the text says when the balls can be seen |
| What the cut removes | It left out the battery and the load               | Should fix | The text                                                                |
| Sources              | Chains and battery had none                        | Should fix | Two sources                                                             |
| Load setting         | It starts at 0 while cartons are shown             | Should fix | `simplifies`                                                            |
| Rear axle, pallet    | Small gaps to the pin and the floor                | Can wait   | The shapes                                                              |

## Not checked

- No picture or drawing of a forklift was compared side by side.
- No forklift trainer or mechanic has looked at it.
- A screen reader, and the frame rate on a real phone.

## Later changes

None.
