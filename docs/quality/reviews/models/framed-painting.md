# Review of the study model Framed painting

- Verdict: passed
- Fingerprint: dafeb893d2337e1b
- Reviewed: 2026-12-28
- Reviewer: an agent that did not make the model, in [this session](https://claude.ai/code/session_012bX6k8iB71kLZe7xCD4uBD)

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source. The pale color of the ground holds for this model only, and `simplifies` says so
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked. No source was found for how long paint dries in days or weeks, for gray grounds, and for varnish that makes colors look deeper. The Smithsonian glossary says only that varnish wets the paint
- [x] Every quote is on its page, word for word. Through a reader that answers from copies of the pages, so the raw pages were not seen
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. With written descriptions, not with a picture. `simplifies` says that the keys sit in gaps in a real stretcher
- [x] Each part moves the right way, and in the right order. From still pictures and from the code, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. Turned round only on low and high, at rest, complete and cut open

## Compared with

| Picture or drawing                                                                                                                                                                                     | What was compared                                                 |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------- |
| [CCI, Caring for paintings](https://www.canada.ca/en/conservation-institute/services/preventive-conservation/guidelines-collections/paintings.html)                                                    | Stretcher, keys, glue, ground, tacks, varnish, frame, board, wire |
| [CCI Notes 10/10, Backing boards](https://www.canada.ca/en/conservation-institute/services/conservation-preservation-publications/canadian-conservation-institute-notes/backing-boards-paintings.html) | Place and purpose of the board                                    |
| [CCI Notes 10/9, Keying out](https://www.canada.ca/en/conservation-institute/services/conservation-preservation-publications/canadian-conservation-institute-notes/keying-out-paintings.html)          | Keys, two in each corner, in gaps of the joint                    |
| [CCI Notes 10/8, Framing a painting](https://www.canada.ca/en/conservation-institute/services/conservation-preservation-publications/canadian-conservation-institute-notes/framing-painting.html)      | What holds the painting in the frame                              |
| [AIC wiki, Stretchers and strainers](https://www.conservation-wiki.com/wiki/Stretchers_and_Strainers:_Materials_and_Equipment)                                                                         | Slots for keys, slanted bars                                      |
| [Smithsonian MCI, Glossary](https://mci.si.edu/painting-conservation-glossary-terms)                                                                                                                   | Stretcher, size, ground, varnish                                  |
| [National Gallery, Underdrawing](https://www.nationalgallery.org.uk/paintings/glossary/underdrawing) and [Ground](https://www.nationalgallery.org.uk/paintings/glossary/ground)                        | Sketch, colors of grounds                                         |
| [NGA, Technical glossary](https://nga.gov/research/online-editions/17th-century-dutch-paintings/technical-glossary-oe.html)                                                                            | First colors                                                      |
| [CCI, Light](https://www.canada.ca/en/conservation-institute/services/agents-deterioration/light.html)                                                                                                 | Fading and dose                                                   |

All were compared as text.

## Found and fixed

| Place                       | What was wrong                                                                                                   | Level     | Fixed in                                      |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------- | --------- | --------------------------------------------- |
| Canvas, start of the motion | New after the first fixes: the canvas moves through the paint and covers the picture                             | Fix first | Fingerprint dafeb893d2337e1b                  |
| Layer of glue, cut open     | New after the first fixes: thin dark dashes of the weave show through it on every tier and in the picture for 2D | Fix first | Fingerprint dafeb893d2337e1b                  |
| Step Frame it               | The text named the wire, but it came only after this moment                                                      | Fix first | Fingerprint 336c1ba6b185a844                  |
| Varnish                     | It made the finished picture dull, and the words said only “a little brown”                                      | Fix first | Fingerprint 336c1ba6b185a844                  |
| What the model simplifies   | Said nothing about real glue, layers that arrive as finished sheets, and grounds that are not pale               | Fix first | Fingerprint 336c1ba6b185a844                  |
| Canvas, step 1              | Its lower fold passed through the lower bar of the stretcher                                                     | Fix first | Fingerprint 336c1ba6b185a844                  |
| Hanging wire                | Bowed upward with nothing that held it                                                                           | Fix first | Fingerprint 336c1ba6b185a844                  |
| Keys                        | Lie beside the bars and not in the joint                                                                         | Fix first | Fingerprint 336c1ba6b185a844, in `simplifies` |
| Canvas                      | Weave only on a strip. The rest looked like a board                                                              | Fix first | Fingerprint 336c1ba6b185a844                  |
| Cut open, words             | Did not name the board and the wire                                                                              | Fix first | Fingerprint 336c1ba6b185a844                  |
| Steps 1 to 5                | The painting hangs in the air above the table                                                                    | Fix first | Fingerprint 336c1ba6b185a844, in `simplifies` |
| Sources                     | Frame, wire and step 6 lacked a source                                                                           | Fix first | Fingerprint 336c1ba6b185a844                  |
| Lesson Layer by layer       | “You can see each one” and “paint over three layers” were not quite true                                         | Fix first | Fingerprint 336c1ba6b185a844                  |
| Cut open                    | Shadows of the removed sun and frame lie on the open layers                                                      | Can wait  | #544, for the team of `src/env/`              |
| Museum, low tier            | The front is so dark that the pale ground looks mauve                                                            | Can wait  | #544, for the team of `src/env/`              |
| Words                       | No source for “as tight as a drum” and “thinner than a coin”. Drying was too strict. Metal plates were not named | Can wait  | Fingerprint 336c1ba6b185a844                  |

The first review was of fingerprint 87dccb56a7f9813b. A fingerprint in the last column names the version in which the fix was checked.

## Not checked

- No person who knows the subject, such as a painter, a framer or a conservator, has looked at it.
- The pages of the sources were read through a reader that answers from copies. The raw pages were not seen, and the ends of the two longest CCI pages were not read.
- It was not compared with a photo or a drawing of a real painting.
- The motion was judged from still pictures at 21 moments in each round and from the code, not by watching it run.
- In the museum it was seen in the lab, in 3D on the low tier, before the last fixes. Before the first fixes, it was also seen there on the high tier, forced on a software renderer, and in 2D, at rest and complete. The scenes of the lesson and the task of the assessment were read, not played.
- The keyboard, a screen reader and a real phone were not tried.
- Known and left: layers grow from small sheets and shrink again at the start. At step 6, cut open, the board shows through the pale layers. The gold edge looks olive on medium and high. Red specks show at the edges of the frame on low.
- Known and left: when the painting is taken apart, the canvas shrinks in its place for about half a second, and its folded edges cross the wood for a moment.
- Known and left: `simplifies` does not say that real bars are often slanted. At step 6, cut open, a short end of the wire sticks out beside the cut board.

## Later changes

None yet.
