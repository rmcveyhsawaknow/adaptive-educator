# Review of the study model Pencil

- Verdict: passed
- Fingerprint: cf966b15ff4c24b5
- Reviewed: 2026-12-28
- Reviewer: an agent that did not make the model, in [this session](https://claude.ai/code/session_012bX6k8VMvA6ntSTzxPXAXb)

## Points

- [x] The name and description of every part match its source
- [x] The text of every step matches its source, and the picture shows what the text says. The step about the sharpener rests on a photo caption with sharpened pencils
- [x] Every fact, number, setting and reading was checked. 6 to 9 pencils from one sandwich, 4 to 7 coats of paint
- [x] Every quote is on its page, word for word. All 4, through a reader that works from copies of the pages
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. Compared with a photo by a second reviewer, see "Later changes"
- [x] Each part moves the right way, and in the right order. Worked out from the code at 13 moments: core, top wood, paint, band with eraser, point
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see. Read in the panel texts and the flat view
- [x] All three views and every step were looked at on the low, medium and high tier. In still pictures. Turned round only at rest

## Compared with

The first row is a photo. The others were compared as text.

| Picture or drawing | What was compared |
| --- | --- |
| [A broken pencil, photo on Wikimedia Commons](https://commons.wikimedia.org/wiki/File:A_broken_pencil.jpg) | Six flat sides, core in the middle of the wood, bare wood at the sharpened point, ribbed round band, round eraser in the band |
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

A photo of a pencil cut along its length, so the two slats and the glue rest on written descriptions. The live movement in the app. No pencil maker has looked at it.

## Later changes

- 2026-12-29: the stills of the model were laid beside the photo in the [kindergarten to grade 2 review](https://claude.ai/code/session_012bX6k4rubvXbxfEUTfE23z). Every part has the right place and shape. The pencil in the photo has a silver band and orange wood, the model a golden band and green paint. The model itself did not change.
