# Mastery in code

`src/engine/mastery.ts` follows section 4 of the [model](model.md#4-mastery-22). It has no UI, storage or renderer imports.

## Connecting it

`createLearn(graph, catalog)` in `src/engine/learn.ts` is a `Learn` function. Pass it to the event log, and every counted answer updates mastery, behavior and the strength history in the same step as the count. The log asks for it with the first event, and saves events at once, so none is lost while it downloads:

```ts
const log = new EventLog(store, async () => createLearn(graph, catalog))
```

The [catalog](plan.md#the-catalog) lists what the app offers.

Save `start: { grade }` in the learner's records when a profile is made. Until placement, estimates begin at that grade.

## Reading it

Build a `Mastery` from the saved state. Every question about time takes the time to answer for, in milliseconds.

| Call | Answer |
| --- | --- |
| `state(skill, time)` | `not-started`, `learning`, `proficient`, `mastered` or `needs-review` |
| `isSecure(skill, time)` | The learner has it. Also true when it is due for review, or already known from placement. Use it for the graph's `frontier` |
| `dueForReview(time)` | Skills to review now, least remembered first |
| `reviewAt(skill)` | When recall drops to the review line |
| `confidence(skill, bar, time)` | Chance of being past a bar |
| `get(skill)` | The estimate itself |

## Placement

Placement sets where every skill starts. `createLearn` takes care of it. See [Placement in code](placement.md).
