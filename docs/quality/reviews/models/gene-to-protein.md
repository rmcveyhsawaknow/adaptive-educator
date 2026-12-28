# Review of the study model Cell that builds a protein

- Verdict: passed
- Fingerprint: ed40287e9b304d7c
- Reviewed: 2026-12-28
- Reviewer: a second agent that did not make the model, for the pull request for #298. The new sources were checked by another agent that did not make the model

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source. Again after the sources were corrected
- [x] The text of every step matches its source, and the picture shows what the text says. The text again after the sources were corrected, the pictures in the first review
- [x] Every fact, number, setting and reading was checked. The model has no settings or readings. AUG, GAA, CCU and UAA were read from the table of the standard code on the NCBI page
- [x] Every quote is on its page, word for word. All 18, through a reader that answers from stored copies of the pages, so the raw pages were not seen
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. With written descriptions in the first review, not with a drawing side by side. The shapes did not change since
- [x] Each part moves the right way, and in the right order. From still pictures, the motion code and computed overlaps, not by watching it run. In the first review. The motion did not change since
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. Again after the corrections. Turned round on low and high at rest, and on high at every step by 60 degrees. In the first review, not again for the new sources

## Compared with

| Picture or drawing                                                                                                                         | What was compared                                                     |
| ------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------- |
| [MedlinePlus, What is DNA?](https://medlineplus.gov/genetics/understanding/basics/dna/)                                                    | Two strands, helix, pairs of bases                                    |
| [NHGRI, Chromosomes Fact Sheet](https://www.genome.gov/about-genomics/fact-sheets/Chromosomes-Fact-Sheet)                                  | DNA wound around proteins like spools                                 |
| [NHGRI, Nuclear Membrane](https://www.genome.gov/genetics-glossary/Nuclear-Membrane)                                                       | Double layer, pores, what passes through                              |
| [NIGMS, RNA Polymerase](https://nigms.nih.gov/biobeat/2019/08/rna-polymerase-a-target-for-new-antibiotic-drugs)                            | Moving along the DNA, opening it, making the copy                     |
| [NHGRI, RNA](https://www.genome.gov/genetics-glossary/RNA-Ribonucleic-Acid)                                                                | Single strand, the four bases                                         |
| [MedlinePlus, How do genes direct the production of proteins?](https://medlineplus.gov/genetics/understanding/howgeneswork/makingprotein/) | Order of the steps, way of the copy, codons, the stop                 |
| [NHGRI, Ribosome](https://www.genome.gov/genetics-glossary/Ribosome)                                                                       | Two parts, matching of transfer RNA, release and folding of the chain |
| [MedlinePlus, What are proteins and what do they do?](https://medlineplus.gov/genetics/understanding/howgeneswork/protein/)                | Order of amino acids and shape                                        |
| [NHGRI, Plasma Membrane](https://www.genome.gov/genetics-glossary/Plasma-Membrane)                                                         | Place of the cell membrane                                            |
| [NCBI, The Genetic Codes](https://www.ncbi.nlm.nih.gov/Taxonomy/Utils/wprintgc.cgi)                                                        | The four codons of the gene                                           |
| [NHGRI, Uracil](https://www.genome.gov/genetics-glossary/Uracil)                                                                           | U in RNA, its pair, T in DNA                                          |

All eleven are written text, and only the text of the model was compared with them. The shapes, places and motion were compared with the written descriptions in a biology textbook, in the first review.

## Found and fixed

| Place                                          | What was wrong                                                                                                                 | Level     | Fixed in                  |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | --------- | ------------------------- |
| Step The copy is read in threes                | The large part of the ribosome reaches 5 mm through the wall into the nucleus                                                  | Fix first | the pull request for #298 |
| RNA polymerase, coming and going               | It passes through the nuclear envelope, and once through the cell membrane                                                     | Fix first | the pull request for #298 |
| RNA polymerase and packed DNA                  | The enzyme passes through the spools                                                                                           | Fix first | the pull request for #298 |
| Packed DNA                                     | Some spools stick out of the nucleus                                                                                           | Fix first | the pull request for #298 |
| Step The copy leaves the nucleus               | The letters cut through the rim of the pore                                                                                    | Fix first | the pull request for #298 |
| Chain, between two carriers                    | The old carrier leaves before the chain is on the next one, so the chain floats                                                | Fix first | the pull request for #298 |
| Step The chain comes free                      | The text speaks of the last codon, but the messenger RNA is faded                                                              | Fix first | the pull request for #298 |
| Lab, find the copy                             | Transfer RNA also has U in the place of T                                                                                      | Fix first | the pull request for #298 |
| Finished protein, step 6 and the lesson        | The source they name does not mention folding                                                                                  | Fix first | the pull request for #298 |
| `simplifies`                                   | The copy stays on the DNA until the end, and the packed thread looks like a single strand. Neither is listed                   | Fix first | the pull request for #298 |
| Ends of the gene                               | The strands end loose beside the packed thread                                                                                 | Can wait  | the pull request for #298 |
| Nuclear envelope                               | Drawn as one wall, and the source says two membranes                                                                           | Can wait  | the pull request for #298 |
| The copy in the pore                           | It leaves with its end first                                                                                                   | Can wait  | the pull request for #298 |
| Group "Walls of the cell and its nucleus"      | The panel gives it as a job                                                                                                    | Can wait  | the pull request for #298 |
| Messenger RNA and step The gene is copied      | No source they name says that U stands in the place of T, or that A pairs with U                                               | Fix first | the pull request for #298 |
| RNA polymerase and step The gene is copied     | The source calls it a protein, not an enzyme, and does not say that it adds the partner of each base                           | Fix first | the pull request for #298 |
| Transfer RNA                                   | The source it names was not seen to say that its three bases match the messenger RNA. The Ribosome page does                   | Fix first | the pull request for #298 |
| Finished protein and step The chain comes free | The proteins page does not mention folding. The Ribosome page does                                                             | Fix first | the pull request for #298 |
| Cell membrane                                  | The source does not say that the protein is built in the space around the nucleus. The page on the production of proteins does | Can wait  | the pull request for #298 |

## Not checked

- `simplifies` names no sources. Its lines on trimming, the cap and the tail, on helper proteins and on the copy coming off early were not looked for on the new pages.
- No subject expert, such as a biologist or a biology teacher, has looked at it.
- It was not compared with a photo or a drawing side by side.
- The reviewer saw still pictures, at the steps and at six moments between them, and computed overlaps from the shapes. The motion was not watched. The close-ups, the keyboard and a screen reader were not tried.
- Of the lab, only the first step was seen, in 3D and in the flat view, and before the corrections. The lesson scenes and the assessment task were read but not opened in the app.
- That a real copy mostly leaves the nucleus with its beginning first is known to the reviewer, but no page read in the first review says it. `simplifies` only warns not to take the order from the picture.
- Known and left: RNA polymerase appears and vanishes in place, by growing and shrinking. While it is small, it overlaps the DNA.
- Known and left: the feet of two carriers side by side touch and look like one bar, also at the step The chain grows.
- Known and left: the letters of the copy and their partners overlap by less than 1 mm of the model where they meet.

## Later changes

2026-12-28: The sources changed from a biology textbook to pages of public agencies, and the first fact was replaced. The texts and quotes were checked again. Five faults were found in the sources and wording, corrected, and checked once more. Shapes and motion did not change and were not looked at again.
