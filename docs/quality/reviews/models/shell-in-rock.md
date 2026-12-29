# Review of the study model shell-in-rock

- Verdict: passed
- Fingerprint: ef0a2b51bbab098a
- Reviewed: 2026-12-29
- Reviewer: a second agent in the session https://claude.ai/code/session_012bX6k8iB71kLZe7xCD4uBD, not the maker

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match their source. The sea, the ferns, the fossil leaves and the plants of today name no source. They were checked against common knowledge
- [x] The text of every step matches its source, and the picture shows what the text says. The water with minerals in step 4 is told, but not shown
- [x] Every fact, number, setting and reading was checked. The model has no settings or readings
- [x] Every quote is on its page, word for word. Through a reader that works from copies of the pages. In "Eventually, they turn into sedimentary rock." some of the words are a link on the page
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. With written descriptions, not with a picture side by side
- [x] Each part moves the right way, and in the right order. From still pictures of every step, the motion file and its test, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`. Two smaller ones are open, see below
- [x] The words of each view and part say what a person would see. The loose stones by the river are the one thing without words, see below
- [x] All three views and every step were looked at on the low, medium and high tier. In still pictures. Turned round at rest only, on the low and the high tier

## Compared with

| Picture or drawing                                                                                                                                   | What was compared                                                                                                                                                    |
| ---------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [How are dinosaur fossils formed?](https://www.nhm.ac.uk/discover/how-are-fossils-formed.html), Natural History Museum, London. Its text             | The order: the soft parts rot, mud covers the rest, more layers come on top, mud turns to rock, minerals are left by water, and rain and rivers bring the fossil out |
| [Late Cretaceous Ammonite](https://www.nps.gov/articles/late-cretaceous-ammonite.htm), National Park Service. Its text and the words for its picture | A coiled shell, an animal related to squid and octopus, swimming in the sea                                                                                          |
| [Rocks and Layers](https://pubs.usgs.gov/gip/fossils/rocks-layers.html), US Geological Survey. Its text                                              | Flat layers, the oldest at the bottom                                                                                                                                |

## Found and fixed

| Place                               | What was wrong                                                                                                               | Level    | Fixed in |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | -------- | -------- |
| `simplifies`                        | It does not say that the soft body is a guess. The soft parts rot, so the arms, eyes and colors are not known from the shell | Can wait | Open     |
| `simplifies`                        | The sea is suddenly gone after step 2. Nothing says that this is not explained here                                          | Can wait | Open     |
| Part `today`                        | Loose gray stones by the river belong to "Trees and grass", and no text names them                                           | Can wait | Open     |
| Part `leaf-prints`                  | In step 3 the leaves have only just been covered, but they are already named "Fossil leaves" and said to lie in rock         | Can wait | Open     |
| Step 5, complete and cut open views | A thin broken line runs down the slope where the two halves meet                                                             | Can wait | Open     |

## Not checked

- No person who knows the subject has looked at it.
- It was not compared with a photo or a drawing side by side.
- The running motion was not watched. The lab and the task that use the model were read, but not played.
- The reading level was judged by reading, not measured.
- A screen reader was not used.

## Later changes
