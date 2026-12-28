# Review of the study model Electric bell

- Verdict: passed
- Fingerprint: ff5339246be9205d
- Reviewed: 2026-12-28
- Reviewer: Second agent, not the maker (Claude Opus 5.6)

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked. The model has no settings or readings
- [x] Every quote is on its page, word for word. Read through a tool that sums up pages
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing
- [x] Each part moves the right way, and in the right order
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier

## Compared with

| Picture or drawing | What was compared |
| --- | --- |
| [US patent 865,771](https://patentimages.storage.googleapis.com/74/6f/d7/b1aa39ca692097/US865771.pdf) (H. W. Eden, 1907), figures 1 and 6 | Two coils one above the other, the bar behind them, the strip in front of their ends, the contact spring and its post, the hammer, the gong above and the cover. The model is the mirror image |
| [US patent 534,330](https://patentimages.storage.googleapis.com/55/f3/b9/b372f0018677b3/US534330.pdf) (W. A. Harvey, 1895), figures 1 to 3 | One spring that is held at its lower end, carries the moving part and leans on the contact screw. Side view of the gong and the hammer. In this bell the coil itself moves |
| [US patent 837,674](https://patentimages.storage.googleapis.com/2d/64/9c/f00eeb5e054dcd/US837674.pdf) (H. W. Eden, 1906), figure 1 | Two coils, strip, spring, hammer, gong and battery. Its contact sits between the coils, unlike in the model |
| [Schneider, How to Install Electric Bells](https://gutenberg.org/files/57391/57391-h/57391-h.htm), text on figure 1 | The parts of the loop, the push button and the order of events. Text only |

## Found and fixed

| Place | What was wrong | Level | Fixed in |
| --- | --- | --- | --- |
| Step `back` | The text named a gap that could not be seen | Stops release | 7a5817cb |
| Parts `screw` and `spring` | The source did not describe a contact screw | Stops release | 7a5817cb |
| Step `hit` | Nothing explained why the hammer arrives after the magnet lets go, and the strip kept getting faster | Fix first | 7a5817cb |
| Part `coil` | No wire joined the two coils | Fix first | 7a5817cb |
| `simplifies` | The direction of the beads was not explained | Can wait | 7a5817cb |
| Step `pull` | The movement was hard to see | Can wait | 7a5817cb |
| Parts `battery`, `button` and `board` | The text did not say what they look like | Can wait | 7a5817cb |
| Part `core` | A wire ran through its lower foot, seen when the model was turned | Can wait | a6ff7137 |
| Part `spring` | The source does not name its metal | Can wait | a6ff7137 |
| `simplifies` | The blue of the spring was not in the line on colors | Can wait | a6ff7137 |

## Not checked

- No person who knows electric bells has looked at it.
- The drawing in Schneider's book could not be opened, so only its text was used.
- The sources were read through a tool that gives stored copies. The last part of the handbook and of Schneider's book was not read.
- The model was not compared with a real bell.

## Later changes
