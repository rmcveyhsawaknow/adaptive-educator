# Review of the study model Box of cubes

- Verdict: passed
- Fingerprint: 33344f2fef5e2507
- Reviewed: 2026-12-28
- Reviewer: Second agent, not the maker (Claude Opus 5.6)

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source. The source covers the method. The box, its colors and its rulers are our own, and were checked against the shapes
- [x] The text of every step matches its source, and the picture shows what the text says. In the view "complete", the walls hide the cubes until the box is full
- [x] Every fact, number, setting and reading was checked
- [x] Every quote is on its page, word for word. Through a reader that works from a copy of the page
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. Compared with the written description in the source, not with a drawing
- [x] Each part moves the right way, and in the right order. Worked out from the motion script and still pictures of every step, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. In still pictures. Turned round only at rest, complete and cut open, on the low and the high tier

## Compared with

| Picture or drawing | What was compared |
| --- | --- |
| [Volume of Rectangular Prisms](https://k12.libretexts.org/Bookshelves/Mathematics/Geometry/09%3A_Solid_Figures/9.14%3A_Volume_of_Rectangular_Prisms), CK-12. Its text only, because its figures could not be seen | What volume is, and the way to count: the cubes that cover the bottom first, then each layer |

## Found and fixed

| Place | What was wrong | Level | Fixed in |
| --- | --- | --- | --- |
| Low tier, steps 3 to 5 | The lines between the rows did not show, so 4 rows of 5 cubes looked like 5 long bars | Fix first | f781453 |
| Course `measure-the-room`, task `check-open-box` | "How many rows fit into one layer" fitted the length as well as the width | Fix first | f781453 |
| Course `measure-the-room`, lesson `fill-a-box` | It did not say which side tells the number of rows and layers, and it announced a lab in which you fill a box | Can wait | f781453 |
| Height ruler | It hung 2.6 mm above the board. It has a foot now | Can wait | f781453 |
| What the model simplifies | It did not say that the full box empties all at once | Can wait | f781453 |
| Low tier, turned to the left or right side | The lines between the columns do not show on top, so the 4 rows look like 4 long bars from there | Can wait | Open |
| Foot of the height ruler | It reaches about 2 mm into the bottom of the box. This cannot be seen in the pictures | Can wait | Open |

## Not checked

- The figures on the CK-12 page.
- The running motion, the keyboard and a screen reader. The lab was seen only at its start, in 3D and flat view, before the fixes. The lab and the task were not played through. This belongs to the review of the course.
- No teacher has looked at it.

## Later changes

None.
