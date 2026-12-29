# Review of the study model sand-filter

- Verdict: passed
- Fingerprint: bde6de05db45b764
- Reviewed: 2026-12-28
- Reviewer: Second agent, not the maker (Claude Opus 5.6)

## Points

- [x] The name and description of every part match its source
- [x] The text of every step matches its source, and the picture shows what the text says. The little sand that is scraped off is not shown, and `simplifies` says so
- [x] Every fact, number, setting and reading was checked. The model has no settings or readings
- [x] Every quote is on its page, word for word. Checked with WebFetch, and the three from NESC also in the PDF
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing
- [x] Each part moves the right way, and in the right order
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. After the fixes, only the changed parts were looked at again

## Compared with

| Picture or drawing                                                                                                                                                                                   | What was compared                                                                                                                                                                                                                                                                                                  |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| "Slow Sand Filter", page 1 of the NESC Tech Brief: Slow Sand Filtration, https://www.oregon.gov/oha/PH/HEALTHYENVIRONMENTS/DRINKINGWATER/OPERATIONS/TREATMENT/Documents/nesc-tech-brief-slowsand.pdf | Raw water, sand bed, support gravel and underdrain with holes, in this order. Inlet over the wall at the top, outlet at the bottom that rises again, and a separate tank for the filtered water. The drawing has a flow control structure with valves between the filter and that tank, which the model leaves out |
| EPA 815-B-24-011, text and labels of figure 1                                                                                                                                                        | The living layer on the sand, the water above it, and the outlet weir above the sand. Text only                                                                                                                                                                                                                    |

## Found and fixed

| Place                    | What was wrong                                                                                 | Level         | Fixed in          |
| ------------------------ | ---------------------------------------------------------------------------------------------- | ------------- | ----------------- |
| Fact 3                   | 10 to 20 days is for a filter that is started for the first time, not for one after a scraping | Stops release | this pull request |
| Fact 2                   | The source does not say that a town got its water from the filter of 1804                      | Stops release | this pull request |
| `simplifies`             | Refilling from below and the first water that is not used were missing                         | Fix first     | this pull request |
| `simplifies`             | The lower sand after a cleaning and the emptying basin were not explained                      | Can wait      | this pull request |
| Part `dirt`              | The specks are called brown and looked gray                                                    | Can wait      | this pull request |
| Part `gravel`            | Pebbles stuck out of the block at the cut line in the transparent view                         | Can wait      | this pull request |
| Parts `tank` and `inlet` | The sources do not name concrete, or a river or a lake                                         | Can wait      | this pull request |

Still open, none of it holds up the model: a thin line of pebbles can be seen in the gap between the two halves of the gravel when the transparent model is turned. Fact 2 says "people in the town" where the source says "the public".

## Not checked

- A check by a person who runs a water plant.
- The drawing in the EPA guide. The file could not be downloaded, so only its text was used.
- The EPA guide and Wikipedia were read through WebFetch, which gives stored copies.
- The model against a real filter.
- The assessment task was not played in the app, only by the unit tests.

## Later changes

None yet.
