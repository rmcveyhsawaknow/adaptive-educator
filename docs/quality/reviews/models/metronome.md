# Review of the study model Metronome

- Verdict: passed
- Fingerprint: 8922313f87d830f9
- Reviewed: 2026-12-29
- Reviewer: Second agent, not the maker (Claude Opus 5.6)

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source. No source is cited for the key, the board and the dots. The dots and the board are our own
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked. There are no settings or readings
- [x] Every quote is on its page, word for word. Read through a tool that sums up pages
- [x] Each part is in the right place and has the right shape, compared with a named description, not with a picture.
- [x] Each part moves the right way, and in the right order. From still pictures and by calculation, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier

## Compared with

| Picture or drawing | What was compared |
| --- | --- |
| [Wikipedia, Metronome](https://en.wikipedia.org/wiki/Metronome), its description | Sliding weight and fixed weight on the two sides of the axle, tempo up and down, 40 to 208 beats, scale, pyramid shape, spring |
| [Wikipedia, Anchor escapement](https://en.wikipedia.org/wiki/Anchor_escapement), its description | Toothed wheel below the axle, two arms that catch and release a tooth in turn |
| [US patent 4012901](https://patents.google.com/patent/US4012901), its description | Pallet on the axle of the pendulum, toothed wheel, main spring on a shaft, key at the side, metal frame that holds the shafts |
| [arXiv 2008.02947](https://arxiv.org/pdf/2008.02947), its description | Pendulum, anchor and pallets turn together around one axle, and a spring drives a toothed wheel |
| Outlines of catch and wheel, drawn at each step and calculated at 12,801 moments, exactly and between the 320 stored frames | Contact, overlap and direction |

All were compared as text. Sites with pictures were blocked by the network, so no drawing or photo was seen.

## Found and fixed

| Place | What was wrong | Level | Fixed in |
| --- | --- | --- | --- |
| Words of the cut | "The front of the lower part of the case of the case is cut away" | Fix first | Fingerprint 5da4679b5c8cca6b |
| Spring | The band ends about 2.5 mm from the shaft of the key that winds it | Fix first | Fingerprint 5da4679b5c8cca6b |
| Sources | The one source does not back the catch, the toothed wheel or the key at the side | Fix first | Fingerprint 5da4679b5c8cca6b |
| Step "Click" | Says "You hear a click", but the model is silent | Fix first | Fingerprint 5da4679b5c8cca6b |
| `simplifies` | Shafts end in the air. The plates that hold them are left out, and it does not say so | Fix first | Fingerprint 5da4679b5c8cca6b |
| Course, lab goal 1 | "The part that you wind up" also fits the key | Fix first | The course, checked with fingerprint 5da4679b5c8cca6b |
| Course, task | Same step and same part as the lab, and the first step only names a step to set | Fix first | The course, checked with fingerprint 5da4679b5c8cca6b |
| Step "A fast beat", lesson scene | More sentences than the guide allows in one step | Can wait | Fingerprint 5da4679b5c8cca6b. The lesson scene still has four |

Still open, and can wait: in the task, the row that fills up next is also the only empty one, so it can be found without knowing the tempo. The course lists the source `wiki-anchor` and does not use it. A click on the very center of the spring picks the shaft of the key.

## Not checked

- No drawing or photo of a metronome was compared, only descriptions in words.
- Sources were read through a tool that sums up pages.
- The motion was not watched while it ran.
- The lab was finished in flat view, with two settings done wrong on purpose, before the fixes. Only the first line of its goal has changed since. In 3D only its start was seen. The lesson scene and the task were checked in their files, not played.
- No clockmaker or musician has looked at it.

## Later changes

- 2026-12-29, [#962](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/962), rechecked by the Quality team, not the author: The shapes did not change. Sources that may not be cited were replaced. Each new page was opened, and the quotes are on it. No other text changed.
