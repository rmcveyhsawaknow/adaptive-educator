# Review of the study model Reflecting telescope

- Verdict: passed
- Fingerprint: 15d39eeb4aa3af91
- Reviewed: 2026-12-29
- Reviewer: a second agent that did not make the model, for the course issue #606. Session: https://claude.ai/code/session_012bX6k83o2PiYEVE4HVgYdA

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source. The colors and shapes in the texts describe this model. Six parts name no source. The mirror screws, knobs, side bearings and the holder of the small mirror were compared with the manual and the encyclopedia
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked. 400 to 1,600 mm with an eyepiece of 20 mm give 20 to 80
- [x] Every quote is on its page, word for word. Through a reader that used stored copies, so the raw pages were not seen
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. The way of the light by calculation, the rest with the texts of a manual and an encyclopedia, not with a drawing
- [x] Each part moves the right way, and in the right order. From the code and still pictures, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. After the shapes changed, every step was looked at again in all three views on all three tiers, and low and high also turned round

## Compared with

All were compared as text.

| Source                                                    | What was compared                                             |
| --------------------------------------------------------- | ------------------------------------------------------------- |
| Manual of the Zhumell Z8 Dobsonian telescope              | Mount, side bearings, mirror screws, knobs, finder            |
| Newtonian telescope and Dobsonian, Wikipedia              | Mirrors, holder of the small mirror, mount                    |
| Reflecting Telescope, University of Colorado              | Turn by 90 degrees, image upside down                         |
| How Does a Telescope Work?, WPI                           | Parallel light, focal point, eyepiece                         |
| Telescope Guide, Michigan State University                | Finder, both turns of the mount, magnifying power             |
| Reflector Design & Practical Use, University of Sheffield | Hollow main mirror, small mirror at 45 degrees                |
| Telescopes 101, NASA                                      | Light gathering, mirror shape, weight of mirrors              |
| Own calculation from the parabola and the code            | All rays meet in one point, no wall in the way, gaps of parts |

## Found and fixed

| Place                | What was wrong                                                                                         | Level      | Fixed in                              |
| -------------------- | ------------------------------------------------------------------------------------------------------ | ---------- | ------------------------------------- |
| Knobs of the focuser | They hung in the air                                                                                   | Must fix   | #606. They sit on a shaft in a block  |
| Vanes                | Two of them did not reach the stem, none reached the tube, and the stem did not reach the small mirror | Must fix   | #606                                  |
| Mirror cell, pivots  | They did not touch the tube                                                                            | Should fix | #606                                  |
| Mount                | The text says box, but it had no front                                                                 | Should fix | #606. It has a front board            |
| Optics               | The cited page did not hold parallel rays, focus and lenses                                            | Should fix | #606. New sources, and a simpler text |
| Height of the pivot  | The tube could not point straight up                                                                   | Note       | #606                                  |
| Light to the eye     | More pink than purple                                                                                  | Note       | #606                                  |

## Not checked

- That the lenses make the rays parallel follows from the geometry of the model, and not from a source
- The number of vanes and the black inside of the tube were not found in a source
- No drawing or photo of a real telescope was compared
- Frame rate on a real device, and a screen reader
- No telescope maker or astronomer has looked at the model yet
