# Review of the study model Earth, cut open

- Verdict: passed
- Fingerprint: 6d148d5d003a410c
- Reviewed: 2026-12-29
- Reviewer: a second agent that did not make the model, in three rounds, for the course issue #1097

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source. The colors and places in the texts describe this model. The sea has no source, because its text only says what it hides
- [x] The text of every step matches its source, and the picture shows what the text says. In the cutaway and transparent views. In the complete view, the globe hides most of it
- [x] Every fact, number, setting and reading was checked. One sentence in `simplifies` has no source, see "Not checked"
- [x] Every quote is on its page, word for word. Through a reader that used stored copies, so the raw pages were not seen
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. With the texts of the pages and by calculation, not with a drawing
- [x] Each part moves the right way, and in the right order. From the code and still pictures, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. In still pictures. Turned round on the low and the high tier. After that, only the period of one quote changed

## Compared with

All were compared as text.

| Source                                                                                                                               | What was compared                                           |
| ------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------- |
| [This Dynamic Earth: Inside the Earth](https://pubs.usgs.gov/gip/dynamic/inside.html), USGS                                          | Thickness of the crust, mantle and core, what a plate is    |
| [The Interior of the Earth](https://pubs.usgs.gov/gip/interior/), USGS                                                               | Waves at the core, curved paths, the deepest hole           |
| [Exploring the Earth Using Seismology](https://www.iris.edu/hq/inclass/fact-sheet/exploring_earth_using_seismology), IRIS            | Shadow zone from 104 to 140 degrees, S waves and the core   |
| [Inner Earth Model](https://www.nps.gov/subjects/geology/plate-tectonics-inner-earth-model.htm), NPS                                 | Why the inner core is solid, solid mantle                   |
| [Convergent Plate Boundaries: Subduction Zones](https://www.nps.gov/subjects/geology/plate-tectonics-subduction-zones.htm), NPS      | Locked plates, earthquake, water that melts rock, volcanoes |
| [Seismic Waves: Northridge Earthquake, 1994](https://sos.noaa.gov/catalog/datasets/seismic-waves-northridge-earthquake-1994/), NOAA  | How P and S waves move the rock, time to cross the Earth    |
| [This Dynamic Earth: Some unanswered questions](https://pubs.usgs.gov/gip/dynamic/unanswered.html), USGS                             | Flow in the mantle, heat, pull of the sinking plate         |
| [Plate tectonics in a nutshell](https://volcanoes.usgs.gov/about/edu/dynamicplanet/nutshell.php), USGS                               | Ridge, new sea floor, speed of the plates                   |
| [Using neutrinos to probe Earth's hot core](https://vcresearch.berkeley.edu/news/using-neutrinos-probe-earths-hot-core), UC Berkeley | Share of the heat from radioactive atoms                    |

## Found and fixed

| Place                                                    | What was wrong                                                                                          | Level      | Fixed in                                              |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ---------- | ----------------------------------------------------- |
| Source `iris-inside`                                     | It had no quotes, so the content check failed                                                           | Must fix   | #1097                                                 |
| Quotes, USGS and NOAA                                    | Each ended with a period that is not on its page                                                        | Must fix   | #1097                                                 |
| Curved waves                                             | They ended about 250 km below the stations, did not start at the earthquake, and ran back on themselves | Must fix   | #1097. A test checks it                               |
| Earthquake                                               | It was 600 km deep and away from the sinking plate                                                      | Should fix | #1097. It is where the plates touch. A test checks it |
| Flow, low tier                                           | Arrows hung beside the line                                                                             | Should fix | #1097                                                 |
| Shadow zone                                              | Nothing said that it is a ring around the globe                                                         | Should fix | #1097. Named in `simplifies`                          |
| Step `stop`                                              | It said "nearby", but one station is 95 degrees away                                                    | Should fix | #1097                                                 |
| Inner core, waves, volcano, earthquake, mantle, drilling | The cited pages did not hold the claim, or no page was cited                                            | Should fix | #1097. New sources                                    |
| Volcano                                                  | It stood 17 degrees from the trench                                                                     | Should fix | #1097. Now 9 degrees, and named in `simplifies`       |
| Rim of the slice                                         | Crust and plates lay in the same place and made stripes                                                 | Should fix | #1097                                                 |
| Core, low tier                                           | It had 12 corners                                                                                       | Note       | #1097                                                 |
| S waves                                                  | White lines were hard to see in the transparent view                                                    | Note       | #1097. Pale yellow, still weak there                  |
| Travel time                                              | "About 20 minutes" had no source                                                                        | Note       | #1097. Now less than half an hour                     |

## Not checked

- The sentence in `simplifies` that the rock below most ridges comes from not very deep. No cited page says it. It agrees with what the reviewer knows
- The raw pages, and a drawing of the inside of the Earth
- The motion as it runs, the model in the app, the frame rate on a real device, the keyboard path and a screen reader
- The stored pictures of the views, except the transparent one of step `stop`
- The complete view hides what the steps `push` to `sink` tell. The course should open these steps in the cutaway view
- A thin red line at the edge of the globe in the cutaway view. It seems to come from the shared viewer, and it stays
- No Earth scientist has looked at the model yet

## Later changes
