# Lab paths and choices in code

Section 17 of the [model](model.md#17-lab-paths-and-what-a-choice-means-1514) explains the rules, how answers combine and what was weighed. This page is for someone who builds a screen with them.

## Picking lab paths

`LabGuide` in `src/engine/labs.ts` has two calls. `cards` are the `labPaths` of the content index.

| Call                 | Answer                                                |
| -------------------- | ----------------------------------------------------- |
| `guide.paths(cards)` | Up to six lab paths, each with a stop for every route |
| `guide.path(card)`   | One of them, also when it is far above the learner    |

A stop is the lab of one route: whether it was `tried` and `passed`, the `pathway` that goes on from it, the `lesson` of its course that explains it best, and `first`, the safety activity to do before it. Show `first` ahead of the lab.

## Saving an answer

`chooseRoute(planner, state, labPath, answer, time)` in `src/engine/learn.ts` gives the changes to save, with a plan that fits them. `undefined` as the answer takes it back. The answers are the `routes` record, by lab path.

`leansOf(records.routes, time)` in `src/engine/routes.ts` reads them as a lean toward each route. Never show the numbers. `routeCounts` says how often each answer was given, which is what a learner understands.

## Saying what a choice means

`outlook(planner, state, change, time)` in `src/engine/outlook.ts` compares the next ten activities with and without a change to the records. It works for any choice: pass the `records` that `chooseRoute` or `chooseField` returns, or `{ pathways }` with the new note.

| Field   | Meaning                                                                                  |
| ------- | ---------------------------------------------------------------------------------------- |
| `steps` | How many activities were compared                                                        |
| `today` | Whether some of today's open work changes                                                |
| `added` | The activities that are only there with the choice. Those it brings in itself come first |

Every choice of a path needs this confirmation before it is saved. It takes two plans, which is about a tenth of a second on a computer, so work it out when the learner presses a choice and not for each choice on the page.

Screens do not write this text themselves. `confirmChoice` in `src/app/screens/paths/meaning.ts` shows the confirmation for a change of the records, and `lab-paths.ts` beside it has the pages of the lab paths.
