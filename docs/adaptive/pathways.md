# Pathways in code

`src/engine/pathways.ts` follows section 9 of the [model](model.md#9-pathways-27). It orders paths and explains the order. It never closes one.

## Reading it

| Call                                          | Answer                                                                                                                        |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `suggestPathways(graph, state, cards, time)`  | `suggestions`, best first, each with a `reason`. Or `missing`: what the engine still has to learn, `strengths` or `interests` |
| `explainPathway(graph, state, card, time)`    | The same for one path, also when it is not suggested. Undefined while evidence is missing                                     |
| `planner.towards(state, skills, time, count)` | The next activities toward some skills. Each starts from what the learner is ready for, with safety first                     |
| `planner.hasSkill(id, mastery, time)`         | Whether the learner has a skill                                                                                               |

`cards` are the `pathways` of the content index, so a new file in `content/pathways/` is ranked without any change to the code.

## What the learner decides

The `pathways` record holds, by path id, when its taster was `tried`, a `choice` (`followed` or `dismissed`) and, if the learner wants to say, `why`. No free text is kept. The reason is not used for ranking yet. Save a decision together with a new plan, as `Notes.set` does, so today's plan does not keep work for a path that was turned down.

Record a `chose` event among `pathway` when a learner opens one of several paths, with every path that was on screen, and once per path. `pathLinks` in `src/app/screens/paths/load.ts` does this.

## The screens

`src/app/screens/pathway.ts` and `src/app/screens/paths/`. The design is in [flows](../design/flows.md#12-pathway).

| Address                    | Page                                                                                           |
| -------------------------- | ---------------------------------------------------------------------------------------------- |
| `#pathway`                 | Lab paths, then try-outs up to grade 5 and suggestions from grade 6                            |
| `#pathway=<path>`          | One path: why it fits, a taster, what to work on, real next steps                              |
| `#pathway=path.<lab path>` | One lab path: three labs, the way into their courses, and which kind the learner wants more of |
| `#pathway=every.path`      | All of them, by family                                                                         |
| `#pathway=compare.paths`   | Two side by side                                                                               |
| `#pathway=what.i.like`     | The [interest inventory](interests.md#the-inventory)                                           |

The full list and the pages open without a learner, and also when the engine fails.
