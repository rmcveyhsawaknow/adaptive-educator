# Review of the study model pea-flower

- Verdict: passed
- Fingerprint: 1b64f5d63ae6ccb3
- Reviewed: 2026-12-28
- Reviewer: an independent agent that did not make the model, in https://claude.ai/code/session_012bX6k7BaKYo2AKf9g4aJ3x

## Points

- [x] The name and description of every part match its source. One gap that can wait: no named source says that the banner is folded over the others in the bud
- [x] The text of every step matches its source, and the picture shows what the text says. One gap that can wait: no named source for the petals that dry up and fall
- [x] Every fact, number, setting and reading was checked. The model has no settings or readings
- [x] Every quote is on its page, word for word. Read through a tool that quotes pages, not in the raw page
- [x] Each part is in the right place and has the right shape. Compared with written descriptions, not with a picture
- [x] Each part moves the right way, and in the right order
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier

## Compared with

| Picture or drawing                                                                | What was compared                                                                                                                     |
| --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| University of Michigan, Climbers, Pisum sativum (description)                     | 9 joined stamens and 1 free, one carpel, sepal teeth longer than the cup, curved style, 2 to 10 seeds, flower 1.5 to 3.5 cm           |
| University of British Columbia, Biology 343, Fabaceae (description)               | One banner, two wings, a keel of two petals around the inner parts                                                                    |
| MendelWeb, Drawing of a Flower (text)                                             | Joined sepals, filament and anther, sticky stigma, ovules in the ovary                                                                |
| Gregor Mendel, Experiments in Plant Hybridization, on MendelWeb (text)            | Stamens and stigma packed inside the keel, pollen on the stigma before the flower opens, crossing by hand, chance, round and wrinkled |
| University of Illinois Extension, The Great Plant Escape (text)                   | Tube from the stigma down the style into the ovary, ovule to seed, ovary to fruit                                                     |
| University of British Columbia, Biology 210, Development of Ovule and Seed (text) | One egg in each ovule, one sperm joins the egg, ovule to seed                                                                         |
| University of Florida, IFAS, Fertilization (text)                                 | Male cells move along the pollen tube                                                                                                 |
| John Innes Centre, round and wrinkled pea seeds                                   | When and why the wrinkled pea gets its folds                                                                                          |

## Found and fixed

| Place                            | What was wrong                                                                          | Level         | Fixed in                            |
| -------------------------------- | --------------------------------------------------------------------------------------- | ------------- | ----------------------------------- |
| source mendel, second quote      | Mixed two sentences of the page                                                         | Stops release | commit with this record             |
| wings, medium tier               | Two points flew about 210 mm away, a line in the picture, model small and off center    | Fix first     | de7c03f                             |
| ripe pod                         | Reached the edge of the picture on low and high                                         | Fix first     | de7c03f                             |
| stamens, transparent view        | The solid sheath hid ovary, ovules and egg cells                                        | Fix first     | de7c03f                             |
| step tubes, transparent view     | The tubes were hidden in the solid style                                                | Fix first     | de7c03f                             |
| step pollen                      | Text said it drops, picture showed it rise. Anthers do not open                         | Fix first     | de7c03f, the second in `simplifies` |
| step closed, banner              | Text said shut tightly, the front was open                                              | Fix first     | de7c03f, the rest in `simplifies`   |
| free stamen                      | Outside the keel at its base, ended in the air when cut                                 | Fix first     | de7c03f                             |
| banner, medium and high tier     | Ridges looked like several petals                                                       | Fix first     | de7c03f                             |
| wrinkled pea, step pod           | Wrinkled while it grew, against the model's own fact                                    | Fix first     | de7c03f                             |
| cut.removes                      | Garbled sentence in the cut open view                                                   | Fix first     | de7c03f                             |
| style, and the lab hint about it | Called green, but red in the cut open view                                              | Fix first     | 57f5c1e                             |
| art/study/kit.ts                 | A new way to store light would have put the next build of the heart over its size limit | Fix first     | 57f5c1e                             |
| banner and sepals                | Banner went through the sepals                                                          | Can wait      | de7c03f                             |
| steps pod and peas, cut open     | Loose dot beside the pod                                                                | Can wait      | de7c03f                             |
| peas                             | Last pea covered the cut rim, no stalks                                                 | Can wait      | de7c03f, the stalks in `simplifies` |
| ovules                           | Called a young seed before fertilization                                                | Can wait      | de7c03f                             |
| sepals                           | "Stays on the pod" was not in the named sources                                         | Can wait      | de7c03f                             |
| wings and banner                 | Wings poked through the banner near the upper sepal                                     | Can wait      | 57f5c1e                             |
| step tubes, part pollen cells    | No named source for the male cell inside the tube                                       | Can wait      | commit with this record             |
| step pod                         | No named source for the petals that dry up and fall                                     | Can wait      | open                                |
| step tubes, transparent view     | Single tubes are hard to tell apart                                                     | Can wait      | open                                |
| banner                           | No named source for its place in the bud                                                | Can wait      | open                                |

## Not checked

- No person who knows the subject, such as a botanist or biology teacher, has looked at it.
- No photo or drawing was compared by eye. The source sites could only be read as text. The MendelWeb drawing itself was not seen.
- No frame rate on a real phone, and no screen reader used by a person.
- The lab was played to the end in 2D, and up to the pairs step in 3D, before the last small fixes. After them, only its first two steps were played again. The assessment task was played only by the tests.
- Of the course How life changes, only what changed with this model was looked at.

## Later changes

- 2026-12-28, 8bc9c11: three sources were replaced by Mendel's paper, University of Illinois Extension and UBC Biology 210. Only the sources and what they are named for were checked again.
- 2026-12-28, commit with this record: the reviewer's last two wishes, word for word as the reviewer gave them: the quote from Mendel corrected, and the Florida source added. The reviewer named these as the conditions for "passed", and the maker applied them.
