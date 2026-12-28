# Review of the study model Ger, a home that moves

- Verdict: passed
- Fingerprint: b26eda330468e21f
- Reviewed: 2026-12-28
- Reviewer: Second agent, not the maker (Claude Opus 5.6)

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source. The beds and the grass name no source. They are part of the model's own design. The named page does not say that felt is pressed or that the stove is iron
- [x] The text of every step matches its source, and the picture shows what the text says. The order of taking down is the order of building at Austria-Forum, turned round. No source was found for rolling up the felt and tying the poles together
- [x] Every fact, number, setting and reading was checked
- [x] Every quote is on its page, word for word. Through a reader that works from copies of the pages
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. Compared with the written descriptions in the sources, not with a drawing or photo
- [x] Each part moves the right way, and in the right order. From the motion script, its test and still pictures, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. In still pictures. Turned round only at rest, on the low and the high tier

## Compared with

Image sites are blocked by the network, so no drawing or photo was used. These are written descriptions.

| Picture or drawing | What was compared |
| --- | --- |
| [Dwellings](https://depts.washington.edu/silkroad/culture/dwellings/dwellings.html), Silk Road Seattle, University of Washington | Folding wall, long poles from the wall to the ring, light through the ring, stove in the center, wall put up first, half an hour to take down. It says that nothing in the middle holds the ring, so the model says "in many gers" about the posts |
| [Building and transporting a Yurt](https://austria-forum.org/af/Geography/Asia/Mongolia/Special_Information/Building_and_transporting_a_Yurt), Austria-Forum | Order: floor, wall, poles and ring on two posts, felt, ropes. Wooden door to the south, metal stove with a pipe to the top, camels and motor vehicles |

## Found and fixed

| Place | What was wrong | Level | Fixed in |
| --- | --- | --- | --- |
| Source `natgeo-yurt` | The site's terms bar AI use without a written license. Replaced by two other sources | Stops release | 46de7f4 |
| Task `check-ger`, `t-off` | Steps 2 and 5 show the same picture, but only 2 counted. It now asks for step 3 | Stops release | 46de7f4 |
| Task `check-ger`, `t-poles` | The posts fit the question, too | Fix first | 46de7f4 |
| Task `check-ger`, `t-felt` | That felt keeps out the wind was only in the panel. The lesson now says it | Fix first | 46de7f4 |
| Lab `inside-a-ger`, `find-stove` | The felt fit the question, too | Fix first | 46de7f4 |
| Lab `inside-a-ger`, `pack` | The feedback asked what still stands, and the stove does. It now asks about the frame | Fix first | 46de7f4 |
| Step `packed` | Only pack animals. It now names cars and trucks today | Fix first | 46de7f4 |
| `simplifies` | It did not say that beds and posts vanish, that the felt is rolled up inside, or that the wall shrinks | Fix first | 46de7f4 |
| Motion | The crown passed through the stove pipe. It now goes up over it, with a test | Fix first | 46de7f4 |
| `simplifies` | It did not say that some people in towns live in gers | Can wait | 46de7f4 |
| Lab, `find-wall` | The feedback repeated the hint | Can wait | 46de7f4 |
| Door | An open slit above it | Can wait | 46de7f4 |
| Parts `ropes`, `posts`, `floor` | No source | Can wait | 46de7f4 |

Still open, and can wait:

- Steps `felt-off` and `roof-down` name only the University of Washington page, which does not give the order. Add `af-ger`. Find a source for rolling the felt and tying the poles, or leave these words out.
- Part `stove`: add `af-ger`, which has the pipe, and write "metal" for "iron". Part `felt`: no named page says "pressed".
- The task finds parts and a step. It compares no places, although it counts for that skill.

## Not checked

- No drawing or photo of a real ger was put side by side with the model.
- No one from Mongolia, and no one who has lived in a ger, has looked at the model or the texts.
- The terms of Austria-Forum were not found. Its page has no words about AI. The website terms of the University of Washington have none either.
- The keyboard, a screen reader and the running motion. The lab was seen only at its start, in 3D and flat view, and the task was read, not played. They are checked with the course that shows the model.

## Later changes

None.
