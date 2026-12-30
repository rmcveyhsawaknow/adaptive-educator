# The plan in code

`src/engine/plan.ts` follows section 7 of the [model](model.md#7-the-plan-25). It has no UI, storage or renderer imports.

## The catalog

The engine knows what the app offers through a `Catalog` (`src/engine/catalog.ts`). Build it once from the published content and pass it to the event log and the planner:

```ts
const catalog = { subjects, courses }
const log = new EventLog(store, async () => createLearn(graph, catalog))
const planner = new Planner(graph, catalog)
```

- `subjects` run in the order they should be checked, so reading comes first. `name` is the subject inside a sentence, such as "math". `placement` names its placement assessment and how long it takes. Until its result is saved, core work in that subject stays within two grades of the learner's grade, so give it only when the learner can take it.
- `courses` are the published ones. `trade` is true for courses in the `trade` environment. `activities` keep the order of the course, and `skills` start with the main one. A lesson is planned for its other skills only when the learner is ready for its main skill.
- `fields` are the fields of study and industries, from `fieldProfiles` ([fit.md](fit.md)). Without them a chosen field does not lead the plan.
- Leave a course out when it cannot run on this device.
- Name every tool skill an activity uses in its `skills`. The plan holds an activity back until the learner has shown the safety skills beneath all of them. A trade with tool work therefore needs a lesson or lab with at least 4 answers or steps for each of those safety skills. Do not make a tool lesson the only way to learn a baseline skill.

## When it is made

The event log makes a new plan after every session, in the same step as the save. The first one comes when the first placement ends. In these cases the app makes it, and saves the result with `saveEngine`:

| When | Call |
| --- | --- |
| The learner skips placement, or opens the app on a new day (`plan.day` is not today) | `makePlan(planner, state, now)` |
| The learner says how much time there is today | `makePlan(planner, state, now, { minutes: 45 })` |
| The day is done and the learner wants one more | `makePlan(planner, state, now, { more: true })` |
| The learner swaps an item | `makePlan(planner, state, now, { swap: [item.id] })` |
| The learner chooses a field or industry, or takes that back | `chooseField(planner, state, id, 'followed', now)`. Its result has the choice and the plan |
| A saved plan cannot be used | `makePlan` with a state without `plan` |

`start.minutes` in the learner's records is the usual time a day. Always save `start.grade`, also for adults. Without it, every baseline skill from kindergarten up is required.

Record a finished lesson, lab or assessment with a `completed` event that has its `course` and `activity`. That ticks the item off, also when the learner did it on another day or outside the plan.

## Showing it

`plan.items` is in order. Each item has a `day` (`dayOf(time)` in `mastery.ts` gives the same number for any time), a `kind`, a `reason` in a whole sentence, `minutes` and `done`.

| `kind` | Label from grade 6 | What it is |
| --- | --- | --- |
| `check` | None | A placement for `subject` |
| `baseline` | Core | Required for the learner's grade |
| `stretch` | Stretch | Harder work in a strength |
| `exploration` | Try | Something new. The item is the suggestion, and `offer` has up to three to pick from |

When the learner opens the offer and picks, record a `chose` event among `course` with the courses of the offer. If they start the suggestion without seeing the others, record nothing.

To say what changed, compare the item ids of the old and new plan. To put it back, save `planner.restore(state, oldPlan)`, which keeps what was finished since.

`planner.secured(state, now)` is the share of the required baseline that is secure, from 0 to 1.
