# Review of the study model Cell that builds a protein

- Verdict: passed
- Fingerprint: f00b209aa31bcbc7
- Reviewed: 2026-12-28
- Reviewer: a second agent that did not make the model, for the pull request for #298

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked. The model has no settings or readings. The codon table of the source is a picture, so GAA and CCU were checked against the standard genetic code and not on the page
- [x] Every quote is on its page, word for word. Through a reader that answers from stored copies of the pages, so the raw pages were not seen
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. With written descriptions, not with a drawing side by side
- [x] Each part moves the right way, and in the right order. From still pictures, the motion code and computed overlaps, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. Again after the corrections. Turned round on low and high at rest, and on high at every step by 60 degrees

## Compared with

| Picture or drawing                                                                                                                                | What was compared                                                  |
| ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| [OpenStax, 3.3 Eukaryotic Cells](https://openstax.org/books/concepts-biology/pages/3-3-eukaryotic-cells)                                          | Nuclear envelope and pores, place of the ribosomes                 |
| [OpenStax, 9.1 The Structure of DNA](https://openstax.org/books/concepts-biology/pages/9-1-the-structure-of-dna)                                  | Turn of the helix, pairs, thread around proteins                   |
| [OpenStax, 9.3 Transcription](https://openstax.org/books/concepts-biology/pages/9-3-transcription), text and description of Figures 9.15 and 9.16 | Opening of the DNA, the enzyme on the template, the copy           |
| [OpenStax, 9.4 Translation](https://openstax.org/books/concepts-biology/pages/9-4-translation), description of Figure 9.21                        | Two parts of the ribosome, codons, order of the carriers, the stop |
| [OpenStax, 2.3 Biological Molecules](https://openstax.org/books/concepts-biology/pages/2-3-biological-molecules)                                  | Shape and folding of proteins                                      |

All five are written descriptions.

## Found and fixed

| Place                                     | What was wrong                                                                                               | Level     | Fixed in                  |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------ | --------- | ------------------------- |
| Step The copy is read in threes           | The large part of the ribosome reaches 5 mm through the wall into the nucleus                                | Fix first | the pull request for #298 |
| RNA polymerase, coming and going          | It passes through the nuclear envelope, and once through the cell membrane                                   | Fix first | the pull request for #298 |
| RNA polymerase and packed DNA             | The enzyme passes through the spools                                                                         | Fix first | the pull request for #298 |
| Packed DNA                                | Some spools stick out of the nucleus                                                                         | Fix first | the pull request for #298 |
| Step The copy leaves the nucleus          | The letters cut through the rim of the pore                                                                  | Fix first | the pull request for #298 |
| Chain, between two carriers               | The old carrier leaves before the chain is on the next one, so the chain floats                              | Fix first | the pull request for #298 |
| Step The chain comes free                 | The text speaks of the last codon, but the messenger RNA is faded                                            | Fix first | the pull request for #298 |
| Lab, find the copy                        | Transfer RNA also has U in the place of T                                                                    | Fix first | the pull request for #298 |
| Finished protein, step 6 and the lesson   | The source they name does not mention folding                                                                | Fix first | the pull request for #298 |
| `simplifies`                              | The copy stays on the DNA until the end, and the packed thread looks like a single strand. Neither is listed | Fix first | the pull request for #298 |
| Ends of the gene                          | The strands end loose beside the packed thread                                                               | Can wait  | the pull request for #298 |
| Nuclear envelope                          | Drawn as one wall, and the source says two membranes                                                         | Can wait  | the pull request for #298 |
| The copy in the pore                      | It leaves with its end first                                                                                 | Can wait  | the pull request for #298 |
| Group "Walls of the cell and its nucleus" | The panel gives it as a job                                                                                  | Can wait  | the pull request for #298 |

## Not checked

- No subject expert, such as a biologist or a biology teacher, has looked at it.
- It was not compared with a photo or a drawing side by side.
- The reviewer saw still pictures, at the steps and at six moments between them, and computed overlaps from the shapes. The motion was not watched. The close-ups, the keyboard and a screen reader were not tried.
- Of the lab, only the first step was seen, in 3D and in the flat view, and before the corrections. The lesson scenes and the assessment task were read but not opened in the app.
- That a real copy mostly leaves the nucleus with its beginning first is known to the reviewer, but the cited pages do not say it. `simplifies` only warns not to take the order from the picture.
- Known and left: RNA polymerase appears and vanishes in place, by growing and shrinking. While it is small, it overlaps the DNA.
- Known and left: the feet of two carriers side by side touch and look like one bar, also at the step The chain grows.
- Known and left: the letters of the copy and their partners overlap by less than 1 mm of the model where they meet.

## Later changes

None yet.
