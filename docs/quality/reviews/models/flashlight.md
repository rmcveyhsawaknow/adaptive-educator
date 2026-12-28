# Review of the study model Flashlight

- Verdict: passed
- Fingerprint: a5d6dd2af2d33db0
- Reviewed: 2026-12-28
- Reviewer: Second agent, not the maker (Claude Opus 5.6)

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source. The spring, the foot of the bulb, the head and the switch name no source. They are part of the model's own design
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked. The length was worked out from the shapes: 19 cm, or 7.5 inches, which the text gives as 7
- [x] Every quote is on its page, word for word. Through a reader that works from copies of the pages
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. Compared with the written descriptions in the sources, not with a drawing or photo
- [x] Each part moves the right way, and in the right order. From the motion script, its test and still pictures, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. In still pictures. Turned round only at rest, on the low and the high tier

## Compared with

No drawing or photo was used. These are written descriptions.

| Picture or drawing | What was compared |
| --- | --- |
| [How Does a Flashlight Work?](https://www.playosmo.com/kids-learning/how-does-a-flashlight-work/), Osmo | Which parts there are and what each does: case, metal contact strip, switch, reflector, bulb, lens, batteries. It says that the reflector is "in front of the bulb". The model has it around the bulb, as its job needs |
| [Flashlight Explanation](https://van.physics.illinois.edu/ask/listing/1915), Physics Van | The switch joins the bulb to the battery and forms the circuit |
| [Learn About LED Lighting](https://www.energystar.gov/products/learn-about-led-lighting), ENERGY STAR | The hot wire makes the light, 90% goes off as heat, and an LED is a chip |
| [Conductors and insulators](https://powerup.ukpowernetworks.co.uk/powerup/en//under-11/conductors-and-insulators), UK Power Networks | Plastic is an insulator |

## Found and fixed

| Place | What was wrong | Level | Fixed in |
| --- | --- | --- | --- |
| Lesson energy-on-the-move, `flashlight-glow` | "Changes twice" was wrong: it is one change into two forms | Stops release | 72fdc98 |
| Step `around` | Current flowed, but the thin wire, light, mirror and switch were faded, so the bulb looked dark | Fix first | 72fdc98 |
| Step `press` | The bulb was faded, so the closed loop looked broken | Fix first | 72fdc98 |
| Part `strip`, and lesson a-full-loop, `flashlight-off` | The gap was said to be below the switch. It is just in front of it | Fix first | 72fdc98 |
| Lesson a-full-loop | "Open" and "closed" switch were no longer taught, but later questions use them | Fix first | 72fdc98 |
| Lab, `energy-changes` and `find-wire` | The instructions repeated the text of step 4 | Fix first | 72fdc98 |
| Sources | Two pages could not be read by the reviewer. They were replaced | Fix first | 72fdc98 |
| Lesson a-full-loop, `flashlight-off` | Six sentences in one step. Now four | Can wait | 72fdc98 |
| `cut.removes` | "Front half" clashed with the front end, and the head was missing | Can wait | 72fdc98 |
| `simplifies` | It did not say that the dots go through the middle of the spring | Can wait | 72fdc98 |
| Mirror | Its rim touched nothing. It now reaches the head | Can wait | 72fdc98 |

## Not checked

- No drawing or photo of a real flashlight was put side by side with the model.
- No physics teacher has looked at it.
- The close-up pictures, the keyboard, a screen reader and the running motion. The lab and the task were read, not played through. They are checked with the course that shows the model.

## Later changes

None.
