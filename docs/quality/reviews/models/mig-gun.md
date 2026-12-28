# Review of the study model MIG gun

- Verdict: passed
- Fingerprint: 36188e331b38c331
- Reviewed: 2026-12-28
- Reviewer: a second agent that did not make the model, for the pull request for #54

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked. The model has no settings or readings
- [x] Every quote is on its page, word for word. Through a reader that answers from stored copies of the pages, so the raw pages were not seen
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. With written descriptions, not with a drawing side by side
- [x] Each part moves the right way, and in the right order. From still pictures and the motion code, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`. One small one, the size of the ripples, is under "Not checked"
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. Again after the corrections. Turned round on low and high at rest. Turned round at a few steps only on high, before the corrections. Larger pictures mostly on high

## Compared with

| Picture or drawing                                                                                                                      | What was compared                                            |
| --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| [Bernard, MIG Gun Parts](https://www.bernardtregaskiss.com/anatomy-of-a-mig-gun/), text                                                 | Jobs of the nozzle, tip, diffuser, liner, insulator and neck |
| [Bernard, Welding Gun Consumables](https://www.bernardtregaskiss.com/welding-gun-consumables/), text                                    | Tip and diffuser: current, gas, and what holds what          |
| [Miller, manual of the GA-21C gun](https://millerwelds.com/files/owners-manuals/o1029a.pdf), text                                       | What the trigger starts                                      |
| [Introduction to Welding, glossary](https://openwa.pressbooks.pub/welding1/back-matter/wabm-1/), text                                   | Arc, puddle, bead, stick-out, short-circuit transfer         |
| [Miller, MIG Welding 101](https://millerwelds.com/resources/article-library/mig-welding-101), text                                      | Wire speed, current, depth, holes from too little gas        |
| [Miller, tips for beginners](https://www.millerwelds.com/resources/article-library/mig-welding-tips-and-techniques-for-beginners), text | Lean, direction of travel, stick-out                         |
| [Lincoln Electric, IM556](https://ch-delivery.lincolnelectric.com/api/public/content/a897e16cbc4f41c987535d4c400a26d2), text            | Way of the current back to the machine                       |
| [Introduction to Welding, 15.1](https://openwa.pressbooks.pub/welding1/chapter/wa15-1/), text                                           | What a butt joint is                                         |
| [NASA, Analysis of Ripple Formation](https://ntrs.nasa.gov/api/citations/19990041942/downloads/19990041942.pdf), text                   | That ripples stay on the surface as the puddle gets solid    |
| [US Patent 9,481,047](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/9481047), text                                   | Openings in the side wall of the diffuser                    |

All are written descriptions.

## Found and fixed

| Place                                                         | What was wrong                                                                                         | Level     | Fixed in                 |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | --------- | ------------------------ |
| Step The trigger is pressed, and the lesson "Set the machine" | The lesson explains the contact tip, but the step hides it                                             | Fix first | the pull request for #54 |
| Bead                                                          | The ripples that the texts speak of cannot be seen                                                     | Fix first | the pull request for #54 |
| Shielding gas                                                 | On the bead side the dots go into the plates                                                           | Fix first | the pull request for #54 |
| Contact tip                                                   | The text says that the wire touches it. The picture shows a gap all round                              | Fix first | the pull request for #54 |
| `simplifies`                                                  | Nothing says that a real wire touches the steel                                                        | Fix first | the pull request for #54 |
| Lab goal                                                      | "It is not switched on", but the steps show an arc                                                     | Fix first | the pull request for #54 |
| Ripples and butt joint                                        | The cited glossary mentions neither                                                                    | Fix first | the pull request for #54 |
| Stick-out                                                     | About 15 mm at real size, but 10 mm is taught                                                          | Can wait  | the pull request for #54 |
| Handle                                                        | Gas drifts loose, and nothing brings the current to the neck                                           | Can wait  | the pull request for #54 |
| Arc                                                           | Called white, drawn pale blue                                                                          | Can wait  | the pull request for #54 |
| Gas diffuser                                                  | No source seen for openings in its side                                                                | Can wait  | the pull request for #54 |
| End of the cycle                                              | The bead shrinks away, and no text says why                                                            | Can wait  | the pull request for #54 |
| Assessment task `check-gun`                                   | After step 3 the clamp is almost invisible, and the feedback does not help                             | Can wait  | the pull request for #54 |
| `simplifies`, nozzle                                          | "Screwed on" and "slides on" have no source                                                            | Can wait  | the pull request for #54 |
| Source `nasa-ripples`                                         | The quote is in the PDF, not on the linked page, and it ends with a period in the middle of a sentence | Fix first | the pull request for #54 |

## Not checked

- No welder, welding teacher or other subject expert has looked at it.
- It was not compared with a photo or a drawing.
- The reviewer saw still pictures. The motion, the close-ups in the app, the keyboard and a screen reader were not tried.
- The lab was seen only at its first step, in 3D and in flat view. It was not played through. The lesson scenes and the assessment task were not opened in the app; their view and step were drawn outside it.
- Known and left: the ripples are drawn as 11 broad bands in two shades, much coarser than real ones.
- Known and left: on the bead side, a gas dot brushes the lower edge of the nozzle as it leaves.
- Known and left: the NASA paper is about still spot welds, with ripples a few thousandths of a millimeter high. It supports that ripples form, not their size in a MIG bead.
- No existing safety text or hazard of the course has changed, and the model states no new safety rule. The owner's sign-off itself was not checked.

## Later changes

None yet.
