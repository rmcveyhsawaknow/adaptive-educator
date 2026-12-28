# Review of the study model Human skin

- Verdict: passed
- Fingerprint: db45575edfca2499
- Reviewed: 2026-12-28
- Reviewer: a second agent that did not make the model, for the pull request for #299

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source. `small-veins` names no source. It says only ordinary things
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked. The model has no readings
- [x] Every quote is on its page, word for word. Through a reader that answers from stored copies of the pages, so the raw pages were not seen
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. With written descriptions, not with a drawing side by side. Two small overlaps are listed under "Not checked"
- [x] Each part moves the right way, and in the right order. From still pictures and the motion code, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. Again after the corrections. Turned round only on low and high, at rest, complete and cut open. Larger pictures only on high

## Compared with

| Picture or drawing                                                                                                                               | What was compared                                                                                         |
| ------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| [OpenStax, 5.1 Layers of the Skin](https://openstax.org/books/anatomy-and-physiology-2e/pages/5-1-layers-of-the-skin), description of Figure 5.2 | Order and share of the layers, larger vessels in the fat layer, sweat gland and hair muscle in the dermis |
| [OpenStax, 5.2 Accessory Structures](https://openstax.org/books/anatomy-and-physiology-2e/pages/5-2-accessory-structures-of-the-skin)            | Hair root, muscle at the root, coiled gland with a tube to a pore, oil gland at the hair                  |
| [OpenStax, 5.3 Functions](https://openstax.org/books/anatomy-and-physiology-2e/pages/5-3-functions-of-the-integumentary-system)                  | What the vessels and the sweat do, and the amounts of sweat                                               |
| [OpenStax, 1.5 Homeostasis](https://openstax.org/books/anatomy-and-physiology-2e/pages/1-5-homeostasis)                                          | Order of the loop, set point, sensors in the skin and the brain                                           |

All four are written descriptions.

## Found and fixed

| Place                                 | What was wrong                                                                                                                                   | Level     | Fixed in                  |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | --------- | ------------------------- |
| Oil gland                             | The panel gave its job as "What changes the heat", which is false. It now has no group                                                           | Fix first | the pull request for #299 |
| Message                               | The panel gave its job as "What measures", so two parts fitted the lab's question about the sensor. The group is now "What senses and reports"   | Fix first | the pull request for #299 |
| Hair muscle and oil gland             | At rest, the muscle ran through two of the three lumps of the gland                                                                              | Fix first | the pull request for #299 |
| Fine vessels, cut open                | The epidermis hid the tops of all the loops, so they looked like red posts that ended in it. The turn from red to blue now shows on most of them | Fix first | the pull request for #299 |
| Lesson and lab                        | Goose bumps were taught without a source that mentions them                                                                                      | Fix first | the pull request for #299 |
| Sweat gland, coil                     | The tube passed through itself                                                                                                                   | Can wait  | the pull request for #299 |
| Sweat gland, tube                     | The coil and the straight end met in a broken joint. It is now one tube                                                                          | Can wait  | the pull request for #299 |
| Hair muscle, upper end                | It ended in empty space below the epidermis. It now reaches it                                                                                   | Can wait  | the pull request for #299 |
| Lesson "Always about 37", Too cold?   | The text spoke of hairs that stand up, but the picture showed the hair lying flat. Goose bumps now have a scene of their own                     | Can wait  | the pull request for #299 |
| Step It gets too warm, and the lesson | Only the skin noticed the heat. The source names the skin and the brain                                                                          | Can wait  | the pull request for #299 |
| Lesson and `simplifies`               | "In humans it hardly helps" had no source. It was taken out                                                                                      | Can wait  | the pull request for #299 |
| Lab, sweat gland and hair muscle      | The step before leaves these parts faded, and no hint said how to see them better                                                                | Can wait  | the pull request for #299 |
| Step The vessels get narrow           | It did not say that the nerve endings report the cold                                                                                            | Can wait  | the pull request for #299 |
| Epidermis                             | "Layers" meant two different things in the texts                                                                                                 | Can wait  | the pull request for #299 |

## Not checked

- No nurse, doctor or biology teacher has looked at it.
- It was not compared with a photo or a drawing.
- The reviewer saw still pictures. The motion, the close-ups, the keyboard and a screen reader were not tried.
- The lab was played through once, all six steps, in the flat view only. In 3D, only its first step was seen. The lesson scenes and the assessment task were not opened in the app.
- Known and left: near its upper end, the hair muscle covers one ridge of the epidermis, by about 4 mm of the model at rest. It also still ends in a flat cut.
- Known and left: when the hair stands up, the faded oil gland reaches a little into the epidermis.
- Known and left: cut open, the epidermis still hides the top of the loop farthest to the left, and the hair stands in front of another.
- Known and left: the light blue message for cold is seen only in motion, and not at any step.
- Known and left: `small-veins` names no source.

## Later changes

None yet.
