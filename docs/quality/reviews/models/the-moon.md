# Review of the study model Moon

- Verdict: passed
- Fingerprint: 30adedb153ffff65
- Reviewed: 2026-12-28
- Reviewer: a second agent, not the maker, in three rounds, for issue #272

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source
- [x] The text of every step matches its source, and the picture shows what the text says. In the cut view or the complete view. The transparent view hardly shows the basin of step 3
- [x] Every fact, number, setting and reading was checked. The model has no settings or readings
- [x] Every quote is on its page, word for word. Through a reader that works from copies of the pages
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. Compared with the written descriptions and numbers in the sources, not with a drawing side by side
- [x] Each part moves the right way, and in the right order. From still pictures of every step and of many moments between them, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. In still pictures. Turned round on the low and the high tier

## Compared with

| Picture or drawing                                                                                                           | What was compared                                                |
| ---------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| [Moon Facts](https://science.nasa.gov/moon/facts/), text                                                                     | Radius, inner core, outer core, crust, order of the layers       |
| [Moon Composition](https://science.nasa.gov/moon/composition), text                                                          | Crust on both sides, mantle, core, age of the lava               |
| [Earth's Moon: In Depth](https://solarsystem.nasa.gov/moons/earths-moon/in-depth.amp), text                                  | Partly melted layer, 150 km                                      |
| [Moon Formation](https://science.nasa.gov/moon/formation/), text                                                             | Ocean of melted rock, floating crust, lava through cracks        |
| [Apollo Image Archive, July 22, 2008](https://ser.sese.asu.edu/LIW/20080722.html), text                                      | Order of crust, basins and lava; craters on old and young ground |
| [The Moon's Formation and Evolution](https://www.lpi.usra.edu/education/explore/marvelMoon/background/moon-formation/), text | When most hits came, and why the plains have fewer craters       |

Moon Formation gives other numbers for the crust, about 70 km on the near side and 150 km on the far side. The model follows the two other NASA pages, with 40 and 60 km.

## Found and fixed

| Place                                                     | What was wrong                                                     | Level      | Fixed in                   |
| --------------------------------------------------------- | ------------------------------------------------------------------ | ---------- | -------------------------- |
| Step 2, cut open                                          | Crust and melted rock had the same cut color                       | Must fix   | e5fd845                    |
| Step 5 and `simplifies`                                   | All craters came after the lava                                    | Must fix   | e5fd845                    |
| Motion after the crust appears, cut open                  | The cut face was speckled, and later had streaks on low and medium | Must fix   | e5fd845, b72e253           |
| Motion before step 3, cut open                            | The mantle disappeared for a moment                                | Must fix   | b72e253                    |
| Step 3                                                    | The basin could hardly be seen                                     | Should fix | e5fd845, on low in b72e253 |
| Name                                                      | "the the Moon" in the app                                          | Should fix | e5fd845                    |
| Crust                                                     | A row of dark dots                                                 | Should fix | e5fd845                    |
| `simplifies` and mantle                                   | Flat discs not named, and a thin circle in the mantle              | Should fix | e5fd845                    |
| Sources of `lava`, `pieces`, `space-rock` and `soft-rock` | The cited pages did not say it                                     | Should fix | e5fd845                    |
| Step 1, transparent                                       | Crystals nearly invisible                                          | Should fix | e5fd845                    |

These points can wait:

| Place                    | What could be better                                                         | Level    | Fixed in |
| ------------------------ | ---------------------------------------------------------------------------- | -------- | -------- |
| Motion, just before 0.37 | The mantle is still small for 2 milliseconds, which could show for one frame | Can wait | Open     |
| Step 2, low tier         | The crust starts at 95% of its thickness, so it hardly grows                 | Can wait | Open     |
| Craters, low tier        | They are faint                                                               | Can wait | Open     |
| Crust, high tier         | Single dark dots when the model is turned                                    | Can wait | Open     |

## Not checked

- No planetary scientist, geologist or teacher has looked at it.
- No drawing of the inside of the Moon was opened. The shapes were compared with written descriptions.
- The sources were read through a tool that summarizes and works from copies of the pages.
- It was not tried on a real phone or with a screen reader. Frame rates were not measured.
- Other models were not drawn again after the change to the cut color of glowing parts in `src/env/study/view.ts`. Their scripts were read, and no glowing part that is cut was found.

## Later changes
