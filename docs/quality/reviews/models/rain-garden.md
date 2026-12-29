# Review of the study model Rain garden

- Verdict: passed
- Fingerprint: 36260aced8ccb6a8
- Reviewed: 2026-12-28
- Reviewer: a second agent, not the maker, in three rounds, for issue #274

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source. "Ground" and "House" cite no source
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked. The model has no settings or readings
- [x] Every quote is on its page, word for word. Through a reader that works from copies of the pages
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. Compared with the written descriptions in the sources. No drawing was opened
- [x] Each part moves the right way, and in the right order. From still pictures, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`. No sources were looked up for these statements
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. On low and high over the three rounds. On medium mostly in the first two builds, see "Not checked"

## Compared with

| Picture or drawing                                                                                                                                            | What was compared                                                               |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| [Soak Up the Rain: Rain Gardens](https://www.epa.gov/soakuptherain/soak-rain-rain-gardens), text                                                              | What a rain garden is, water from the roof, dirt in runoff                      |
| [Using Rain Gardens to Reduce Runoff](https://www.epa.gov/system/files/documents/2021-10/raingardens_dec10_2slides.pdf), text                                 | Plants, kind of mulch                                                           |
| [Semi-Arid Green Infrastructure Toolbox: Rain gardens](https://www.epa.gov/system/files/documents/2022-04/green-infrastructure-toolbox_raingardens.pdf), text | Dirt on top of the mulch, depth of the pool                                     |
| [Rain Garden Handbook for Western Washington Homeowners](https://www.des.sc.gov/sites/des/files/docs/HomeAndEnvironment/Docs/Raingarden_handbook.pdf), text   | Pool depth, mulch, days with water, distance from a house, soils, roots, stones |
| [Rain Gardens: Low-impact development fact sheet](https://extension.oregonstate.edu/catalog/pub/em9207), text                                                 | Order of mulch and soil, stones at the inlet, dirt, depth                       |
| [Stormwater Management for Homeowners Fact Sheet 5: Rain Gardens](https://pubs.ext.vt.edu/SPES/SPES-13/SPES-13.html), text                                    | Paths of the water, pipes, distance from a house, days with water               |
| [Water cycle](https://www.usgs.gov/special-topics/water-science-school/science/water-cycle), text                                                             | Water sinking in, groundwater                                                   |
| [Evapotranspiration and the Water Cycle](https://www.usgs.gov/water-science-school/science/evapotranspiration-and-water-cycle), text                          | Roots taking up water, vapor from leaves                                        |

The sources differ on how long the pool may stand. Virginia says two to four days, Washington State one to two. The model follows Washington State.

## Found and fixed

| Place                                                             | What was wrong                                                           | Level      | Fixed in |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------ | ---------- | -------- |
| Steps 1 and 2, rain                                               | Drops fell through mulch, soil and grass, and in front of the cut        | Must fix   | bbdc976b |
| Steps 1 and 2, roof                                               | No rain fell on the roof                                                 | Must fix   | bbdc976b |
| Step 3                                                            | Water already reached the groundwater, which the task asks for in step 4 | Must fix   | bbdc976b |
| Task `check-garden`                                               | The text of step 4 gave away the roots, and "Plants" also fitted         | Must fix   | bbdc976b |
| Lab, first find step                                              | The text of step 2 gave away the dirt                                    | Must fix   | bbdc976b |
| Lesson `design-a-rain-garden`, step `layers`                      | The panel answered the question beside it                                | Must fix   | bbdc976b |
| Lab, find the mulch                                               | The text of step 3 nearly gave it away, and "Garden soil" also fitted    | Should fix | bbdc976b |
| Pool, transparent                                                 | It could not be seen                                                     | Should fix | bbdc976b |
| Step 4                                                            | A blue drop floated above the mulch                                      | Should fix | bbdc976b |
| Pool, low tier, cut open                                          | A brown stripe crossed the cut face                                      | Should fix | bbdc976b |
| Rain, start and end                                               | It started and stopped all at once                                       | Should fix | bbdc976b |
| Roots                                                             | The text did not say that they take up water                             | Should fix | bbdc976b |
| Sources of pipe, groundwater, vapor, step 5 and the basement fact | A cited page did not say it                                              | Should fix | bbdc976b |
| Dirt, 0.14 to 0.25                                                | It passed under the mulch                                                | Should fix | f27af043 |
| Pool, complete view                                               | It was visible but could not be looked at                                | Should fix | f27af043 |
| Pool, step 1                                                      | It was nearly invisible                                                  | Should fix | f27af043 |
| Grass edge                                                        | The lower rim was ragged                                                 | Can wait   | bbdc976b |
| Lab goal                                                          | "Is that soon enough?" was never answered                                | Can wait   | bbdc976b |
| Mulch                                                             | "Chips" only, while one source prefers shredded wood                     | Can wait   | bbdc976b |
| Summary and mulch                                                 | Two sentences had 16 words or more                                       | Can wait   | bbdc976b |
| Rain, low tier, cut open                                          | A white sliver of a drop showed on the cut                               | Can wait   | f27af043 |

These points can wait:

| Place                    | What could be better                                   | Level    | Fixed in |
| ------------------------ | ------------------------------------------------------ | -------- | -------- |
| Mulch, cut face          | Small green stem ends show in it                       | Can wait | Open     |
| Rain, early in the storm | Drops over the hollow end up to 5 mm above the mulch   | Can wait | Open     |
| Source `usgs-water`      | The page title is "Water cycle", not "The Water Cycle" | Can wait | Open     |

## Not checked

- No person who knows gardens, soil or water has looked at it, and no teacher.
- The last build was not seen on the medium tier. On it, steps 4 and 5 and the model turned round were not looked at again.
- No drawing or photo of a rain garden was compared with it.
- The sources were read through a tool that summarizes and works from copies of the pages.
- It was not tried on a real phone or with a screen reader. Frame rates were not measured.

## Later changes
