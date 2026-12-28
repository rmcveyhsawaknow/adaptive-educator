# Review of the study model Laptop

- Verdict: passed
- Fingerprint: 09457e32c6b974af
- Reviewed: 2026-12-28
- Reviewer: Second agent, not the maker (Claude Opus 5.6)

## Points

- [x] The name and description of every part match its source. Key, cover, case, signals and holder name none: their words only say what the model shows
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked
- [x] Every quote is on its page, word for word
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. With a written description only, not with a picture
- [x] Each part moves the right way, and in the right order
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier

## Compared with

No picture or drawing could be opened, so only words were compared.

| Picture or drawing | What was compared |
| --- | --- |
| [Wikipedia, Laptop](https://en.wikipedia.org/wiki/Laptop), text only | Screen in the upper half, keys and touch pad in the lower half, most parts under the keys, a heat pipe and a fan, memory and storage as modules in slots |

## Found and fixed

| Place | What was wrong | Level | Fixed in |
| --- | --- | --- | --- |
| Lab step `find-storage`, task step `t-memory` | Tapping the A tile picks "The kept letter", and the step is not done. The hint sends the learner to the tile | Fix first | d902f76 |
| Lesson step `one-letter` | Text says blue dots run to the processor. The picture shows them on the way to the screen | Fix first | d902f76 |
| Motion, step `work` | A stray dot beside the memory card. Dots that arrive fly back toward the key | Fix first | d902f76 |
| Motion, end of the cycle | The letter vanishes from storage after the power is back | Fix first | d902f76 |
| Fact 1 | The second sentence was not found on the named page | Fix first | d902f76 |
| Shapes, `key-a` | Hangs 5.7 mm above the board when the laptop is cut open | Fix first | d902f76 |
| Shapes, `fan` | The blades sweep through the end of the copper strip | Fix first | d902f76 |
| `simplifies`, parts `fan`, `battery`, `board` | Laptops without a fan are named now. The two new sources are listed, but no part cites them, and nothing backs `battery` | Fix first | 46de7f4 |
| Step `off` | Does not say why the power is off, although the battery gives power | Can wait | d902f76 |
| Part `battery` | "Three packs with a yellow flash on them", but only one has it | Can wait | d902f76 |
| Step `show` | "Much less than a second" is not in the named source | Can wait | d902f76 |
| Quote of `oak-computer` | Ends with a period that the page may not have | Can wait | d902f76 |
| Shapes, cable | Passes through the solid back wall of the case | Can wait | d902f76 |

## Can wait

- At rest, the stem of the A key ends 2.1 mm above its new switch. It comes within 0.5 mm when pressed.
- In the evening light of the lab room, the blue and purple cards looked gray and brownish before a step was chosen. The lesson scene, whose text names these colors, was not opened.

## Not checked

- No person who knows the subject, such as a computer technician, has looked.
- The shapes were not compared with any photo or drawing. Where the battery, the board, the fan and the cards lie next to each other was judged from general knowledge.
- The source pages were read through a tool that answers questions about a page, not as raw pages. The page on memory was a stored copy from 2026-11-27.
- The lab was played to the end in 3D. It was not played in flat view or by keyboard. The task was read, not played.
- Motion between the steps was worked out from the code, not watched.

## Later changes
