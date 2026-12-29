# Review of the study model Bike helmet in a drop test

- Verdict: passed
- Fingerprint: e133b175ded54219
- Reviewed: 2026-12-29
- Reviewer: a second agent that did not make the model, for the pull request 537
- Owner sign-off: https://github.com/rmcveyhsawaknow/adaptive-educator/issues/218#issuecomment-8159861928

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source
- [x] The text of every step matches its source, and the picture shows what the text says. No source was found for "jumps back a little"
- [x] Every fact, number, setting and reading was checked. No source was found for "a few thousandths of a second" in `simplifies`
- [x] Every quote is on its page, word for word. Through a reader that answers mostly from copies of the pages, so the raw pages were not seen
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. With the written rules for the test, not with a drawing side by side
- [x] Each part moves the right way, and in the right order. From still pictures and by working out the values, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. After the corrections, in pictures from the front. Turned round only on low and high, at rest, complete and cut open. After that, only one line of `simplifies` changed

## Compared with

| Picture or drawing                                                                                                                  | What was compared                                                                                                               |
| ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| [16 CFR Part 1203](https://www.govinfo.gov/content/pkg/CFR-2012-title16-vol2/pdf/CFR-2012-title16-vol2-part1203.pdf)                | Metal head, place of the sensor, guided fall, size and steel of the flat anvil, mass, speed, height of the fall, limit of 300 g |
| [Bicycle Helmet Safety Institute, Buyer’s Guide](https://helmets.org/buyers-guide-to-bicycle-helmets/)                              | Shell, foam, pads, strap, when to replace a helmet                                                                              |
| [OpenStax, 8.1 Linear Momentum, Force, and Impulse](https://openstax.org/books/physics/pages/8-1-linear-momentum-force-and-impulse) | Momentum, and a longer stop with a smaller force                                                                                |

All three were compared as text.

## Found and fixed

| Place                                 | What was wrong                                                                                                          | Level     | Fixed in |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | --------- | -------- |
| Pads, cut open                        | They were not cut, so one hung in the air where the front half was taken away                                           | Fix first | #537     |
| Step Stop                             | The text said that all momentum is gone, but a piece of the blue arrow was still there                                  | Fix first | #537     |
| Force arrow                           | It was called the push of the anvil through the foam. The force on the head comes from the foam                         | Fix first | #537     |
| Step Stop, after the first correction | The red arrow is gone when the head stops, though the foam still pushes, and nothing said so. It is now in `simplifies` | Fix first | #537     |
| What the model simplifies             | It did not say that a real test head is shaped more like a head                                                         | Can wait  | #537     |
| What the model simplifies             | "In most real crashes, the head also turns" had no source. It now says that the head can also turn                      | Can wait  | #537     |

## Not checked

- Nobody who tests helmets and no physics teacher has looked at it.
- It was not compared with a photo or a drawing of a test rig or a test head.
- The reviewer saw still pictures. The close-ups, the keyboard and a screen reader were not tried.
- Known and left: no source was found for "jumps back a little" and "a few thousandths of a second".

## Later changes

- 2026-12-28: the owner signed off the safety sentences on replacing and wearing a helmet, for `forces-at-work` and `physics-motion`. The model did not change.
- 2026-12-29, [#962](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/962), rechecked by the Quality team, not the author: The shapes did not change. Sources that may not be cited were replaced. Each new page was opened, and the quotes are on it. No other text changed.
