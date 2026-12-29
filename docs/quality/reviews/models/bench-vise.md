# Review of the study model Vise

- Verdict: passed
- Fingerprint: 705b58f80809d79d
- Reviewed: 2026-12-28
- Reviewer: a second agent that did not make the model, for the pull request for #212

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source. Some plain descriptions name no source: bench, nut, guide rods, board, path of the hand and push of the jaws
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked. 9 mm and 72 cm follow from the sizes of this model, not from the source. The model has no settings with numbers and no readings
- [x] Every quote is on its page, word for word. Through a tool that answers from the pages, so the raw pages were not seen
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. With written descriptions, not with a picture side by side
- [x] Each part moves the right way, and in the right order. From still pictures and the code, not by watching it run. The thread is right-handed, and it moves in when the handle turns clockwise, seen from the handle
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. Turned round only on low and high, at rest, complete and cut open. The ring, handle and screw were enlarged on high

## Compared with

| Picture or drawing                                                                                                  | What was compared                                                                                        |
| ------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| [Wikipedia, Vise](https://en.wikipedia.org/wiki/Vise)                                                               | Two parallel jaws, one fixed and one that moves, screw and lever, wood on metal jaws, place at the bench |
| [Explain that Stuff, Simple machines](https://www.explainthatstuff.com/toolsmachines.html)                          | The screw as a ramp that winds, the long handle as a lever. The page does not mention vises              |
| [TeachEngineering, Engineering: Simple Machines](https://www.teachengineering.org/lessons/view/cub_simple_lesson01) | Smaller force over a longer distance                                                                     |

All three were compared as text.

## Found and fixed

| Place                                          | What was wrong                                                                                 | Level     | Fixed in                  |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------- | --------- | ------------------------- |
| Path of the hand, arrowhead                    | It pointed against the turn of the handle. A test now checks it                                | Fix first | the pull request for #212 |
| Path of the hand, size                         | The ring was about 85 cm long, but the hand goes 72 cm                                         | Fix first | the pull request for #212 |
| Task Show how a vise works                     | "The board is in, but still loose" fitted step 2 and step 5                                    | Fix first | the pull request for #212 |
| Fixed jaw                                      | Called part of the bench side. It is a separate metal plate                                    | Fix first | the pull request for #212 |
| What the model simplifies                      | It did not say that the ring that pulls the jaw out is missing                                 | Fix first | the pull request for #212 |
| Goal of the lab Cut a board in the right order | It did not say that the model is on its own stand. The bench has a vise, too                   | Fix first | the pull request for #212 |
| What the model simplifies                      | Nothing about rubbing in the nut, or about the board that hangs in the air and moves by itself | Can wait  | the pull request for #212 |
| Board                                          | It stood 1.7 mm above the screw. The gap is now 0.1 mm                                         | Can wait  | the pull request for #212 |
| Nut                                            | Called yellow, but dark brown in the transparent view                                          | Can wait  | the pull request for #212 |
| Lab, first step                                | "Closed up" could mean the jaws                                                                | Can wait  | the pull request for #212 |
| Summary of the lab                             | It did not mention the model                                                                   | Can wait  | the pull request for #212 |

## Not checked

- No woodworker and no teacher has looked at it, and no other person who knows the subject.
- It was not compared with a photo, a drawing or a maker's manual of a vise.
- The pages of the sources were read through a tool that answers from them. The raw pages were not seen.
- The reviewer saw still pictures and worked out the motion from the code. The running model, the labels and a screen reader were not tried.
- Of the course, only the steps that use the model were checked, and that the safety texts and hazards of the lab did not change. Only the first screen of the lab was seen, in 3D and 2D. The lab and the task were not played.
- The course itself has changed since its review and needs a new look.
- Known and left: while the handle turns, its ball passes up to 2.5 mm into the blue arrowhead. In the still pictures of the steps they do not touch.
- Known and left: from the front, the blue arrowhead looks like a ball, because its tip points away. The model has to be turned to see which way it points.
- Known and left: no source backs the nut and the guide rods. The Wikipedia page speaks only of a split nut in quick-release vises.
- Known and left: in the task Show how a vise works, only the step about the handle tests simple machines.
- Known and left: some sentences in the lab and the task have 13 to 16 words, and the lab step "Stop when both jaws press on the board" repeats the text of its step.
- Known and left: the lesson small-push takes 11 minutes. The aim is at most 10.

## Later changes

None yet.
