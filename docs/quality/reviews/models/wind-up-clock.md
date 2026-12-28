# Review of the study model Wind-up clock

- Verdict: passed
- Fingerprint: e37626b5d0515715
- Reviewed: 2026-12-28
- Reviewer: an agent that did not make the model, in [this session](https://claude.ai/code/session_012bX6k8VMvA6ntSTzxPXAXb)

## Points

- [x] The name and description of every part match its source. The case, the face, the ring of numbers, the key and the plate name no source. They say only what can be seen or what the part is for. The source of the middle wheels backs the shafts of the hands, not that there are three wheels
- [x] The text of every step matches its source, and the picture shows what the text says. In the complete view, the face hides most of the parts in "The spring pushes", "Tick, tock" and "Fast and slow". The other two views show them
- [x] Every fact, number, setting and reading was checked. The teeth give 12 to 1 between the hands (45/15 times 48/12), 4 swings in an hour, and 50 seconds for 12 hours. The source says that winding stores the energy. That no plug is needed follows from that and is not on the page
- [x] Every quote is on its page, word for word. Through a reader that works from copies of the pages, so the raw pages were not seen
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. With written descriptions of the parts, not with a picture side by side
- [x] Each part moves the right way, and in the right order. Worked out from the code and from still pictures, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. In still pictures. Turned round only at rest, complete and cut open, on the low and the high tier

## Compared with

All four were compared as text.

| Picture or drawing                                                                                                                   | What was compared                                      |
| ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------ |
| [Antiquarian Horological Society, The Basics: How a Timekeeper Works](https://www.ahsoc.org/blog/the-basics-how-a-timekeeper-works/) | Spring, wheels, tick wheel and arm, pendulum           |
| [HowStuffWorks, Inside a Wind-up Alarm Clock](https://electronics.howstuffworks.com/gadgets/clocks-watches/inside-clock.htm)         | The hands on shafts in the center                      |
| [Horopedia, Motion work](https://horopedia.org/motion-work-2/)                                                                       | The wheels between the two hands, 12 to 1              |
| [Illustrative Mathematics, Grade 1, Unit 7, Lesson 14](https://im.kendallhunt.com/K5/teachers/grade-1/unit-7/lesson-14/lesson.html)  | Where both hands stand at a full hour and at half past |

## Found and fixed

"Before merging" means in the pull request that added the model.

| Place                                              | What was wrong                                                                                                | Level         | Fixed in       |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ------------- | -------------- |
| Third quote of the Antiquarian Horological Society | Not word for word                                                                                             | Stops release | Before merging |
| Words of the cut-open view                         | "The front of the case and the middle of the face of the case and face is cut away"                           | Fix first     | Before merging |
| Step Fast and slow, hour wheel, helper wheel       | The source did not say it, or there was none                                                                  | Fix first     | Before merging |
| Pendulum                                           | It shows in the window of the closed clock, but counted as an inside part                                     | Fix first     | Before merging |
| Step Tick, tock                                    | One tooth goes by for a swing to one side and back, not for each swing                                        | Fix first     | Before merging |
| What the model simplifies                          | No glass, and no lid on the spring box, were not named                                                        | Fix first     | Before merging |
| Plate and rods                                     | The text did not name the rods                                                                                | Fix first     | Before merging |
| Complete view, steps 1, 2 and 7                    | The face hides most of the parts in the text                                                                  | Can wait      | Open           |
| Cut-open view, steps 1, 2 and 7                    | A pale ring on the back wall, probably a shadow. In step 7, brass on brown is hard to see                     | Can wait      | Open           |
| Tick arm                                           | Overlaps the teeth of the tick wheel by up to about 0.8 mm, by calculation. It cannot be seen in the pictures | Can wait      | Open           |

The step "Half past four" was added during the review. Its text and its pictures were checked in all three views on every tier.

## Not checked

- No clockmaker or other person who knows the subject has looked at it.
- It was not compared with a photo or a drawing of an open clock.
- The sources were read through a reader that works from copies. The raw pages were not seen.
- The running motion, the 3D room, play by keyboard alone and a screen reader were not tried. In the flat view, the clock was used in the lab and in the assessment of the course How long, what time, how much.

## Later changes

None.
