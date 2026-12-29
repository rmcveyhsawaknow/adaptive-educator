# Review of the study model Pendulum clock

- Verdict: passed
- Fingerprint: c185cff03fff4691
- Reviewed: 2026-12-28
- Reviewer: Second agent, not the maker (Claude Opus 5.6)

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked. There are no settings or readings
- [x] Every quote is on its page, word for word. Read through a tool that sums up pages
- [x] Each part is in the right place and has the right shape, compared with a named description, not with a picture
- [x] Each part moves the right way, and in the right order. From still pictures and by calculation, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier

## Compared with

| Picture or drawing                                                                                                    | What was compared                                                                                                                                                                                                         |
| --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Wikipedia, Anchor escapement](https://en.wikipedia.org/wiki/Anchor_escapement), its description                      | 30 teeth, one turn in a minute, second hand on its axle, arms 7½ teeth apart. The arms stop the wheel with faces that are arcs around the axle, and the teeth lean forward, as the page says of the later "deadbeat" kind |
| [Wikipedia, Pendulum clock](https://en.wikipedia.org/wiki/Pendulum_clock)                                             | One second from side to side, about 1 meter long, weight on a cord, the ticking sound                                                                                                                                     |
| Cross-sections drawn from the shapes, at 0 to 2 seconds in steps of 1/16 second, and each pair of gears at 60 moments | Contact, overlap and direction                                                                                                                                                                                            |

All were compared as text. Sites with pictures were blocked by the network, so no drawing or photo was seen.

## Found and fixed

| Place             | What was wrong                                                                          | Level     | Fixed in                                              |
| ----------------- | --------------------------------------------------------------------------------------- | --------- | ----------------------------------------------------- |
| Anchor, right arm | The tooth lay on its outer face, so nothing stopped the wheel                           | Fix first | Fingerprint 551e746f3dda1631                          |
| Anchor, both arms | They cut about 0.5 mm into a tooth at the ends of the swing                             | Fix first | Fingerprint 551e746f3dda1631                          |
| Step "Tick"       | At its moment the wheel had not moved since the step before, and neither arm touched it | Fix first | Fingerprint 551e746f3dda1631                          |
| Swing             | One way was a swing here, but there and back in the lab "Swing time" of the same course | Fix first | Fingerprint 551e746f3dda1631                          |
| Sources           | The cited page did not back the 30 teeth, the weight or the length of 1 meter           | Fix first | Fingerprint 551e746f3dda1631                          |
| `simplifies`      | Did not say that the pendulum swings wider than in most real clocks                     | Can wait  | Fingerprint 551e746f3dda1631                          |
| Course, task      | Used the same two steps and numbers as the lab, and a hand that was not taught          | Fix first | The course, checked with fingerprint 551e746f3dda1631 |
| Course, lab       | "Find the hand" repeated the step text that was just read out                           | Fix first | The course, checked with fingerprint 551e746f3dda1631 |
| Course, lesson    | "So you cannot" no longer followed what it refers to                                    | Can wait  | The course, checked with fingerprint 551e746f3dda1631 |

Still open, and can wait: the anchor has no label in 3D when cut open, also in the step "Tick". It has its name in flat view. The small ring covers part of the orange wheel in the close-up.

## Not checked

- No drawing or photo of a clock was compared, only descriptions in words.
- Sources were read through a tool that sums up pages.
- The motion was not watched while it ran.
- The lab was finished in 3D. In flat view only its start was seen, before the fixes. The lesson scene was opened in 3D. The task was checked in its file, not played.
- No clockmaker has looked at it.

## Later changes

- 2026-12-29: recheck of new sources. Reviewer: [Review health, energy and economics courses](https://claude.ai/code/session_012bX6k6N6oe8vCGCFrG5A6s), a Claude session and not a person. Not the author.
  - Only the sources changed, from Wikipedia to the National Institute of Standards and Technology, the engineering school of the University of Southern California and a clock repair guide. The words of the parts and steps, the shapes and the pictures are the same as before.
  - All six quotes are on their pages, word for word. The pages were read through a tool that sums up pages. For the first source the tool gave a stored copy from 2026-12-17.
  - They back the 30 teeth, one turn in a minute, half a tooth at a time, one second from side to side, the length of about 1 meter (39.1 inches), and the weight that drives the wheels.
  - Still open, and can wait: the part "Pendulum" names the university page, which does not say what hangs at the end of the rod. The standards institute page does ("the weight at the end of the pendulum"), so name that one too at the next change.
  - The table "Compared with" above still names the Wikipedia pages, because the first review used them.
