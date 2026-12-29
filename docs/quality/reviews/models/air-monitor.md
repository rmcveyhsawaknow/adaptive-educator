# Review of the study model Air quality station

- Verdict: passed
- Fingerprint: e1ebde425b042597
- Reviewed: 2026-12-29
- Reviewer: an agent that did not make the model, in [this session](https://claude.ai/code/session_012bX6k7XJjBQSG5DzTUeEDM). It reviewed once, and twice more after the fixes

## Points

- [x] The name and description of every part match its source
- [x] The text of every step matches its source, and the picture shows what the text says. Checked on the sheets of all six steps, in all three views, after the last build
- [x] Every fact, number, setting and reading was checked. The model has no settings and no readings, so this covers the facts and numbers: 16.7 liters a minute, 42 minutes of sampling, 2.5 and 10 micrometers, the heater at 35 percent humidity, the hair 30 times the largest fine particle, the sealed carbon-14 source, and the hut of about two meters
- [x] Every quote is on its page, word for word. Through a reader that works from stored copies of the pages; the carbon-14 sentence came back in two parts, and both match
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. Compared with the written descriptions in the North Carolina and Washington procedures, not with a drawing side by side. See "Not checked"
- [x] Each part moves the right way, and in the right order. From the still pictures of every step, and by walking each way of the air, the dust, the coarse and fine particles and the beta particles through the motion file from end to end. Not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. In still pictures. Turned round only at rest, on the low and the high tier

## Compared with

| Picture or drawing                                                                                                                                                      | What was compared                                                                                                         |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| [Standard Operating Procedure: Met One BAM-1020 Beta Attenuation Monitor (North Carolina Department of Environmental Quality)](https://deq.nc.gov/media/21591/download) | The order of the hour, the tape, the sealed carbon-14 source and the counter, the heater set-point, the hut and the inlet |
| [Met One BAM 1020 Operating Procedure (Washington State Department of Ecology)](https://apps.ecology.wa.gov/publications/documents/1702005.pdf)                         | The flow of 16.7 liters a minute, the nozzle and the pump                                                                 |
| [Particulate Matter (PM) Basics (United States Environmental Protection Agency)](https://www.epa.gov/pm-pollution/particulate-matter-pm-basics)                         | What the head and the cyclone sort out, and the sizes of the particles                                                    |
| [Air Sensor Collocation (United States Environmental Protection Agency)](https://www.epa.gov/air-sensor-toolbox/air-sensor-collocation)                                 | The small sensor beside the instrument, and why it stands there                                                           |

## Found and fixed

| Place                                                       | What was wrong                                                                                                                                                                                                                 | Level         | Fixed in                                                                                                  |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------- | --------------------------------------------------------------------------------------------------------- |
| Sources                                                     | The quote from the collocation page and the quote about carbon-14 were not the sentences on those pages                                                                                                                        | Stops release | Both quotes, taken word for word from the pages                                                           |
| Steps 1 and 5, and the shapes                               | The counting place sat away from the nozzle, so no beta particle could be seen between the source and the detector                                                                                                             | Fix first     | The counting place beside the nozzle, the reels moved out, and the tape carrying the spot between the two |
| Complete and cutaway views                                  | The hut was not closed, so the cut opened nothing                                                                                                                                                                              | Fix first     | The hut drawn as a closed box                                                                             |
| Pump, sensor, source, summary, heater text and `simplifies` | The pump floated, the sensor stood off the wall, nothing held the source, the entry about the air was wrong, the shortened tape travel was missing, the summary gave no size, and the heater text did not follow the set-point | Fix first     | Places, an arm for the source, the two `simplifies` entries, the summary and the text of the part         |
| `cut.removes`                                               | It said the cut takes the front half of the instrument, which lies whole behind the cut                                                                                                                                        | Fix first     | The words of the cut                                                                                      |
| Part "Hut"                                                  | Its `about` named a door that the shape does not have                                                                                                                                                                          | Fix first     | The words of the part                                                                                     |
| Steps 2 and 6                                               | The tape's move was over before step 2's moment, and step 6 said the tape moves on while nothing moved                                                                                                                         | Fix first     | The window of the move, the words of step 6, and its parts                                                |
| Tape and reels                                              | They hung in the air over the shelf, and the right reel stood past its end                                                                                                                                                     | Fix first     | A wider shelf and a plate that holds the reels                                                            |
| The way of the clean air                                    | It went from the spot to the pump straight through the solid shelf                                                                                                                                                             | Fix first     | A waypoint past the end of the shelf, and a test that walks both ways                                     |
| The way of the clean air                                    | A ball of air grazes the outer rim of the left reel by about 0.2 mm at phase 0.54. Less than a pixel on the screen                                                                                                             | Can wait      | Open                                                                                                      |
| `art/study/air-monitor.ts`                                  | The shelf is drawn from numbers of its own, while `SHELF` in the motion file holds the same numbers, so the two can drift apart                                                                                                | Can wait      | Open                                                                                                      |

## Not checked

- No person who works with air monitors has looked at it.
- No labelled drawing of the inside of the instrument could be opened. The shapes were compared with the written descriptions in the two procedures, so the sizes inside the case and the exact arrangement of tape, source and counter are not confirmed against a drawing.
- The keyboard, a screen reader, reduced motion and the motion while it runs are checked with the course that shows the model. This review saw still pictures only.
- The frame rate on a real phone.

## Later changes

None.
