# Adaptive Educator: master plan

This is the plan the backlog was built from. The [issues](https://github.com/rmcveyhsawaknow/adaptive-educator/issues) are the source of truth for work. This document explains how they fit together.

## Goal

A free learning app for all ages that runs in the browser. It starts from common public education, grade school through high school, measures what each learner already knows, and builds a plan for them. While they learn, it keeps gauging and ranking their strengths and leads them toward the path that suits their aptitude, behavior and interests: a trade, a technical field or advanced study.

Schools used to offer shop class, welding and other trades. Most no longer do. This app brings that exposure back, and treats a trade as a first-class destination next to advanced academics.

## Principles

1. **Baseline first, strengths further.** Every learner is guaranteed the fundamentals for their grade band. Where they are strong, they are challenged above grade.
2. **Evidence, not labels.** Strengths are ranked from how the learner actually performs and behaves, with stated confidence. A recommendation never locks a path, and the learner can always choose differently.
3. **Learn in the right place.** Every course has lessons, a lab and an assessment, all set in a virtual environment that matches the content.
4. **Portable and private.** A static site with no server and no accounts. Progress stays on the device and can be exported as a file. Nothing personal is collected, because many learners are children.
5. **Open to everyone.** Works on phones and low-cost laptops, has a full 2D mode when 3D is unavailable, and meets WCAG 2.2 AA.
6. **Content is data.** Courses are validated data files, so content teams and engine teams work in parallel.

## How it follows qbit-learning

| qbit-learning | Adaptive Educator |
| --- | --- |
| Vite, strict TypeScript, three.js, Vitest, Playwright | The same stack |
| Static site on GitHub Pages, published by GitHub Actions from `main` after tests pass, then verified | The same, with `develop` added between feature branches and `main` |
| WebGL scenes with a text and SVG fallback | WebGL environments with a full 2D mode |
| Math and lesson logic kept separate from the renderer | `src/engine` has no renderer or DOM imports |
| Progress saved in the browser, no account | The same, plus profile export and import |
| Feedback through a prefilled GitHub issue form | The same, feeding the improvements team |

## The learner journey

1. **Welcome and profile.** A nickname and avatar, an age band, goals and first interests. The learner chooses a shared classroom or a private study space for book work.
2. **Baseline placement.** A short adaptive assessment per subject finds the starting level. It also samples spatial, mechanical and procedural reasoning that does not depend on reading level.
3. **Learning plan.** A daily and weekly plan with three kinds of activity: baseline (required fundamentals), stretch (harder work in ranked strengths) and exploration (tasters of trades and subjects not yet tried).
4. **Course loop.** Lessons, then a lab, then an assessment, each in the matching environment. Every scored action updates the learner model.
5. **Strengths.** A ranked, explained view of strong points and how they are changing.
6. **Pathways.** Recommendations toward trades, technical fields or advanced study, each with evidence, a taster and next courses. For trades these point to real-world next steps such as apprenticeships and certifications.

## Adaptive engine

All of it runs in the browser in `src/engine`, as pure TypeScript that is tested with simulated learners (#28). The exact models are fixed in the specification issue (#20) before coding.

| Part | What it does | Issue |
| --- | --- | --- |
| Skill graph | Skills with prerequisites, standards codes, a baseline flag and aptitude weights | #14 |
| Event log | Answers, time, hints, retries, choices and lab actions, stored locally | #15 |
| Placement | Adaptive test that picks each next item by information gain and seeds mastery | #21 |
| Mastery | Per-skill estimate updated on every event, with forgetting and spaced review | #22 |
| Aptitude profile | Ranks strengths across dimensions such as verbal, quantitative, spatial, mechanical, procedural, scientific, creative and social, plus behavior signals such as persistence, pace, hint use and preferred modality | #23 |
| Interest | Short inventory based on the public-domain RIASEC model, plus interest inferred from free choices | #24 |
| Planner | Baseline floor plus strength stretch plus exploration, re-planned after each session | #25 |
| In-session adaptation | Holds a target success band, adds scaffolds on struggle, switches modality | #26 |
| Pathway recommender | Matches aptitude and interest to pathway definitions, with evidence and override | #27 |
| Explanations | A reason for every recommendation and a printable report | #29 |

## Virtual environments

One shared three.js renderer hosts every environment. A course declares its kind and the registry (#32) places the learner.

| Course kind | Environment | Issue |
| --- | --- | --- |
| Book work, learner prefers company | Classroom with simulated classmates | #34 |
| Book work, learner prefers quiet | Private study nook the learner can customize | #35 |
| Trades | Workshop and equipment lab with bays for welding, electrical, woodworking and automotive | #36 |
| Science | Science lab with benches and instruments | #37 |
| History and themed content | Data-driven museum with exhibits | #38 |
| History and geography | A stylized historic place, and a globe for travel between locations | #39 |

Labs run on one data-driven framework (#40): goal, materials, steps, hazards and a rubric for accuracy, order, safety and time. Assessments are presented on surfaces inside the scene and can include practical tasks (#41). Every 3D action has a keyboard and action-list equivalent (#33), and every course can be completed in 2D mode (#42).

Classmates in the shared classroom are simulated in the first version, because a static site has no server for live users. Real shared rooms are a research issue with child-safety and hosting questions for the owner (#65).

## Content

Content is planned from US standards and worldwide references. The standards issue (#44) confirms the current version and reuse terms of each source before anything is written. Lessons are original and cite standards by code.

- **US baseline:** Common Core (math and English language arts), NGSS (science), the C3 Framework (social studies), National Geography Standards, CSTA (computing) and National Core Arts.
- **Trades and careers:** the National Career Clusters Framework, with NCCER, AWS SENSE, ASE, NIMS and OSHA outreach topics as references, and open careers data such as O*NET.
- **Worldwide:** ISCED levels, IB, Cambridge, PISA frameworks and CEFR.

Grade bands are K-2, 3-5, 6-8, 9-12 and adult. The pilot (M4) is a vertical slice with one course per environment type:

| Pilot course | Environment | Issue |
| --- | --- | --- |
| Fractions, grades 4-5 | Classroom or study nook | #48 |
| Reading informational text, grades 6-8 | Study space | #49 |
| Electric circuits, middle school | Science lab | #50 |
| Ancient Egypt | Museum and historic site | #51 |
| Maps, coordinates and biomes | Globe and world locations | #52 |
| Measurement and hand tools | Woodshop bench | #53 |
| Introduction to welding | Welding booth | #54 |
| Basic residential wiring | Electrical bench | #55 |

The pilots are linked on purpose. Fractions feeds tape-measure reading in the woodshop, and circuits in science feeds residential wiring. Simulated trades work teaches concepts, procedure and safety. It does not replace supervised hands-on training, and the app says so.

## Milestones

| Milestone | Outcome | Epic |
| --- | --- | --- |
| M0 Foundation | Repository, tooling, CI, Pages publishing and agent rules | #73 |
| M1 Core platform | App shell, local profile, content schema, lesson and assessment runtime | #74 |
| M2 Adaptive engine | Placement, mastery, strengths, plan and pathways | #75 |
| M3 Virtual environments | Engine, six environments, interaction and labs | #76 |
| M4 Pilot content | Standards maps, skill graph, placement bank and eight pilot courses | #77 |
| M5 Pathways and expansion | Authoring pipeline, content waves, capstones | #78 |
| M6 Quality and release | Accessibility, performance, offline edition, review and v0.1 | #79 |
| M7 State alignment | Every course evaluated against the standards and tests of each US state, with a report and an insights page | #344 |
| M8 Study models and realism | The main subject of each course as a realistic model that can be shown whole, transparent or cut open | #479 |
| M9 Fields and industries | A page of fields of study and industries with the learner's progress and the present and future need for people, and industry examples in every course | #562 |
| M10 Sciences and field studies | Chemistry, physics, life science, Earth and space after grade 12, academic and applied | #563 |
| M11 Energy, pharma, ecology and economics | Applied fields, each with a technician course | #564 |
| M12 Engineering | Mechanical, electrical, fluids, civil and computer engineering, joined in one capstone | #565 |
| M13 Quantum computing | From the qubit to hardware, industry and work | #566 |

M1, M2, M3 and the research parts of M4 can run in parallel once M0 is merged. Each issue lists what it depends on and what it unblocks.

The first issues with no dependencies are #7, #8, #12, #20, and after the scaffold merges #6, #13, #28 and #31.

M9 to M13 start from public data on where people are needed. Within M9, the need data (#567), the schema (#569) and the catalog (#568) come first, because the page, the engine and every new course build on them.

## Teams

The plan was produced with Fable 5.2. The issues are worked by Opus 5.6 agents in domain teams. See [agents.md](agents.md) for what each team owns.

| Team | Label | Focus |
| --- | --- | --- |
| Platform | `domain:platform` | Shell, storage, schemas, build and release |
| Adaptive engine | `domain:adaptive` | Learner model, placement, planning, pathways |
| Environments | `domain:environments` | three.js engine, scenes, interaction, labs |
| Design | `domain:design` | Learner journey, design system, art direction |
| Content | `domain:content` | Standards, skill graph, courses, labs, item banks |
| Improvements and quality | `domain:quality` | Accessibility, performance, testing, review, feedback triage |

## Decisions for the owner

Issues labelled [`needs-owner`](https://github.com/rmcveyhsawaknow/adaptive-educator/issues?q=is%3Aissue+is%3Aopen+label%3Aneeds-owner) need a decision or a settings change: licenses (#7), the privacy baseline (#12), the model specification review (#20), Pages and branch protection settings (#3, #4), shared rooms (#65) and release approval (#72).
