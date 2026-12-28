# Review of the study model Pencil

- Verdict: changes needed
- Fingerprint: cf966b15ff4c24b5
- Reviewed: 2026-12-28
- Reviewer: an agent that did not make the model, in [this session](https://claude.ai/code/session_012bX6k8VMvA6ntSTzxPXAXb)

Only one point is open: the shape has not been compared with a photo or drawing. No other error is known.

## Points

- [x] The name and description of every part match its source
- [x] The text of every step matches its source, and the picture shows what the text says. The step about the sharpener rests on a photo caption with sharpened pencils
- [x] Every fact, number, setting and reading was checked. 6 to 9 pencils from one sandwich, 4 to 7 coats of paint
- [x] Every quote is on its page, word for word. All 4, through a reader that works from copies of the pages
- [ ] Each part is in the right place and has the right shape, compared with a named picture or drawing. Not done. Only written descriptions were read
- [x] Each part moves the right way, and in the right order. Worked out from the code at 13 moments: core, top wood, paint, band with eraser, point
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see. Read in the panel texts and the flat view
- [x] All three views and every step were looked at on the low, medium and high tier. In still pictures. Turned round only at rest

## Compared with

All were compared as text, not with a photo side by side.

| Picture or drawing | What was compared |
| --- | --- |
| [How Products Are Made, pencil](https://www.madehow.com/Volume-1/Pencil.html) | Grooves, core, second slat on top, band and eraser |
| [Smithsonian Magazine](https://www.smithsonianmag.com/innovation/see-inside-one-americas-last-pencil-factories-180982344/) | Coats of paint |
| [Ticonderoga](https://www.weareticonderoga.com/journey-of-a-pencil/) and [HowStuffWorks](https://science.howstuffworks.com/innovation/science-questions/question465.htm) | Grooves, second slat and coats |

## Found and fixed

"Before merging" means in the pull request that adds the model.

| Place | What was wrong | Level | Fixed in |
| --- | --- | --- | --- |
| Steps core, glue, coat and point | The eraser went pale, although it was in place | Fix first | Before merging |
| Step A point | It named a source that does not speak of sharpening. The maker changed this after the reviewer looked | Can wait | Before merging |

## Not checked

A photo of a cut pencil. The live movement in the app. No pencil maker has looked at it.

## Later changes

None.
