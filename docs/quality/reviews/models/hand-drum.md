# Review of the study model Hand drum

- Verdict: passed
- Fingerprint: 8e0f297e92c0d546
- Reviewed: 2026-12-28
- Reviewer: an agent that did not make the model, in [this session](https://claude.ai/code/session_012bX6k8VMvA6ntSTzxPXAXb)

## Points

- [x] The name and description of every part match its source. The stand names no source
- [x] The text of every step matches its source, and the picture shows what the text says. Seen in still pictures of every step. In the complete view the dip of the skin at the tap does not show. In the cut-open view it does
- [x] Every fact, number, setting and reading was checked. The skin shakes 9 times, as the text says. The way to say the name agrees with the Oxford Learner's Dictionaries, which the model does not cite
- [x] Every quote is on its page, word for word. Through a reader that works from copies of the pages. The quotes are parts of longer sentences
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. With written descriptions. The rope cuts less than 1 mm into the lowest edge of the skin, which can not be seen
- [x] Each part moves the right way, and in the right order. Worked out from the code and from still pictures: tap, skin, air, quiet
- [x] Every difference that could mislead is listed in `simplifies`. It names the slow and large shaking, the rings of air, the missing hand, the missing third ring and most of the rope
- [x] The words of each view and part say what a person would see. Checked in the panel texts
- [x] All three views and every step were looked at on the low, medium and high tier. In still pictures. Turned round only at rest, complete and cut open, on the low and the high tier. The yellow rings are faint in the transparent view

## Compared with

All were compared as text, not with a photo side by side.

| Picture or drawing                                                                                           | What was compared                                                                                  |
| ------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| [Grinnell College, djembe](https://omeka-s.grinnell.edu/s/MusicalInstruments/item/1525)                      | Shell open at both ends, goatskin, rings, zigzag rope, 24.2 inches high with a head of 12.3 inches |
| [Museum of Fine Arts, Boston, goblet drum](https://mfaboston6.emuseum.com/objects/688115/goblet-drum-djembe) | Height, width and materials                                                                        |
| [Horniman Museum, HC.2014.38](https://www.horniman.ac.uk/object/HC.2014.38)                                  | One piece of hardwood and a skin                                                                   |
| [Afrodrumming, guide to djembe rope](https://afrodrumming.com/complete-guide-to-djembe-rope/)                | Top and bottom ring, and what the rope pulls                                                       |

## Found and fixed

"Before merging" means in the pull request that adds the model.

| Place                    | What was wrong                                                             | Level         | Fixed in       |
| ------------------------ | -------------------------------------------------------------------------- | ------------- | -------------- |
| Step The skin shakes     | The picture showed a still skin                                            | Stops release | Before merging |
| Top ring                 | It touched nothing, so it could not hold the skin                          | Stops release | Before merging |
| Stand                    | It sat below the thin middle and could not hold the drum                   | Fix first     | Before merging |
| Main source              | A wiki, and its quotes had added periods                                   | Fix first     | Before merging |
| Fact and simplifications | One claim without a source. The missing hand and third ring were not named | Fix first     | Before merging |
| Rings of air             | Hard to see on the brown wood                                              | Fix first     | Before merging |

## Not checked

A photo of a djembe. No drummer or drum maker has looked at it.

## Later changes

None.
