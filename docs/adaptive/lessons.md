# Lessons that adapt

`src/engine/coach.ts` follows section 8 of the [model](model.md#8-within-a-session-26). It has no UI, storage or renderer imports. The lesson player uses it for quick checks.

## What a learner sees

A question takes two tries. After the second miss it is explained, and other ways into the idea are offered. Misses are counted across questions:

| Misses in a row | On the same question, if a try is left | On the next question |
| --- | --- | --- |
| 1 | A Hint button | Nothing changes |
| 2 | The app opens a hint | Easier, if there is an easier item, with a hint open |
| 3 | A worked example is offered | The same |
| 4 | "Go back a step" leads to a lesson on a prerequisite, starting from the one the learner is least sure of | On a prerequisite, if the author wrote one |

After four right first tries in a row without hints, questions get harder. A learner who rarely tries again after a miss gets help one miss sooner.

## Writing quick checks

Give a `check` step two or more `others`, beside its `item`:

```json
{
  "id": "quick-check",
  "type": "check",
  "item": { "id": "one-of-eight", "difficulty": -1.8 },
  "others": [
    { "id": "one-of-two", "difficulty": -2.6 },
    { "id": "one-of-twelve", "difficulty": -1.0 }
  ]
}
```

(Items are shortened here.)

- One easier and one harder, about 0.8 apart. In the [simulation](model.md#11-what-the-simulation-showed) that kept learners in the target band far more often than a single item.
- They test the same skill as `item`, and make sense at the same place in the lesson.
- One more on a prerequisite skill helps learners who are stuck. List that skill in the `prerequisites` of the course.
- Write a hint for each. Without one, the app has nothing to open.
- Put a worked `example` in the lesson. Without one, the app falls back to hints.

A check without `others` still works. The app then adapts only the help.

## In code

```ts
const coach = await loadCoach(context, { course, activity, run }) // src/app/engine.ts
coach.choose(item, others) // { item, change, hint }
coach.observe(event) // 'hint', 'example', 'review' or undefined, for an answer that is saved as an event
```

- `LessonSession` calls both. Save `coach.run` with the place in the activity, so misses in a row survive a reload. The question shown is saved too, so a learner who comes back sees the same one.
- The coach keeps its own copy of the estimates and never waits for a save. Events still go to the event log, which makes the lasting change.
- Without the engine, the lesson runs as its author planned it.
- Each change is recorded as an `adapted` event with its `change`, and the `object` it brought in.
