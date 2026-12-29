# Review of the study model Gas turbine

- Verdict: passed
- Fingerprint: e6dbad1cca7be906
- Reviewed: 2026-12-29
- Reviewer: an agent that did not make the model, in [this session](https://claude.ai/code/session_012bX6k7XJjBQSG5DzTUeEDM). It reviewed once, and once more after the fixes

## Points

- [x] The name and description of every part match its source. What the casing, the inlet and the feet do is general knowledge
- [x] The text of every step matches its source, and the picture shows what the text says. In many large turbines the air first flows back along the cans. This is general knowledge, too
- [x] Every fact, number, setting and reading was checked
- [x] Every quote is on its page, word for word. Through a reader that answers from copies of the pages
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. With written descriptions, not with a drawing side by side
- [x] Each part moves the right way, and in the right order. Checked in the script, in the unit tests and in still pictures
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier

## Compared with

| Picture or drawing                                                                                                                                                                              | What was compared                                                                               |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| [GE, heavy-duty gas turbine product descriptions](https://courses.washington.edu/mengr430/au07/handouts/ge/product_des.pdf)                                                                     | Order of the parts, number of rows and cans, generator at the cold end, exhaust along the shaft |
| [NETL, Gas Turbine Handbook 1.1](https://www.netl.doe.gov/File%20Library/Research/Coal/energy%20systems/turbines/handbook/1-1.pdf)                                                              | Cans around the shaft, nozzles, cooling, rows of blades                                         |
| NASA, [Axial Compressors](https://www.nasa.gov/aeronautics/aeronautics-stem/bga/axial-compressors/) and [Power Turbines](https://www.nasa.gov/aeronautics/aeronautics-stem/bga/power-turbines/) | Turning and fixed rows, way of the flow                                                         |

All were compared as text.

## Found and fixed

| Place                              | What was wrong                                                                                         | Level      | Fixed in                                                                |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------ | ---------- | ----------------------------------------------------------------------- |
| Sources                            | Two quotes ended with a period where the sentence goes on                                              | must fix   | gas-turbine.json                                                        |
| Setting "fuel"                     | It started at 400 megawatts, where the compressor takes two thirds, beside a text that says about half | must fix   | It starts at 600, and the step says that the share grows with less fuel |
| Fixed blades of the turbine        | The cited page did not say that they aim the gas                                                       | should fix | A quote from the handbook was added                                     |
| Fact on air for the flame          | It was told as true for all burners                                                                    | should fix | gas-turbine.json                                                        |
| Shaft                              | It was called one piece                                                                                | should fix | Text and `simplifies`                                                   |
| `simplifies`                       | It did not say that the arrows leave out the turning of the flow                                       | should fix | gas-turbine.json                                                        |
| Steps "Squeeze", "Burn" and "Push" | The shaft or the air was faded, so blades seemed to float                                              | should fix | Parts of the steps                                                      |

## Not checked

- No drawing or photo was put side by side with the model.
- The pages of the sources were read through a reader that answers from copies. The raw pages were not seen.
- The motion was checked in the script, in the unit tests and in still pictures, not by watching it run.
- The corner close-up, the labels, the keyboard, a screen reader and the 2D pictures were not looked at. The frame rate on a real phone was not measured.
- After the fixes, only what had changed was looked at again.
- No person who works with gas turbines has looked at it.
- The last part of the handbook was not read.

## Later changes
