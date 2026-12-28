# Review of the study model Sink trap

- Verdict: passed
- Fingerprint: 666e69aa7301671a
- Reviewed: 2026-12-28
- Reviewer: a second agent that did not make the model, for the pull request #REPLACE-PR

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source. `bowl`, `arm`, `wall` and `stack` name no source and were judged from general knowledge
- [x] The text of every step matches its source, and the picture shows what the text says. That the air in the room presses the water out follows from the drop in pressure. The sources speak of a siphon and of a vacuum
- [x] Every fact, number, setting and reading was checked. The model states no measurements. The reviewer worked out a seal of about 3.4 inches from the code. Oatey gives 1 1/2 to 2 inches, and `simplifies` says that the depth differs
- [x] Every quote is on its page, word for word. Through a reader that answers partly from copies of the pages, so the raw pages were not seen
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. With the written descriptions in the sources and by working out the shapes, not with a drawing side by side
- [x] Each part moves the right way, and in the right order. From still pictures, the code and the tests of the motion, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. Turned round on low and high, complete and cut open at rest. After that, only words changed

## Compared with

| Picture or drawing                                                                                                   | What was compared                                                            |
| -------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| [Oatey, What is a P-Trap](https://www.oatey.com/faqs-blog-videos-case-studies/blog/what-p-trap-and-how-does-it-work) | Tailpiece, J-bend, nuts and washers, water up to the weir, depth of the seal |
| [JLC, S-Traps vs. P-Traps](https://www.jlconline.com/how-to/plumbing/s-traps-vs-p-traps_o)                           | Level run to the wall, vent behind the trap, loss of the seal                |
| [NDSU, Check your sewer vents](https://www.ag.ndsu.edu/waterquality/documents/check-your-sewer-vents)                | Frost at the end of the vent, water drawn from the traps                     |

All three were compared as text.

## Found and fixed

| Place                       | What was wrong                                                                                       | Level     | Fixed in    |
| --------------------------- | ---------------------------------------------------------------------------------------------------- | --------- | ----------- |
| Step `empty`                | Said that the falling water pulls the water along. The course explains it by the pressure of the air | Fix first | #REPLACE-PR |
| `simplifies`, blocked vents | "Most blocked vents are blocked by other things" had no source                                       | Fix first | #REPLACE-PR |
| Step `open`, `simplifies`   | Nothing said that gas can come out while the bend is off                                             | Fix first | #REPLACE-PR |
| `summary`                   | "Always" did not fit the fact that the water can dry up                                              | Can wait  | #REPLACE-PR |

## Not checked

- No plumber has looked at it.
- It was not compared with a photo, a drawing or a real trap side by side.
- The reviewer saw still pictures. The motion, the labels, the keyboard and a screen reader were not tried.
- The model was not looked at in the room. On a white background, the lit top of the white arm is hard to see on the low tier.

## Later changes
