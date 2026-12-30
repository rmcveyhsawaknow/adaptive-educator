# Review of the study model Bending arm

- Verdict: passed
- Fingerprint: 3af9ade17c039503
- Reviewed: 2026-12-29
- Reviewer: [Improvements and quality team](https://claude.ai/code/session_012bX6k4vJF9875LQ2vSroma). Not the maker

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked. The model has no settings and no readings
- [x] Every quote is on its page, word for word. Read through a tool that answers from the pages, so the raw pages were not seen
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. The owner was shown two pictures of the model, half bent and fully bent, with a link to the picture named below, and answered on 2026-12-29 that they match. The shapes come from the atlas BodyParts3D, and the agents compared their places with written descriptions only
- [x] Each part moves the right way, and in the right order. From still pictures, the motion code and its tests
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier, and turned round

## Compared with

| Picture or drawing | What was compared |
| --- | --- |
| [Biceps, Wikipedia: “Movement of biceps and triceps when arm is flexing”](https://en.wikipedia.org/wiki/Biceps), picture, by the owner | Place of both muscles, and how the biceps gets short and thick when the elbow bends |
| [Biceps, Wikipedia](https://en.wikipedia.org/wiki/Biceps), written description | Two heads at the shoulder blade, end at the radius, turns the palm up |
| [Brachialis muscle, Wikipedia](https://en.wikipedia.org/wiki/Brachialis_muscle), written description | From the lower half of the upper arm bone to the ulna |
| [Triceps, Wikipedia](https://en.wikipedia.org/wiki/Triceps), written description | Three heads, one of them at the shoulder blade, end at the tip of the elbow |

## Found and fixed

Nothing had to be corrected. The last open point was the look at a picture of the bent arm next to a drawing. The owner made it on 2026-12-29.

## Not checked

- No agent has seen the picture. That comparison is the owner's alone.
- No nurse, doctor or anatomy teacher has looked at it. See [#1141](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1141).
- Not seen while it runs.
- Known and left: the front page of the book by WisTech Open names a license that forbids commercial use, and the page that is cited names CC BY 4.0. Only facts and four short quotes are taken from it.

## Later changes

- 2026-12-29: the owner answered "Matches" in the photo check of this fingerprint. The model did not change.
- 2026-12-29, [#1140](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1140): the line `"person": true` gives the model a button for the color of the skin. No shape, text, step or source changed, so the owner’s photo check stands. The button was pressed with the keyboard in the lesson “A body on the stairs”, in 3D. All five colors were looked at in the views complete, transparent and cut open. Only the skin changes, muscles and bones keep their colors, and the new color is said to a screen reader.
