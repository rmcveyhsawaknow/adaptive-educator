# Review of the study model Lower back under a load

- Verdict: passed
- Fingerprint: 83725d8d048e1718
- Reviewed: 2026-12-30
- Reviewer: a second agent that did not make the model, for the pull request with the health courses (#718)

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked. The model has no settings and no readings
- [x] Every quote is on its page, word for word. Read through a reader that answers from stored copies of the pages, so the raw pages were not seen
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. The owner was shown pictures of the model, whole and cut open, with links to the pictures named below, and answered on 2026-12-29 that they match. The agents compared written descriptions only.
- [x] Each part moves the right way, and in the right order. From still pictures and the motion code, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. Also turned: the cut view at steps 3 and 4, the other two views at step 4 only

## Compared with

| Picture or drawing                                                                                                                                                                                                             | What was compared                                                       |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------- |
| [Drawing of the lower spine from the side, Wellcome Collection](https://commons.wikimedia.org/wiki/File:Anatomical_illustrtaion;_lumbar_and_pelvic_bones,_side_view_Wellcome_L0037968.jpg), by the owner                       | Shape and place of the parts                                            |
| [Drawing of the lumbar bones](https://commons.wikimedia.org/wiki/File:Lumbar_vertebrae_lateral.png), by the owner                                                                                                              | Shape and place of the parts                                            |
| [Introduction to Ergonomics for Healthcare Workers, NIOSH](https://stacks.cdc.gov/view/cdc/188600/cdc_188600_DS1.pdf), written description                                                                                     | The lever: 6.5 cm to the muscles, up to 63.5 cm to the load             |
| [Lumbar vertebrae](https://en.wikipedia.org/wiki/Lumbar_vertebrae), [Sacrum](https://en.wikipedia.org/wiki/Sacrum) and [Cauda equina](https://en.wikipedia.org/wiki/Cauda_equina), Wikipedia, written descriptions             | Order and shape of the bones, spikes as plates, where the cord ends     |
| [Safe Patient Handling, OSHA](https://www.osha.gov/sites/default/files/publications/OSHA3708.pdf) and [Heavy Lifting, OSHA](https://www.osha.gov/etools/electrical-contractors/materials-handling/heavy), written descriptions | The limit of 35 pounds, lifting by hand, bending                        |
| [Intervertebral disc](https://en.wikipedia.org/wiki/Intervertebral_disc) and [Spinal disc herniation](https://en.wikipedia.org/wiki/Herniated_nucleus_pulposus), Wikipedia, written descriptions                               | Ring and core of a disc, which way the core moves, which discs give way |

## Found and fixed

| Place                | What was wrong                                                                                                                                                                 | Level         | Fixed in                  |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------- | ------------------------- |
| Arrow of the muscles | It ran outside the body in the hollow of the back. It now follows the muscle                                                                                                   | Fix first     | the pull request for #718 |
| Limit of 35 pounds   | It could be read as a safe weight. The text now says that it is not                                                                                                            | Stops release | the pull request for #718 |
| Skin                 | Its triangles were inside out, so the skin looked like muscle in the cut view                                                                                                  | Fix first     | the pull request for #718 |
| Box while bending    | The end of the bar was hidden in the box, so nine steps could not be counted                                                                                                   | Fix first     | the pull request for #718 |
| Twisting             | Missing in `simplifies`                                                                                                                                                        | Fix first     | the pull request for #718 |
| Hip bones and cord   | The text said that the spine stands on the hip bones, and it stands on the sacrum. The cord was called a loose bundle along the whole lower back, without saying where it ends | Fix first     | the pull request for #718 |
| Harm from bending    | `simplifies` said, without a source, that bending once does not break a healthy disc                                                                                           | Fix first     | the pull request for #718 |
| Spikes of the bones  | They looked like loose balls in the cut view. They are plates now                                                                                                              | Fix first     | the pull request for #718 |
| Cut faces            | Fat, skin and muscle have the same red, and nothing said so                                                                                                                    | Fix first     | the pull request for #718 |

## Not checked

- No agent has opened the pictures. That comparison is the owner's alone.
- No nurse, doctor or therapist has looked at it.
- Not seen in the app, in a room or while it runs. The reviewer did not run the tests.
- Safety texts, such as the limit of 35 pounds, wait for the sign-off of the owner together with the course Move people safely.
- The holes in some spikes on the low tier (#835) were closed on 2026-12-30.

## Later changes

- 2026-12-30, [#835](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/835), rechecked by the Quality team, not the author. Only the light copy has changed: the spikes of the bones are closed plates, and the back muscles keep farther away from the bones. Every view and step was looked at, and the model was turned round. It was compared with the high copy, and at rest with the old light copy. The holes are gone, the spikes have the place and the slope of the high copy, and the arrow, the nerves and the discs are where they were. Between the spikes, narrow dark gaps show in the cut muscle. That is no wrong fact. It was also seen in its room in the lab `plan-the-move`. No text has changed.
