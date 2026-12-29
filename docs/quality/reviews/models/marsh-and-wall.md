# Review of the study model Coast with a marsh and a sea wall

- Verdict: passed
- Fingerprint: eb84f9da1f011349
- Reviewed: 2026-12-29
- Reviewer: An agent of session https://claude.ai/code/session_012bX6k8iB71kLZe7xCD4uBD that did not make the model

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source. The pole, sand, land, house and board have no source, because their texts only describe this model. Two small claims are not on a cited page, see "Not checked"
- [x] The text of every step matches its source, and the picture shows what the text says. The mud and the new roots show in the cutaway view. In the complete view, the grass and the front of the block hide most of them
- [x] Every fact, number, setting and reading was checked. The model has no settings or readings
- [x] Every quote is on its page, word for word. Through a reader that used stored copies, so the raw pages were not seen
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. With captions and descriptions in words only. No outside picture was seen
- [x] Each part moves the right way, and in the right order. From the code, the test and still pictures, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. In still pictures. Turned round at rest on the low and the high tier, in the complete and cutaway views

## Compared with

All were compared as text.

| Picture or drawing                                                                                                                                | What was compared                                                                                                                              |
| ------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| [Coastal Engineering Manual, part V, chapter 3](https://coastalengineeringmanual.tpub.com/PartV-Chap3/PartV-Chap30025.htm), the Galveston seawall | Steel sheets below the wall, stones at its foot                                                                                                |
| [Paper on the Galveston seawall](https://icce-ojs-tamu.tdl.org/icce/article/download/1495/776/6432), description of figure 3                      | Steel under the side to the sea, stones in front, ground filled in behind. That wall is a heavy block with a curved face. This one is L-shaped |
| [Waves breaking on the Galveston seawall](https://serc.carleton.edu/details/images/131295.html), SERC, caption                                    | Large stones at the foot of the wall                                                                                                           |
| [Peat exposed by beach erosion at low tide](https://www.usgs.gov/media/images/nyc-region-peat-exposed-beach-erosion-low-tide), USGS, caption      | Peat at the edge of a marsh, with marsh grass                                                                                                  |
| [Estuary habitats](https://oceanservice.noaa.gov/education/tutorial_estuaries/est06_habitats.html), NOAA                                          | Grass down to the edge of the water, flooded at high tide                                                                                      |

## Found and fixed

| Place                      | What was wrong                                                                                                                | Level      | Fixed in                                                                                |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ---------- | --------------------------------------------------------------------------------------- |
| Step `fast`, part `grass`  | The cited page blames crabs for the dying grass, not deep water                                                               | Must fix   | #1098. New source from USGS                                                             |
| Step `fast`                | It said the waves reach the wall almost as large as at sea. No source says so, and a dead marsh took only 12% of their height | Must fix   | #1098. New text. It now takes about a third, and `simplifies` says that this is assumed |
| Step `fast`                | The dead grass could hardly be seen, least of all on low                                                                      | Must fix   | #1098. More, thicker and darker stalks                                                  |
| Steps `slow` and `fast`    | All roots moved up and left the old peat empty                                                                                | Should fix | #1098. Old roots stay, new ones grow in the new layer                                   |
| Roots, transparent view    | Almost invisible on high                                                                                                      | Should fix | #1098. Two or three rows. Clear in step `slow`, still weak at rest and in `store`       |
| Step `high`, complete view | The grass hides the mud                                                                                                       | Should fix | Not changed. The cutaway view shows it, so a course should use that view here           |
| Step `store`               | The dots of carbon fall from the sky into the peat                                                                            | Should fix | #1098. Named in `simplifies`                                                            |
| Step `fast`                | Larger waves came without a reason, and the sea stood higher than in the storm                                                | Should fix | #1098. The text names a storm, and `simplifies` the height                              |
| Stones                     | On medium and high they looked like one smooth pipe                                                                           | Should fix | #1098. Fewer, uneven stones with edges                                                  |
| Steel, stones, mud         | The cited pages did not hold the claims, or no page was cited                                                                 | Should fix | #1098. New sources                                                                      |
| Peat and new layer         | Black specks along the seam                                                                                                   | Should fix | #1098                                                                                   |
| Steel                      | It showed as a line through the front of the sand                                                                             | Note       | #1098                                                                                   |
| Peat                       | An unclear sentence about carbon                                                                                              | Note       | #1098                                                                                   |
| Facts 2 and 3              | They did not say that one comes from a computer model, and that muddy water allows more                                       | Note       | #1098                                                                                   |
| `simplifies`               | Widths and heights of real marshes without a source. The buried stones were not named                                         | Note       | #1098                                                                                   |

## Not checked

- No person who knows the subject has looked, such as a coastal engineer or a marsh ecologist
- The shapes against a real picture or drawing. The images could not be opened, so only captions and descriptions were read
- The raw pages. They were read through a tool that summarizes stored copies from October to December 2026. The last part of the paper by Morris was not read
- Two claims without a cited page that says them: that the wall has a wide foot, and that the water between the stems is calm. The sources say only that plants trap sediment and take energy out of the water. Both agree with what the reviewer knows
- How much a drowned marsh slows waves. The third in the model is an assumption
- The motion as it runs, the model in the app, its labels and picking, the frame rate on a real device, the keyboard path and a screen reader
- The course that will use the model. It was not written yet

## Later changes
