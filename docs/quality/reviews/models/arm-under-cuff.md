# Review of the study model Arm under a blood pressure cuff

- Verdict: passed
- Fingerprint: c2df011a1233a13f
- Reviewed: 2026-12-28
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
- [x] All three views and every step were looked at on the low, medium and high tier. The low and high tiers were sampled again after the corrections

## Compared with

| Picture or drawing                                                                                                                          | What was compared                                                 |
| ------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| [Drawing of a blood pressure measurement](https://commons.wikimedia.org/wiki/File:202306_Blood_Pressure_Measurement_Male.svg), by the owner | Shape and place of the parts                                      |
| [Photo of a measurement](https://commons.wikimedia.org/wiki/File:Blood_pressure_measurement.jpg), by the owner                              | Shape and place of the parts                                      |
| [Nursing Skills 2e, 3.2 and 3.5](https://wtcs.pressbooks.pub/nursingskills/chapter/3-2-blood-pressure-basics/), written steps               | Place of the cuff and the stethoscope, the first and the last tap |
| [Brachial artery, Wikipedia](https://en.wikipedia.org/wiki/Brachial_artery), written description                                            | Way of the artery, where it divides and where its pulse is felt   |

## Found and fixed

| Place              | What was wrong                                                                                              | Level     | Fixed in                  |
| ------------------ | ----------------------------------------------------------------------------------------------------------- | --------- | ------------------------- |
| First and last tap | The taps did not come at the numbers 118 and 76. The pressure now falls more slowly, and a test checks both | Fix first | the pull request for #718 |
| Artery             | A source did not name the vessel. It was replaced, and the text now says where the artery divides           | Fix first | the pull request for #718 |
| Low tier           | Parts touched and showed specks. The gaps are larger                                                        | Fix first | the pull request for #718 |

## Not checked

- No agent has opened the pictures. That comparison is the owner's alone.
- No nurse or doctor has looked at it.
- Not seen in a room or while it runs.
- Known and left: the cut faces of fat and cuff are red (named in `simplifies`), two pale specks on the low tier, and a dial without written numbers.

## Later changes

None.
