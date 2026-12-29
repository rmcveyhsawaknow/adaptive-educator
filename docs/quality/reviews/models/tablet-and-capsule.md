# Review of the study model tablet-and-capsule

- Verdict: passed
- Fingerprint: 6a3667555c51109a
- Reviewed: 2026-12-29
- Reviewer: a second agent in the [session of the maker](https://claude.ai/code/session_012bX6k6YMCu71wwFP5YLhLp). Not the maker

## Points

- [x] The name and description of every part match its source
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked. The film thickness, the enteric coat and the cycle of 20 seconds were checked. The size of a real tablet, hundreds of pellets and minutes to hours are common knowledge without a source here. There are no settings or readings
- [x] Every quote is on its page, word for word. Checked through WebFetch, not in the raw page. The page of Open RN has a curly apostrophe where the file has a straight one
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. With written descriptions and by measuring the positions, not with a picture side by side
- [x] Each part moves the right way, and in the right order. Checked in the numbers of the whole cycle and in still pictures of every step
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. In still pictures, not in the running app

## Compared with

All of these are written descriptions.

| Picture or drawing                                                                                                                                                                      | What was compared                                                          |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| [Capsules, UNC Pharmaceutics and Compounding Laboratory](https://pharmlabs.unc.edu/labexercises/compounding/capsules/)                                                                  | Longer body, shorter cap that fits over it                                 |
| [A Review of Disintegration Mechanisms, 2017](https://pmc.ncbi.nlm.nih.gov/articles/PMC5382187)                                                                                         | The core breaks into granules, the disintegrant swells in all directions   |
| [Impact of immediate release film coating, 2024](https://strathprints.strath.ac.uk/90115/7/Ma-etal-JCR-2024-Impact-of-immediate-release-film-coating-on-the-disintegration-process.pdf) | Water passes the film, the film dissolves, the core comes apart            |
| [Enteric-Coated HPMC Capsules, 2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC7465055)                                                                                                  | Coated pellets in an uncoated shell, closed in acid, open in the intestine |
| [Physiological Parameters for Oral Delivery, 2010](https://pmc.ncbi.nlm.nih.gov/articles/PMC3025274)                                                                                    | A drug has to dissolve before it is absorbed                               |
| [Small and Large Intestine, SEER Training Modules](https://www.training.seer.cancer.gov/anatomy/digestive/regions/intestine.html)                                                       | Folds and villi enlarge the surface                                        |
| [Nursing Pharmacology 2e, 1.3 Absorption, Open RN](https://wtcs.pressbooks.pub/pharmacology2e/chapter/1-3-absorption/)                                                                  | From the intestine into the blood, then through the liver                  |

## Found and fixed

The last column has the fingerprint of the copy in which the fix was checked.

| Place                                      | What was wrong                                                       | Level    | Fixed in         |
| ------------------------------------------ | -------------------------------------------------------------------- | -------- | ---------------- |
| Step open                                  | The cap still covered the mouth of the body                          | must     | 70cce8ba73aff095 |
| Source coat                                | First quote was not word for word                                    | must     | 70cce8ba73aff095 |
| Part film-coat                             | Swallowing was not in the source                                     | should   | 70cce8ba73aff095 |
| Step wet                                   | Water had not reached the grains, and their growth could not be seen | should   | 6a3667555c51109a |
| Parts stomach and blood-vessel, step blood | Sources did not support acid, blood or liver                         | should   | 70cce8ba73aff095 |
| Parts drug-grains and dissolved-drug       | No source for "only dissolved drug can pass"                         | should   | 70cce8ba73aff095 |
| Pellets                                    | Coats overlapped by 1.0 mm                                           | should   | 70cce8ba73aff095 |
| Swelling grains                            | 8 pairs overlapped drug grains by up to 0.9 mm                       | should   | 6a3667555c51109a |
| Capsule                                    | The edge of the body came through the round end of the cap           | should   | 6a3667555c51109a |
| simplifies                                 | Folds, vessel, film thickness and lumps were missing                 | should   | 70cce8ba73aff095 |
| Step whole                                 | The swelling grains were pale                                        | should   | 70cce8ba73aff095 |
| Tablet, stand, step open                   | The tablet sank 0.5 mm into the floor, and two wordings were wrong   | can wait | 70cce8ba73aff095 |

## Still open

None of these holds the model up.

| Place                   | What is wrong                                                                                    | Level    |
| ----------------------- | ------------------------------------------------------------------------------------------------ | -------- |
| Pellets on the folds    | As they shrink they hover, 1.9 mm at "The pellets open later" and 3.3 mm at "Into the blood"     | can wait |
| Upper lumps of the core | They float 4 to 6 mm above their first place. `simplifies` says that fluid surrounds everything  | can wait |
| Blood vessel and posts  | The vessel hangs 2.3 mm above the base, and floor and wall end 0.5 mm short of the posts         | can wait |
| Dots at the wall        | They pass in front of the cut face, not inside the tissue                                        | can wait |
| End of the cycle        | For about 0.2 seconds the growing body of the capsule cuts through three pellets by up to 2.7 mm | can wait |

## Not checked

- No pharmacist, nurse or teacher has looked at the model.
- No part was compared with a photo or drawing, only with written descriptions.
- The model was not opened in the running app: no motion, labels, close-ups or phone view. Turned pictures were looked at only for the closed model, on the low and high tier.
- The pictures of the low and high tier were made with the maker's tools, not by the reviewer.
- Quotes were read through WebFetch, not in the raw page.
- Of the course, only the places that show this model were read. The course needs its own review.

## Later changes
