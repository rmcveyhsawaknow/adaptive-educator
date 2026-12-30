# Review of the study model Ammonia plant

- Verdict: passed
- Fingerprint: 222fe9a4dd04c3a4
- Reviewed: 2026-12-30
- Reviewer: a separate agent in the session https://claude.ai/code/session_012bX6k5ba99t3r6ZWYpyay8. Not the maker

## Points

- [x] The name and description of every part match its source
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked. The percents and batches are the course’s own rounded examples, and `simplifies` says so
- [x] Every quote is on its page, word for word
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. The drawing shows the order of the parts, not their shapes
- [x] Each part moves the right way, and in the right order. Checked in still pictures and in the code of the motion
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier

## Compared with

| Picture or drawing                            | What was compared                                                                                                                                                                                                                                                            |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Flow scheme in “The Haber Process”, Chemguide | Nitrogen and hydrogen go in, over the iron, and are cooled. Liquid ammonia leaves at the bottom, and the rest joins the new gas before the reactor. The order and the joins match. The scheme shows cooling and separating as one box, and the model has a cooler and a drum |

## Found and fixed

| Place                   | What was wrong                                                                                                 | Level         | Fixed in              |
| ----------------------- | -------------------------------------------------------------------------------------------------------------- | ------------- | --------------------- |
| Tap, step 6             | The lever lay across the pipe when open and along it when shut                                                 | Stops release | ff810991              |
| Steps 2 and 3, low tier | Loose atoms and new ammonia hung where there was no iron. The trays went pale on every tier                    | Stops release | ff810991 and 169ff407 |
| `simplifies`            | Left out that atoms stick to the iron, that percent is taken by weight, and that the catalyst is not pure iron | Can wait      | ff810991              |
| Part `liquid`           | “Has no color” was not on the cited page. The sentence was taken out                                           | Can wait      | ff810991              |

## Not checked

- No subject expert, such as a chemist or a chemical engineer, has looked at this model.
- The shapes of the vessels were not compared with a maker’s drawing. The flow scheme shows only boxes.
- The moving model was not watched in the app.
- That a lever along the pipe means open is general knowledge. No source of the model says it.
- The percents are close to published values as the reviewer remembers them. No cited source gives a table.

## Later changes

- 2026-12-30, [#1392](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1392), rechecked by the Quality team, not the author. The readings are now shares by weight, 54 to 30% and 30 to 54%, and there are 5 to 9 batches a day. They are rounded to a straight line, and `simplifies` says that they are by weight and that tables usually count molecules. 27 of 100 molecules are 42.5% of the weight, as it says. No shape, part or step has changed. The model was used again in the lesson, the lab and the task, in 3D and in flat view.
