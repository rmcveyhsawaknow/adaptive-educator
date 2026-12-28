# Review of the study model Screw joint

- Verdict: passed
- Fingerprint: 480272817ae68b7e
- Reviewed: 2026-12-28
- Reviewer: an agent that did not make the model, in [this session](https://claude.ai/code/session_012bX6k8iB71kLZe7xCD4uBD)

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source. `screw-head` and `driver` name no source, and their words match the shapes. The thickness of the boards is a choice of the model
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked. The model has no settings or readings. The head, the pitch and the length of the smooth part look usual, but were not compared with a source
- [x] Every quote is on its page, word for word. Through a reader that answers from copies of the pages, so the raw pages were not seen
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. With descriptions and a table of sizes, not with a drawing side by side
- [x] Each part moves the right way, and in the right order. From the numbers of the motion file and the pictures of the steps
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. In the second round, on the low and high tier: every step cut open, and two pictures of the other views. On the medium tier: all

## Compared with

| Picture or drawing                                                                                                           | What was compared                                                |
| ---------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| [Wood Handbook, chapter 8](https://www.fpl.fs.usda.gov/documnts/fplgtr/fplgtr282/chapter_08_fpl_gtr282.pdf), text and tables | Shank and length of a no. 8 screw, core, width of the pilot hole |
| [Essentials of the Screw Joint](https://www.finewoodworking.com/2015/10/28/essentials-of-the-screw-joint), text              | Order and depth of the three holes, countersink                  |

## Found and fixed

| Place                     | What was wrong                                                                                                             | Level         | Fixed in                |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ------------- | ----------------------- |
| Steps 1 to 3              | The bit hid the hole, and labels of the hole or the bit were missing. Now the bit is on its way up, and each bit is a part | Fix first     | The first version, #313 |
| Fact 1                    | It said "should be", which the handbook does not say                                                                       | Stops release | The first version, #313 |
| Boards at rest            | Dark spots of holes that were not drilled yet                                                                              | Fix first     | The first version, #313 |
| Cone bit                  | Its edges stuck out into the wood                                                                                          | Fix first     | The first version, #313 |
| Driver bit                | It stood on the head and had no cross                                                                                      | Fix first     | The first version, #313 |
| What the model simplifies | "Cuts" and "presses" did not agree. Short blocks, red faces, kinds of screw, combined bits and the flat cross were missing | Fix first     | The first version, #313 |
| Words and sources         | "Core" was not explained, step 4 did not list the wide hole, and the handbook was cited for things it does not say         | Fix first     | The first version, #313 |
| Lab, `find-grip`          | `"find": true` was missing, and the hint repeated the text of the part                                                     | Fix first     | The first version, #313 |

## Not checked

- No woodworker or other person who knows the subject has looked at it.
- In the second round, only the first stage of the lab was played, in 3D and in 2D, with a wrong step and a wrong part. The rest of the lab and the task in the test were not played.
- The motion was not watched running, only at the steps and as numbers.
- Reading level was judged by eye, not measured.
- A real phone and a screen reader.
- Known and left: the label "Countersink" in step 3 depends on the size of the picture. It was there in the review at 1280 by 900. The maker saw it missing. The step title and the list of parts name it.
- Known and left: the wood has bumps and no lines of grain. `simplifies` says so for the grain.

## Later changes

None yet.
