# Review of the study model Disk plow on the prairie

- Verdict: passed
- Fingerprint: b35619323a89aba1
- Reviewed: 2026-12-29
- Reviewer: [Grades 6 to 8 review team](https://claude.ai/code/session_012bX6k8tCbuAB5SoSeFwKKd). Not the maker

## Points

- [x] The name and description of every part match its source
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked
- [x] Every quote is on its page, word for word. Asked for word by word, through a tool that reads the pages
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. With written descriptions, not with a picture
- [x] Each part moves the right way, and in the right order. From still pictures and from the code
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier

## Compared with

| Page                                                                                                              | What was compared              |
| ----------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| [Kansas Historical Society, Angell plow](https://www.kansashistory.gov/kansapedia/angell-plow/10136)              | Disks at one angle, fine soil  |
| [Kansas Historical Society, Charles Angell](https://www.kansashistory.gov/kansapedia/charles-angell-sr/11967)     | Stubble worked into the ground |
| [USDA, plant guide on buffalo grass](https://plants.sc.egov.usda.gov/DocumentLibrary/plantguide/pdf/pg_boda2.pdf) | Height, roots and sod          |
| [National Drought Mitigation Center, The Dust Bowl](https://drought.unl.edu/dustbowl/)                            | Drought, saving the soil       |

All were compared as text, not as pictures.

## Found and fixed

| Place                              | What was wrong                                                                                                                                                         | Level         | Fixed in                                                                |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- | ----------------------------------------------------------------------- |
| Source `kansas-plow`, first quote  | Not on the page. The page says: “Angell's idea was to set all the plow's discs at the same vertical angle.”                                                            | Stops release | [#1322](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1322) |
| Source `kansas-plow`, second quote | Changed words. The page says: “Their frequent use left a finely-pulverized surface layer that was extremely vulnerable to the wind.”                                   | Stops release | [#1322](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1322) |
| Source `kansas-angell`, quote      | Not on the page. The page says that “the stubble served as a mulch which helped conserve precious moisture”                                                            | Stops release | [#1322](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1322) |
| Source `drought-center`, quote     | Not on the page. The page says that “demonstration projects were carried out to show the benefits of practices such as terracing and contouring”                       | Stops release | [#1322](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1322) |
| Grass, low tier                    | Few blades stand on bare brown ground. The words say that short, dense grass covers it, and ask to compare it with the plowed strip. A green top of the sod would help | Fix first     | [#1322](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1322) |
| Last step, low tier                | The stalks are hard to see                                                                                                                                             | Can wait      | [#1322](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1322) |
| Loose soil                         | It is paler than the dark sod from which it came                                                                                                                       | Can wait      | [#1322](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1322) |

## Not checked

- The pages were read through a tool that sums them up. The raw pages were not seen.
- The motion was judged from still pictures and from the code, not by watching it run.
- No farmer, soil scientist or historian has looked at it.

## Later changes

- 2026-12-29, [#1322](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/1322), rechecked by the [grades 6 to 8 review team](https://claude.ai/code/session_012bX6k8tCbuAB5SoSeFwKKd): the four quotes are on their pages word for word now. On the low tier, the sod has a green top. The stalks are thicker, and the loose soil is darker. All views and steps were looked at again on the three tiers, and turned round on low and high. Can wait: on the low tier, seen from the ends, a dark line shows where the two halves of the ground meet.
