# Review of the study model Coulomb’s balance

- Verdict: passed
- Fingerprint: c138d1989dfdf139
- Reviewed: 2026-12-29
- Reviewer: a separate agent in the session https://claude.ai/code/session_012bX6k5ba99t3r6ZWYpyay8. Not the maker

## Points

- [x] The name and description of every part match its source. The base, field lines, push and flags have no source: the last three are listed as our own additions
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked
- [x] Every quote is on its page, word for word
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. The shorter tube is listed in `simplifies`
- [x] Each part moves the right way, and in the right order
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier

## Compared with

| Picture or drawing                                                          | What was compared                                                                                                                    |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Coulomb’s Fig. 1, printed page 205 of the Assis and Bucciarelli translation | Case, lid with two openings, tube, head with knob and pointer, rod with the fixed ball, needle with ball and paper disk, degree band |
| Text of chapter 11, sections 11.1 to 11.4                                   | Sizes, materials, the three tests (36; 126 and 18; 567 and 8.5 degrees), the weight of the wire, the uncertainty of 2 to 3 degrees   |

## Found and fixed

| Place        | What was wrong                             | Level     | Fixed in |
| ------------ | ------------------------------------------ | --------- | -------- |
| Step `back`  | The push and field arrows were faded       | Fix first | ff810991 |
| Part `disk`  | “Back end” was the wrong end of the needle | Fix first | ff810991 |
| `simplifies` | The shortened tube was not mentioned       | Fix first | ff810991 |
| Part `wire`  | Hard to see on the high tier               | Can wait  | ff810991 |

## Not checked

- No subject expert, such as a physicist or a historian of science, has looked at the model.
- The model was not used with a screen reader.

## Later changes
