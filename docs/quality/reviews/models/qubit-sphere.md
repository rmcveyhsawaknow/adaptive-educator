# Review of the study model Qubit sphere

- Verdict: passed
- Fingerprint: da6bf863fcd253bd
- Reviewed: 2026-12-28
- Reviewer: a second agent that did not make the model, for the course issue #678

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked. There are no settings or readings
- [x] Every quote is on its page, word for word. Through a reader that works from stored copies
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing
- [x] Each part moves the right way, and in the right order. From the built files of all three tiers and a test, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`. The shadow on the glass is left, see "Not checked"
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low and high tier, and turned round at rest. After that, the way around and the sources changed, and only two new pictures were looked at. The shapes did not change

## Compared with

| Picture or drawing                                                                                                                                                   | What was compared                                                    |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| [IBM Quantum Learning, The Bloch sphere](https://quantum.cloud.ibm.com/learning/en/courses/general-formulation-of-quantum-information/density-matrices/bloch-sphere) | The two ends, the equator, opposite states, the angles               |
| [IBM Quantum Learning, Quantum information](https://quantum.cloud.ibm.com/learning/en/courses/basics-of-quantum-information/single-systems/quantum-information)      | What a measurement gives, and that it does not show the phase        |
| The sphere on the quantum board (`src/env/equipment/quantum-models.ts`)                                                                                              | Which way around the phase grows. Its phase 0 points to another side |

## Found and fixed

| Place            | What was wrong                                                                                      | Level         | Fixed in |
| ---------------- | --------------------------------------------------------------------------------------------------- | ------------- | -------- |
| Step Turn around | The phase grew clockwise seen from above. The usual way, and that of the board, is counterclockwise | Stops release | #678     |
| Sources          | One page was named for the chances and for gates, and says nothing about them                       | Stops release | #678     |
| Cut              | The app read out "The front half of the ball of the glass ball"                                     | Can wait      | #678     |
| Cut view         | The glass turned pink, close to the red that means 1. Fixed by a change to all glass                | Can wait      | #678     |

## Not checked

- No physicist or physics teacher has looked at it.
- The medium tier was only read from its file, and the motion was not watched.
- A screen reader, a phone and a real graphics card were not tried.
- The arrow throws a shadow on the glass that can look like a second, faint arrow. It lies in the code that all study models share, and is filed for Environments.
- From behind, the digit 1 is mirrored.

## Later changes
