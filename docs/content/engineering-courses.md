# Engineering courses after grade 12

Skills, frameworks, sources and the order of work for epic [#565](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/565). How the courses share one machine is in [Engineering: how the disciplines meet](engineering-convergence.md).

## The subject

Engineering is a subject of its own, `engineering`, with the skills in `content/skills/engineering.json`. The second part of a skill id is its discipline: `core`, `mechanical`, `electrical`, `fluids`, `civil`, `computer`, and `systems` and `capstone` where they meet. Every skill leads back to school skills in math, science, computing or practical work, so a learner who lacks something always has a way to it.

## Order of writing

Courses in one wave do not wait for each other. A course waits for the place it needs.

| Wave | Course                                                                  | Id                             | Place                   | Study model                           |
| ---- | ----------------------------------------------------------------------- | ------------------------------ | ----------------------- | ------------------------------------- |
| 1    | #645 Think like an engineer                                             | `think-like-an-engineer`       | classroom               | none                                  |
| 1    | #646 Drawings, tolerances and models                                    | `drawings-and-tolerances`      | classroom               | shaft in a bearing                    |
| 1    | #647 Statics: forces in balance                                         | `statics`                      | test hall               | roof truss                            |
| 1    | #648 Strength of materials                                              | `strength-of-materials`        | test hall               | tensile test machine                  |
| 2    | #657 Fluids at rest and in motion                                       | `fluids-at-rest-and-in-motion` | test hall               | venturi meter                         |
| 2    | #653 Circuit analysis                                                   | `circuit-analysis`             | logic and circuit board | none                                  |
| 2    | #665 From gates to a computer                                           | `gates-to-a-computer`          | logic and circuit board | processor board                       |
| 2    | #664 Survey and build                                                   | `survey-and-build`             | field station           | total station                         |
| 2    | #667 Software engineering                                               | `software-engineering`         | classroom               | none                                  |
| 3    | #649 Machines in motion                                                 | `machines-in-motion`           | test hall               | petrol engine or beam engine (exists) |
| 3    | #658 Pipes, pumps and turbines                                          | `pipes-pumps-turbines`         | test hall               | centrifugal pump                      |
| 3    | #655 Motors, generators and power                                       | `motors-generators-power`      | test hall               | induction motor                       |
| 3    | #660 Structures that stand                                              | `structures-that-stand`        | test hall               | truss bridge                          |
| 3    | #666 Embedded systems                                                   | `embedded-systems`             | logic and circuit board | microcontroller board                 |
| 4    | #650 Heat and power                                                     | `heat-and-power`               | test hall               | shell and tube heat exchanger         |
| 4    | #656 Signals and control                                                | `signals-and-control`          | test hall               | none                                  |
| 4    | #661 Ground and foundations                                             | `ground-and-foundations`       | test hall               | earth dam                             |
| 4    | #652 Design it so it can be made                                        | `design-for-making`            | classroom               | machined, cast and printed part       |
| 5    | #654 Electronics: from sand to switch                                   | `electronics`                  | logic and circuit board | transistor in section                 |
| 5    | #659 Air, lift and drag                                                 | `air-lift-and-drag`            | test hall               | wing section                          |
| 5    | #663 Water and roads                                                    | `water-and-roads`              | classroom               | water treatment plant                 |
| 5    | #668 Networks and industrial control                                    | `industrial-networks`          | control room            | none                                  |
| 5    | #651 Design a machine                                                   | `design-a-machine`             | classroom               | two-stage gearbox                     |
| 6    | #669 Systems engineering: make the parts work together                  | `systems-engineering`          | classroom               | none                                  |
| 7    | #672 Capstone: design, run and test a pumped-storage hydropower station | `pumped-storage-station`       | the station             | whole station                         |

The test hall is #643, the logic and circuit board #644, the field station #588, the control room #612 and the station #670.

## What the skills answer

- **ABET**: the student outcomes 1 to 7 of the Engineering Accreditation Commission, cited in the skills as `EAC.3.1` to `EAC.3.7` ([code list](../../content/standards/abet.json)). ABET accredits college programs. This app is not one, and no course may suggest it.
- **Fundamentals of Engineering exam (NCEES)**: the knowledge areas of the exam specifications in force since July 2020, by number only. NCEES allows no reuse, so this page points to the areas and copies nothing. In a course, say at most "covers topics also found in the FE exam". M is [Mechanical](https://ncees.org/wp-content/uploads/FE-Mechanical-CBT-specs.pdf), E is [Electrical and Computer](https://ncees.org/wp-content/uploads/2022/09/FE-Electrical-and-Computer-CBT-specs.pdf), C is [Civil](https://ncees.org/wp-content/uploads/2022/09/FE-Civil-CBT-specs-1.pdf).
- **O\*NET**: the codes of occupations that use the skills. Check code and title on [O\*NET OnLine](https://www.onetonline.org/) when a course cites one.

| Course | Skills                                                                                       | ABET outcomes | FE areas         | O\*NET                 |
| ------ | -------------------------------------------------------------------------------------------- | ------------- | ---------------- | ---------------------- |
| #645   | `core.requirements`, `core.estimates`, `core.ethics`                                         | 1, 2, 4       | M3, M4; C2, C3   | 17-2199.00             |
| #646   | `core.views-dimensions`, `core.fits-tolerances`, `core.model-to-part`                        | 2, 3          | M14              | 17-3013.00             |
| #647   | `core.free-body`, `core.moments-supports`, `core.trusses`                                    | 1             | M6; C4           | 17-2141.00, 17-2051.00 |
| #648   | `core.stress-strain`, `core.bending-twisting`, `core.failure-modes`                          | 1, 2, 6       | M8, M9; C6, C7   | 17-2131.00             |
| #649   | `mechanical.linkages-cams`, `mechanical.machine-forces`, `mechanical.vibration-balance`      | 1, 6          | M7; C5           | 17-2141.00             |
| #650   | `mechanical.heat-cycles`, `mechanical.heat-exchangers`, `mechanical.refrigeration`           | 1, 2          | M11, M12         | 17-2141.00             |
| #651   | `mechanical.shafts-bearings-gears`, `mechanical.joints-fasteners`, `mechanical.fatigue-life` | 1, 2          | M14, M8          | 17-2141.00             |
| #652   | `mechanical.processes`, `mechanical.cost-tolerance`, `mechanical.quality`                    | 2, 6          | M9, M14          | 17-2112.00, 17-2112.03 |
| #653   | `electrical.dc-circuits`, `electrical.ac-phasors`, `electrical.power-resonance`              | 1, 6          | E6, E7           | 17-2071.00             |
| #654   | `electrical.semiconductors`, `electrical.amplifiers`, `electrical.chip-making`               | 1, 6          | E5, E9           | 17-2072.00             |
| #655   | `electrical.transformers`, `electrical.motors-generators`, `electrical.three-phase`          | 1, 6          | E10; M5          | 17-2071.00             |
| #656   | `electrical.feedback`, `electrical.tune-controller`, `electrical.sampling`                   | 1, 2, 6       | E8, E12; M13     | 17-2072.00, 17-3024.00 |
| #657   | `fluids.pressure-buoyancy`, `fluids.flow-energy`, `fluids.flow-regimes`                      | 1, 6          | M10; C8          | 17-2141.00             |
| #658   | `fluids.pipe-losses`, `fluids.pump-curves`, `fluids.turbines-cavitation`                     | 1, 2          | M10; C10         | 17-2141.00, 17-2051.02 |
| #659   | `fluids.flow-around-bodies`, `fluids.lift-stall`, `fluids.model-testing`                     | 1, 6          | M10              | 17-2011.00             |
| #660   | `civil.load-paths`, `civil.beams-columns`, `civil.bridges-codes`                             | 1, 2          | C11              | 17-2051.00             |
| #661   | `civil.soil`, `civil.groundwater`, `civil.foundations-dams`                                  | 1, 2          | C12              | 17-2151.00, 17-2051.00 |
| #663   | `civil.runoff`, `civil.water-treatment`, `civil.roads-traffic`                               | 1, 2          | C10, C13         | 17-2051.02, 17-2051.01 |
| #664   | `civil.levels-angles`, `civil.setting-out`, `civil.schedule-cost-safety`                     | 3, 5, 6       | C9, C14          | 17-1022.00, 11-9021.00 |
| #665   | `computer.logic-numbers`, `computer.memory-state`, `computer.processor`                      | 1             | E15, E16         | 17-2061.00             |
| #666   | `computer.pins-timers`, `computer.sensors-loads`, `computer.real-time`                       | 1, 2, 6       | E15, E16, E17    | 17-2061.00             |
| #667   | `computer.software-design`, `computer.testing-review`, `computer.reliability-security`       | 2, 6          | E17, E3          | 15-1252.00             |
| #668   | `computer.machine-networks`, `computer.plant-supervision`, `computer.plant-security`         | 1, 2, 4       | E14, E13         | 15-1212.00, 17-3024.00 |
| #669   | `systems.flow-down`, `systems.interfaces`, `systems.reliability-risk`                        | 1, 2, 4, 5    | M3, M4; C3, C14  | 17-2199.00             |
| #672   | `capstone.dam-pipe`, `capstone.machine-grid`, `capstone.control-protect`                     | 2, 6          | All of the above | 17-2199.00             |

The skills leave out the `engineering.` in front.

## Sources

**May be reused, with credit** (public domain or CC BY): works of US agencies such as NIST, NASA, OSHA, the Department of Energy, the Bureau of Reclamation, the Army Corps of Engineers, USGS, EPA and the Federal Highway Administration, and O\*NET. Check each page for pictures that belong to others.

**May be read to check a fact, never copied**: OpenStax, whose pages say CC BY-NC-SA 4.0, LibreTexts and other open textbooks with NC, ND or SA in their license, university course pages, NCEES and ABET pages, and the standards of ASME, ASTM, ISO, IEEE, IEC and ACI.

- Write every explanation, drawing and problem yourself. Formulas and measured facts are free to use, and still need a source.
- Material properties and code limits come from a source on the page where they are used, never from memory.
- State metric units first and add US units where a US workplace uses them.
- Say in the first lesson of each course: the app prepares for study and exams. It does not license an engineer.

## Placement

There is no placement bank for engineering yet. Options, ranked:

1. **Chosen: none for now.** The checks in math and science already lead to the first engineering skills, because those build on them.
2. A bank of its own. The check would hold only questions above grade 12, so a learner in grade 5 who opened it would meet nothing they can answer.
3. Engineering questions in the science bank. An item measures a skill of its own subject, so the result would not count.
