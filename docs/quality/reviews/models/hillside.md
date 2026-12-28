# Review of the study model hillside

- Verdict: passed
- Fingerprint: b3e66388eba38414
- Reviewed: 2026-12-28
- Reviewer: Second agent, not the maker (Claude Opus 5.6)

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source. Rock, soil, cloud, rain and board name no source. They were checked against common knowledge
- [x] The text of every step matches its source, and the picture shows what the text says. In step 2, the water on the bare side can be seen in the cut open and transparent views, but hardly in the complete one
- [x] Every fact, number, setting and reading was checked. The model has no settings or readings
- [x] Every quote is on its page, word for word. Through a reader that works from copies of the pages, in the first check. The quote from the National Park Service was checked when it was added
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. With written descriptions, not with a picture side by side
- [x] Each part moves the right way, and in the right order. From still pictures of every step and the motion file, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. In still pictures. Turned round at rest on the low and the high tier, and at steps 2 to 4 on the high tier

## Compared with

| Picture or drawing | What was compared |
| --- | --- |
| [Soil erosion: causes and effects](https://www.ontario.ca/page/soil-erosion-causes-and-effects), Government of Ontario. Its text, not its figures | Drops that break up soil, faster and slower runoff, channels in the slope, and soil that is left at the bottom |
| [Reducing Erosion with Native Plants](https://www.nps.gov/articles/000/reducing-erosion-with-native-plants.htm), National Park Service. Its text | Fibrous roots of grasses that hold soil and keep it from washing away |

## Found and fixed

| Place | What was wrong | Level | Fixed in |
| --- | --- | --- | --- |
| Green side, all steps | A brown strip ran down the middle, before any rain | Fix first | 958d0e6. A thin dark seam is left |
| Step 2, running water | The muddy water could not be told from the soil | Fix first | 958d0e6, in the cut open view, which the lessons and the lab use |
| Step 4 | The deep cuts could not be seen from the front | Fix first | 958d0e6. The bare side now faces the learner |
| Task `check-hill` | The text of step 4 and the name of the part gave away the last answer, and the pile was not taught | Fix first | 958d0e6 |
| Lab step `find-grains` | The goal and the step before it named the part | Fix first | 958d0e6 |
| `simplifies` | Too large grains, and water as separate drops, were not listed | Fix first | 958d0e6 |
| Pile | Water and grains went into it, and it started with an upright wall | Can wait | 958d0e6 |
| Lab step `run-down` | Grains also ran down in step 3 | Can wait | 958d0e6 |
| Part `water` | "Clear" had no source | Can wait | 958d0e6 |
| Part `soil` | "It is as thick on both sides" was not plain | Can wait | 958d0e6 |
| Step 2, complete view | The near edge of the cuts hides most of the water on the bare side | Can wait | Open |
| Cut face | Hard-edged shadows look like more layers and holes | Can wait | Open |
| Moved soil, complete view | Its lower edge is ragged on the front face of the block | Can wait | Open |
| Between steps 3 and 4 | It still rains and water runs, but the bare side loses no more soil | Can wait | Open |
| Task `check-hill` | Cutting the hill open is one of three steps and does not test erosion | Can wait | Open |

## Not checked

- No person who knows the subject has looked at it.
- It was not compared with a photo or a drawing. The network blocks the sites with pictures.
- The running motion was not watched. The lab was opened in 3D and in 2D, but not played.
- The reading level was judged by reading, not measured.
- A screen reader was not used.

## Later changes

- 2026-12-28, 12a4711: The National Geographic page was replaced by one of the National Park Service for the roots. Its quote is on the page word for word, and it backs the part `roots`, steps 3 and 4, the lab, the task and the lesson `fast-or-slow`. The Ontario page backs the rest of those texts. No shapes and no other words changed.
