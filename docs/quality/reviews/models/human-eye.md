# Review of the study model Human eye

- Verdict: passed
- Fingerprint: 37492fde1dd3a112
- Reviewed: 2026-12-28
- Reviewer: Second agent, not the maker (Claude Opus 5.6)

## Points

- [x] The name and description of every part match its source
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked
- [x] Every quote is on its page, word for word
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. With written descriptions and labels, not with a drawing side by side
- [x] Each part moves the right way, and in the right order
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier

## Compared with

Only the words of these pages were compared. No drawing could be opened.

| Picture or drawing | What was compared |
| --- | --- |
| [University of Michigan, Eye in Cross Section](https://public.websites.umich.edu/~aeyeskec/theeyeshaveit/anatomy/section-eye.html), labels and definitions only | Threads from the ring of muscle to the lens, retina on the inside of the back wall, vessels in the innermost layer of the retina, white outer wall, four straight and two slanted muscles |
| [Webvision, Gross Anatomy of the Eye](https://www.webvision.pitt.edu/book/part-i-foundations/gross-anatomy-of-the-ey/), text only | Lens behind the iris, threads that hold it, width of 24 mm, muscles that end in the white wall |
| [Cleveland Clinic, 20 Fascinating Facts About Your Eyes](https://health.clevelandclinic.org/eye-facts) | Width, number of muscles, picture upside down |

## Found and fixed

| Place | What was wrong | Level | Fixed in |
| --- | --- | --- | --- |
| `summary`, first fact | An eye is about 24 mm wide, a ping-pong ball 40 mm | Stops release | 6dfccd1 |
| Model step `bright`, lab step `find-iris` | The close-up showed the name "Iris" while the lab asked for that part | Fix first | 6dfccd1 |
| Lesson step `inside`, model step `message` | The text points to the pupil, but iris, pupil and lens were pale there | Fix first | 6dfccd1 |
| Task `check-eye`, goal | "Where light gets into the dark inside" could also mean the clear front | Fix first | 6dfccd1 |
| Group `feel` | "What feels the light" also held the blood vessels and the nerve | Fix first | 6dfccd1 |
| Sources of `bounce`, the second fact and `muscles` | The named page did not say it, or no source was named | Fix first | 6dfccd1 |
| Part `vessels` | It named no source | Fix first | 774e934 |
| Quotes 1 and 2 of `kh-eyes` | Shortened, but ended with a period as if whole | Fix first | 6dfccd1 |
| Lab hint of `make-bright` | The pupil cannot be seen well in each step | Can wait | 6dfccd1 |
| `simplifies` | Red cut faces and the black disc in the pupil were not named | Can wait | 6dfccd1 |
| Motion between steps 2 and 3 | The outer lines met before they reached the retina | Can wait | 6dfccd1 |

## Not checked

- No person who knows the subject, such as an eye doctor, has looked.
- The shapes were compared only with written descriptions and labels, not with a photo or a drawing.
- The page named for the blood vessels says in which layer they run, but not that they start where the nerve leaves the eye. The reviewer checked that in the [Wikipedia article on the central retinal artery](https://en.wikipedia.org/wiki/Central_retinal_artery).
- The source pages were read through a tool that answers questions about a page, not as raw pages.
- The lab was not played to the end, and not by keyboard. The task was read, not played.
- Motion between the steps was judged from the code, not watched.

## Later changes
