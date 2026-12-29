# Review of the study model Light switch

- Verdict: passed
- Fingerprint: a3718b7340d7c80c
- Reviewed: 2026-12-28
- Reviewer: a second agent that did not make the model, for the pull request for #55

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source. Some plain descriptions name no source: wall, cover plate, switch body, metal strap, handle and current
- [x] The text of every step matches its source, and the picture shows what the text says. That the black wire has voltage up to the gap follows from the sources. HomeTips says only that a switch can turn off the light "while other conductors in the same box remain energized"
- [x] Every fact, number, setting and reading was checked. Both facts hold for a plain switch. The model has no settings with numbers and no readings
- [x] Every quote is on its page, word for word. Through a tool that answers from the pages, so the raw pages were not seen
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. With written descriptions, not with a picture side by side
- [x] Each part moves the right way, and in the right order. From still pictures and by working out the gap over the whole cycle, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. Turned round only on low and high, at rest, complete and cut open. The contacts and the yellow cap were enlarged on high

## Compared with

| Picture or drawing                                                                                                                          | What was compared                                                                        |
| ------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| [University of Hawaiʻi OER, Receptacle and Switch Wiring](https://pressbooks.oer.hawaii.edu/buildingmaint/chapter/receptacle-switch-wiring) | Two hot wires on two screws, ground, neutral, up and down, white wire used as a hot wire |
| [HomeTips, Standard Light Switch Wiring](https://www.hometips.com/how-it-works/standard-light-switch-wiring.html)                           | Path of the hot wire, brass and green screws, joined neutrals, white wires at a switch   |
| [US Patent 5,906,272, Electrical toggle-type switch](https://patentimages.storage.googleapis.com/69/07/3a/91e72c079bb4d7/US5906272.pdf)     | Spring arms, what holds the contacts apart, slider, silver contacts                      |

All three were compared as text.

## Found and fixed

| Place                                      | What was wrong                                                                                                              | Level         | Fixed in                 |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- | ------------- | ------------------------ |
| What the model simplifies                  | Nothing said that a white wire at a switch can be hot when the power comes to the lamp first                                | Stops release | the pull request for #55 |
| Assessment of Wire a light                 | The points of the new task let a learner pass without the practical wiring task                                             | Stops release | the pull request for #55 |
| Ground and neutral wire                    | They passed through the plastic at the holes of the box                                                                     | Fix first     | the pull request for #55 |
| Step The lamp shines                       | The contacts and screws were pale, so the path looked broken at the switch. In Off again, the fixed contact was pale        | Fix first     | the pull request for #55 |
| Step Off again                             | It did not say that there is still voltage up to the gap                                                                    | Fix first     | the pull request for #55 |
| Moving contact                             | Called brass. The source named another metal. It is now "metal"                                                             | Fix first     | the pull request for #55 |
| Handle                                     | The source was a rocker switch with a slider. It is now a toggle switch, and `simplifies` names the slider that is left out | Fix first     | the pull request for #55 |
| Complete view                              | It showed the back of the wall, and the handle was hidden. The model is now mirrored                                        | Fix first     | the pull request for #55 |
| Yellow cap                                 | One wire went in at each end. Now both go in at the same end                                                                | Fix first     | the pull request for #55 |
| Screws, ground, neutral                    | No quote backed brass, green, bare copper or the joined white wires                                                         | Fix first     | the pull request for #55 |
| Lab Switch a light                         | The goal left out steps that were checked, and the text of a step gave away the next answer                                 | Fix first     | the pull request for #55 |
| Screws of the switch                       | Missing, and `simplifies` did not say so                                                                                    | Can wait      | the pull request for #55 |
| Green screw                                | The ground wire ended inside its head. It now goes round the screw                                                          | Can wait      | the pull request for #55 |
| Wall                                       | The wires to the lamp passed through it without a hole                                                                      | Can wait      | the pull request for #55 |
| Moving contact                             | It turns as a stiff piece. `simplifies` now says so                                                                         | Can wait      | the pull request for #55 |
| Current, box, words of the lab and lessons | A dot beside the strip, a rule about room in the box, a sentence that was too long, two lesson steps that said the same     | Can wait      | the pull request for #55 |

## Not checked

- No electrician has looked at it, and no other person who knows the subject.
- The pages of the sources were read through a tool that answers from them. The raw pages and the drawings of the patent were not seen.
- It was not compared with a photo or a drawing of an open toggle switch.
- The reviewer saw still pictures and worked out the motion from the code. The running model, the close-ups and a screen reader were not tried.
- Of the course, only the steps that use the model were checked. The first part of the lab was played with the keyboard in 2D. It was not played in 3D, and the task in the assessment was not played.
- Known and left: the question about the black wire from the breaker nearly repeats the name of that part.

## Later changes

- 2026-12-28: the owner signed off the two sentences that touch safety, on the voltage up to the gap and on the white wire that can be hot. See the [comment](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/55#issuecomment-8167734085).
- 2026-12-29: the id changed from `light-switch` to `wall-switch`, because a tool in the room has the same id and two lessons could not open. The words are the same, and the files of the shapes and pictures are identical. That was compared, and nothing was looked at again. Rechecked by a [separate review agent](https://claude.ai/code/session_012bX6k97DwCAnddAog2hQMH), not the author. No safety sentence of the model has changed.
