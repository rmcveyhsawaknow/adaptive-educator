# Review of the study model Photon interferometer

- Verdict: passed
- Fingerprint: 5b19e39c85ec4948
- Reviewed: 2026-12-29
- Reviewer: an agent that did not make the model, in [this session](https://claude.ai/code/session_012bX6k9Dr3MeWSv2CPGirdF)

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source. Colors and places were checked against the pictures and the script
- [x] The text of every step matches its source, and the picture shows what the text says. In the complete view the closed cover hides every step
- [x] Every fact, number, setting and reading was checked. The path of the light is 26 cm, or 0.87 billionths of a second. Half a wave of 800 nm is 0.0004 mm
- [x] Every quote is on its page, word for word. Through a reader that answers from copies of the pages
- [x] Each part is in the right place and has the right shape, compared with a named description, not with a picture. The way of the light over splitters and mirrors was also worked out from the script
- [x] Each part moves the right way, and in the right order. From still pictures, the script and its tests, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier, as still pictures

## Compared with

| Picture or drawing                                                                                                             | What was compared                                                                                                                                     |
| ------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Interactive tutorial on single photons in a Mach-Zehnder interferometer](https://arxiv.org/pdf/1602.06162), text and captions | Source, two splitters, mirrors, phase shifter in the upper path, equal paths send all photons to detector 1, what happens without the second splitter |
| [Phase-locking an interferometer](https://arxiv.org/pdf/2305.03641), text                                                      | What makes the paths drift, and why the setup stands on a heavy plate in a closed box                                                                 |

Both were compared as text. The figures were not seen.

## Found and fixed

| Place                                 | What was wrong                                                                                                                 | Level         | Fixed in                     |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------- | ---------------------------- |
| Step 4, and what the model simplifies | It said that both paths take the same time, but only the upper one has a glass plate. Now the bench is set so, and it says why | Stops release | Fingerprint 5b19e39c85ec4948 |
| Step 5, picture                       | The turned plate was seen almost from its edge, so the turn was hard to see                                                    | Can wait      | Fingerprint 5b19e39c85ec4948 |
| Step 5, parts                         | The upper mirror was picked out, but the text does not name it                                                                 | Can wait      | Fingerprint 5b19e39c85ec4948 |
| What the model simplifies, speed      | The time was right for the path of the light, but not for the whole table                                                      | Can wait      | Fingerprint 5b19e39c85ec4948 |

## Not checked

- No person who knows the subject, such as a physicist or an optics technician, has looked at it.
- The pages of the sources were read through a reader that answers from copies. The raw pages and their figures were not seen.
- The motion was not watched running.
- In the room it was seen in the lab Look inside an interferometer, cut open, in 3D on a software renderer and in 2D. The tiers were compared on the contact sheets and not in the room.
- It was turned to four sides at rest only. A screen reader and a real phone were not tried.
- Known and left: the two cables run through the foot of the cover, which can hardly be seen. In the first view, detector 2 stands partly behind the second splitter. Its lamp can be seen.

## Later changes
