# Review of the study model Cutting torch

- Verdict: passed
- Fingerprint: d2a82e9116e7c653
- Reviewed: 2026-12-29
- Reviewer: a separate agent, #1257. Not the maker

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source. The handle, the mixing block and the two tubes name no source. Their words say only what can be seen or what the part is for
- [x] The text of every step matches its source, and the picture shows what the text says. The cones are darker than real ones, and `simplifies` says so
- [x] Every fact, number, setting and reading was checked. 700 to 900 °C is on the page of TWI. The order of closing is fuel first in two sources and oxygen first in the one from Harris. A tip has 2 to 6 holes for the flame in the text of CED Engineering
- [x] Every quote is on its page, word for word, as far as a reader that gives extracts can show. The raw pages were not seen. The one from TWI and the one from Miller are parts of a longer sentence or heading
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. The owner was shown pictures of the model, whole and cut open, with links to the pictures named below, and answered on 2026-12-29 that they match. The agents compared written descriptions only.
- [x] Each part moves the right way, and in the right order. Worked out from the script and still pictures, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. In still pictures. Turned round only at rest, complete and cut open, on the low and the high tier

## Compared with

The agents compared the other sources as text.

| Picture or drawing                                                                                                                                                                                            | What was compared                                             |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| [Introduction to Welding: Figure 12.9, a cutting torch with labels](https://oer.pressbooks.pub/welding1/?p=438), by the owner                                                                                 | Shape and place of the parts                                  |
| [ESAB: photos of tips and of torches](https://esab.com/esab-university/blogs/oxy-fuel-torch-tipnozzle-preheat-design/), by the owner                                                                          | Shape and place of the parts                                  |
| [TWI, Oxyfuel cutting](https://twi-global.com/technical-knowledge/job-knowledge/oxyfuel-cutting-process-and-fuel-gases-049)                                                                                   | Heating, burning, the jet and the slag                        |
| [Introduction to Welding, 12.3](https://openwa.pressbooks.pub/welding1/chapter/wa12-3/)                                                                                                                       | Lever, valves, colors of the hoses, lighting and shutting off |
| [Fundamentals of Gas Cutting and Welding](https://www.cedengineering.com/userfiles/D06-002%20-%20Fundamentals%20of%20Gas%20Cutting%20and%20Welding%20-%20US.pdf)                                              | Holes of the tip, flames, shutting off                        |
| [Harris, How to light, adjust and shut down a torch](https://harrisproductsgroup.com/en/Resources/Knowledge-Center/Tech-Tips/Tech-Tips-OLD/How-to-properly-light-adjust-and-shut-down-an-oxy-acetylene-torch) | The other order of closing, and emptying the hoses            |
| [Miller, 10 steps for safe torch setup](https://www.millerwelds.com/resources/article-library/10-steps-for-safe-oxy-fuel-torch-setup)                                                                         | Colors of the hoses, emptying the hoses before lighting       |

## Found and fixed

"Before merging" means in the pull request that adds the model. The points were found with the fingerprint bfcb6f4adbbfc078, and point 8 in the check of the fixes.

| Place                                                                 | What was wrong                                                                                                                                                   | Level         | Fixed in                                                                                                                                           |
| --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Part "Flame", step "The right flame"                               | They call the cones of the right flame "sharp". In the course that shows this model, "sharp" is the name of the wrong flame, the one with too much oxygen        | Stops release | Before merging                                                                                                                                     |
| 2. `simplifies`                                                       | The flame starts by itself. Nothing says that the hoses are emptied and a spark lighter is used, or that the bottles are closed and the hoses emptied at the end | Fix first     | Before merging                                                                                                                                     |
| 3. Step "The right flame", all views and tiers                        | The six cones are nearly invisible against the pale outer flame, and the text and the part speak about them                                                      | Fix first     | Before merging                                                                                                                                     |
| 4. Step "The smoky flame", cut open                                   | The red fuel lies on cut faces that are nearly the same red. It is hard to follow                                                                                | Fix first     | Before merging                                                                                                                                     |
| 5. Part "Hoses"                                                       | Green for oxygen is the custom in the US. Nothing says that other countries use other colors                                                                     | Fix first     | Before merging                                                                                                                                     |
| 6. Parts "Handle", "Pin under the lever", "Mixing block", "Two tubes" | They name no source for what is inside                                                                                                                           | Can wait      | Before merging. The pin has a source for what it does, and `simplifies` says that its shape is only an idea. The other three stay without a source |
| 7. Part "Hot edge", step "Heat the edge"                              | The part says orange, the step says bright red                                                                                                                   | Can wait      | Before merging                                                                                                                                     |
| 8. Cones of the right flame                                           | They are now dark blue, so that they can be seen. The picture in the lesson shows a white cone, and `simplifies` does not say that the color was chosen          | Fix first     | Before merging. `simplifies` says that they are drawn dark, and that real ones are bright and bluish white                                         |

## Not checked

- No welder, and nobody else who works with a torch, has looked at the model.
- No agent has seen the pictures. That comparison is the owner's alone. The shape of the pin is not backed by any source that was read, and `simplifies` says so.
- The model was not watched while it moves.
- The model shows safety steps, such as the order of closing. That needs the sign-off of the owner on the course that uses it.

## Later changes

- 2026-12-29: the owner answered "Matches" in the photo check of this fingerprint. The model did not change.
