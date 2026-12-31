# Labs to do next, in code

`src/engine/labs.ts` follows section 16 of the [model](model.md#16-labs-what-next-and-the-way-back-1400). It orders and explains. Every lab stays open.

```ts
const guide = new LabGuide(graph, catalog, planner, state, Date.now(), tries)
```

`tries` says how each lab went so far, by "course.lab": when it was last finished, and whether it was ever passed. `labTries()` in `src/app/screens/dashboard/work.ts` reads it from what is already saved.

| Call | Answer |
| --- | --- |
| `guide.start()` | Labs to open now, for the Labs page, and `guide.start(count)` for Today |
| `guide.next(key)` | Labs after one that was passed |
| `guide.wayBack(key)` | `steps` before the next try, in order, and how many are `done`. No steps means: try again |
| `guide.unfinished()` | Labs that were tried and never passed, the latest first |
| `offeredBeside(course, shown)` | What to record as `offered` when a learner picks a lab from a long list |

Each step has a `reason`, a full sentence for the learner. Show it, and never a score or a word for a weak skill.

Without a learner, start from the grade of the lab they chose, as `src/app/screens/labs/after.ts` does.

`tests/content/lab-ways.test.ts` checks the rules over all published courses: new learners of six grades get three labs that are safe and in reach, and every lab has a way back.
