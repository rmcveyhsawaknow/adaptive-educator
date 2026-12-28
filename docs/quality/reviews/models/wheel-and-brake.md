# Review of the study model Car wheel and brake

- Verdict: passed
- Fingerprint: 50a698727aea42b1
- Reviewed: 2026-12-28
- Reviewer: a second agent that did not make the model, for the pull request #REPLACE-PR

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source. `rim`, `valve`, `hub`, `hose` and `knuckle` name no source and were judged from general knowledge
- [x] The text of every step matches its source, and the picture shows what the text says. That the wheel sits flat after tightening in a star follows from the page of Modern Tire Dealer, which says that the load should spread evenly
- [x] Every fact, number, setting and reading was checked. No source says how far a stud stretches. The reviewer worked out about 0.08 mm for a usual stud, which is about as much as a hair is thick
- [x] Every quote is on its page, word for word. Through a reader that answers partly from copies of the pages, so the raw pages were not seen
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. With the written descriptions in the sources and by working out the shapes, not with a drawing side by side
- [x] Each part moves the right way, and in the right order. From still pictures, the code and the tests of the motion, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. Turned round on low and high, complete and cut open at rest, and on high also at some steps. After that, only words changed

## Compared with

| Picture or drawing                                                                                                                   | What was compared                                                                                  |
| ------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| [Samarins.com, Disc brakes](https://www.samarins.com/glossary/disc-brakes.html)                                                      | Disc on the hub, pads on both sides, sliding caliper, bracket on the knuckle, air gaps in the disc |
| [Haynes, Different types of brake calipers](https://us.haynes.com/blogs/tips-tutorials/understanding-different-types-brake-calipers) | Piston pushes the inner pad, then the caliper slides and brings the outer one                      |
| [Modern Tire Dealer, Proper torquing](https://www.moderntiredealer.com/articles/27239-proper-torquing)                               | Stretched studs that clamp the wheel to the hub                                                    |

All three were compared as text. The reviewer could not see the drawing on the page of Samarins.com.

## Found and fixed

| Place                                    | What was wrong                                                                                | Level     | Fixed in    |
| ---------------------------------------- | --------------------------------------------------------------------------------------------- | --------- | ----------- |
| `nuts`                                   | The text spoke of slanted ends and holes, but the shape is flat and the source did not say it | Fix first | #REPLACE-PR |
| `tire`                                   | Its source did not say that grooves lead water away                                           | Fix first | #REPLACE-PR |
| Quotes of `haynes-brakes` and `aaa-tire` | They ended with a period where the page goes on                                               | Fix first | #REPLACE-PR |
| `simplifies`, stretch of the studs       | "Less than the thickness of a hair" had no source and was probably too little                 | Fix first | #REPLACE-PR |
| Step `off`                               | The wheel hides most of the disc at first, and the text did not say to turn the model         | Can wait  | #REPLACE-PR |

## Not checked

- No mechanic has looked at it.
- It was not compared with a photo, a drawing or a real wheel side by side.
- The reviewer saw still pictures. The motion, the labels, the keyboard and a screen reader were not tried.
- The model was not looked at in the room.

## Later changes
