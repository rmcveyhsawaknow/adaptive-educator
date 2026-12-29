# Review of the study model Insulated bottle

- Verdict: passed
- Fingerprint: c06eafa3125ab134
- Reviewed: 2026-12-29
- Reviewer: a second agent session, started by the maker's session for #1055. Not the maker. First look at commit ab7c4650, second look at bc0d0c6b

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source. Parts without a source, such as the lid and the foot, were checked against the picture
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked. The model has no settings or readings
- [x] Every quote is on its page, word for word. They were checked through a fetch tool that answers questions about a page, not by reading the raw page
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. No drawing could be seen, so this was compared with the named descriptions in words below
- [x] Each part moves the right way, and in the right order
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier, in both looks

## Compared with

| Picture or drawing                                 | What was compared                                                                                                                                                                                                           |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| US patent 4,427,123 A, text                        | Two steel bottles joined at the tips of their necks, the empty space between them, walls of 0.5 and 0.6 mm, and a shiny copper or silver layer on the outside of the inner bottle. The drawings of the patent were not seen |
| University of Sydney, Thermos Flask tutorial, text | Double wall, silvered walls, and the places where the walls meet. Its drawing was not seen                                                                                                                                  |
| Thermos L.L.C., How Vacuum Insulation Works, text  | The gap without air, the cool outside, and supports at the base and top                                                                                                                                                     |

## Found and fixed

| Place                                            | What was wrong                                                                                                            | Level     | Fixed in                                                    |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- | --------- | ----------------------------------------------------------- |
| Step `shine`, part `outer-wall`                  | The text said that both walls are shiny at the gap, but the picture showed the inner side of the outer wall in blue paint | Fix first | bc0d0c6b. That side is bare metal now, and the part says so |
| Part `way-out`                                   | The third arrow, straight up through the lid, was not in the text                                                         | Fix first | bc0d0c6b                                                    |
| `simplifies`, quotes of the University of Sydney | The quote stopped before the words on a support at the bottom, and the model did not say that some bottles have one       | Fix first | bc0d0c6b                                                    |
| Part `steam`                                     | White arrow tips were hard to see on a white ground                                                                       | Can wait  | bc0d0c6b. They are pale gray now, and the text says so      |
| Low tier, `complete` view, steps 2 and 3         | A tiny pale mark on the left side of the lid                                                                              | Can wait  | Not fixed. It misleads nobody                               |

## Not checked

- No person who knows the subject, such as a physicist or a maker of such bottles, has looked at the model.
- No drawing of a real bottle was laid beside the model. The shapes were compared with texts.
- The quotes were checked with a tool that reads the page and answers. The host of the Sydney file could not be reached directly.
- The motion between the steps was read in its code and its test, and not watched as a film. The look on a real phone and with a screen reader was not checked.

## Later changes
