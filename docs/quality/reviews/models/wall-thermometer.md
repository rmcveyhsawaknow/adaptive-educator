# Review of the study model Wall thermometer

- Verdict: passed
- Fingerprint: d7e7b6d138fe7492
- Reviewed: 2026-12-28
- Reviewer: an agent that did not make the model, in [this session](https://claude.ai/code/session_012bX6k8VMvA6ntSTzxPXAXb)

## Points

- [x] The name and description of every part match its source. The board, the scale, the cup and the holders name no source. They say only what can be seen or what the part is for
- [x] The text of every step matches its source, and the picture shows what the text says. Seen in still pictures of every step
- [x] Every fact, number, setting and reading was checked. The red line stands at 50 and at 80, and small lines are 2 apart
- [x] Every quote is on its page, word for word. Through a reader that works from copies of the pages
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. With written descriptions
- [x] Each part moves the right way, and in the right order. Worked out from the code and from still pictures: up, longest, down
- [x] Every difference that could mislead is listed in `simplifies`. It names the wide tube, the even day, the one scale and the liquid that stays the same
- [x] The words of each view and part say what a person would see. Checked in the panel texts
- [x] All three views and every step were looked at on the low, medium and high tier. In still pictures. Turned round only at rest, complete and cut open, on the low and the high tier

## Compared with

All were compared as text, not with a photo side by side.

| Picture or drawing                                                                         | What was compared                                                                             |
| ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| [Smithsonian, thermometer NMAH 1420582](https://si.edu/object/thermometer%3Anmah_1420582)  | Glass tube, red liquid, metal guard on the bulb, scale of 26 to 102 °F, plate on a wood board |
| [NIST SP 1088](https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication1088.pdf) | Bulb, thin tube and scale                                                                     |

## Found and fixed

"Before merging" means in the pull request that adds the model.

| Place                                       | What was wrong                             | Level     | Fixed in       |
| ------------------------------------------- | ------------------------------------------ | --------- | -------------- |
| Line on F and C, words of the cut-open view | They did not match the picture             | Fix first | Before merging |
| Fact on alcohol                             | Surer than its source                      | Fix first | Before merging |
| First quote                                 | Cut short, with a period that is not there | Fix first | Before merging |
| Steps 2 and 4                               | Both stood at 65                           | Can wait  | Before merging |

## Not checked

A photo of a wall thermometer. A person who knows the subject has not looked at it.

## Later changes

None.
