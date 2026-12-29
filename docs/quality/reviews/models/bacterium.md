# Review of the study model Bacterium

- Verdict: passed
- Fingerprint: fe3f1a09139bed95
- Reviewed: 2026-12-29
- Reviewer: a second agent that did not make the model, for the course issue #603

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source. The colors and shapes in the texts describe this model
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked. The page gives 300 turns per second for a motor with almost nothing to push, and the fact says so
- [x] Every quote is on its page, word for word. Through a reader that partly used stored copies, so the raw pages were not seen
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. Compared with descriptions, not with a drawing
- [x] Each part moves the right way, and in the right order. From calculated positions and still pictures, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. On medium and in some steps only the end with the motors was enlarged

## Compared with

All were compared as text.

| Source                                          | What was compared                                   |
| ----------------------------------------------- | --------------------------------------------------- |
| Medical Microbiology, chapter 2                 | Skins, pores and pili                               |
| Molecular Expressions, Florida State University | Wall, membrane, DNA, ribosomes, pili                |
| NHGRI glossary                                  | Plasmid                                             |
| Biomolecules 2019, PMC6680979                   | Rings of the motor, stators, hook, direction, speed |
| Biophysical Journal 2016, PMC4982932            | Direction of the turning, bundle, tumble            |

## Found and fixed

| Place                                    | What was wrong                                                                  | Level      | Fixed in                                                                              |
| ---------------------------------------- | ------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------- |
| Step `run`                               | The text said that the flagella lie together, and the picture showed them apart | Must fix   | #603. They point closer together, and the text and `simplifies` say what is different |
| Cell wall                                | It was called green, and looks brown in the cut                                 | Must fix   | #603. The text names no color now                                                     |
| Ribosomes                                | Some sat in a motor, in the DNA or in each other                                | Should fix | #603                                                                                  |
| Motor                                    | The two outer disks turned, too                                                 | Should fix | #603. They stand still and only hold the rod                                          |
| Speed of the motor                       | It holds only with almost nothing to push                                       | Should fix | #603                                                                                  |
| `simplifies`                             | Thickness and windings of the flagella and thickness of the DNA were missing    | Should fix | #603                                                                                  |
| Turning after the tumble, one more quote | It was faster than in the run, and a source lacked a quote                      | Optional   | #603                                                                                  |

The maker checked these fixes in new pictures. The reviewer did not look again.

## Not checked

- Any drawing or photo of a bacterium, and the raw pages of the sources
- Length of the DNA, size of the cell and number of ribosomes were judged from general knowledge
- The model while it runs, the close-ups, the frame rate on a phone, a screen reader used by a person
- A look by a biologist
