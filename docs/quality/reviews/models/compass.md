# Review of the study model compass

- Verdict: passed
- Fingerprint: d2144f75eaff250f
- Reviewed: 2026-12-28
- Reviewer: Second agent, not the maker (Claude Opus 5.6)

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source. Case, card, cap, glass, magnet and sign name no source. They were checked against common knowledge and the description below
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked. The model has no settings or readings
- [x] Every quote is on its page, word for word. Through a reader that works from copies of the pages
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. With written descriptions, not with a picture side by side
- [x] Each part moves the right way, and in the right order. From still pictures of every step and the motion file, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`. Why an N end points north is in the facts
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. In still pictures. Turned round only at rest, on the low and the high tier

## Compared with

| Picture or drawing | What was compared |
| --- | --- |
| [Dry card compass](https://www.rmg.co.uk/collections/objects/rmgc-object-7206), Royal Museums Greenwich. Its written description | Pin that goes into a cap, glass on top, card with a north mark. There the card turns with the needles. Here it is fixed |
| [How Compasses Work](https://science.howstuffworks.com/compass.htm), HowStuffWorks. Its text | A light magnet on a point with almost no friction, and a colored north end |
| [Compasses in Magnetic Fields](https://nationalmaglab.org/magnet-academy/watch-play/interactive-tutorials/compasses-in-magnetic-fields/), National MagLab. Its text | A near magnet is stronger than the Earth's field, and more so when it is closer |
| [Why does a magnetic compass point to the Geographic North Pole?](https://wtamu.edu/~cbaird/sq/2013/11/15/why-does-a-magnetic-compass-point-to-the-geographic-north-pole), West Texas A&M University. Its text | The magnetic pole in the north is a south pole, and it pulls the N end |

## Found and fixed

| Place | What was wrong | Level | Fixed in |
| --- | --- | --- | --- |
| Card, cut open | The cut went through the N and the S, so neither could be read | Fix first | c361173. Both are whole now, and a sign shows north |
| Step 5 | Its text gave away the answer to the next lab step | Fix first | c361173 |
| Task `check-compass` | It asked for the part and step of the lesson, a part name was the answer, and pointing north was not taught | Fix first | c361173 |
| Lab step `find-pin` | "Push of the pin" and "Cap" fit too | Fix first | c361173 |
| Facts | It was not explained why an N end points north, although same poles push away | Can wait | c361173 |
| Step 1, complete view | Only the up arrow can be seen, and it goes through the glass | Can wait | c361173, in `simplifies` |
| Steps 2 to 5 | Pin and cap were pale, so the needle seemed to float | Can wait | c361173 |
| Part `case` | No source for what it said about brass | Can wait | c361173, taken out |
| South ends | Blue on the magnet and gray on the needle | Can wait | c361173, said in the text of the part |
| Words | "to and fro", "also when", "half around" | Can wait | c361173 |
| Sign, seen from behind | The tip of the red arrow comes through the back as a small dot | Can wait | Open |

## Not checked

- No person who knows the subject has looked at it.
- It was not compared with a photo or a drawing of a real compass.
- The running motion was not watched. The lab was opened in 3D and in 2D before the fixes, but not played to the end.
- A screen reader was not used.

## Later changes
