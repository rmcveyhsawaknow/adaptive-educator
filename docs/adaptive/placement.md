# Placement in code

`src/engine/placement.ts` follows section 3 of the [model](model.md#3-placement-21). It has no UI, storage or renderer imports. The assessment runtime shows the items and keeps the session.

## Running one

Build an `Assessment` from the item bank of one subject and give it `PLACEMENT_DELIVERY`. Then pass the chooser to the session:

```ts
const choose = createPlacementChooser({ graph, state, activity: assessment.id, guessOf: guessChance })
new AssessmentSession({ assessment, choose, state: saved, record })
```

- `state` is the learner's saved mastery and records, read just before the session starts or is carried on. Make a new chooser for every session.
- Leave `course` out, so the events are marked as placement.
- Keep the assessment id the same between a break and carrying on. The engine finds the unfinished run by it.
- Put the items of every grade in it, not only those near the learner's grade. A learner in grade 8 may work at grade 3 level.
- An item measures its first skill. It is left out while that skill is not in the graph.
- Mark an answer as read aloud when the prompt was narrated or needs no reading. Otherwise answers of a learner who finds reading hard may not count.
- Place reading first.

`offerBreak(grade, answered)` says when to offer a break. Pause the session during it.

`createLearn` follows the saved events. When the session is complete, it stores the result in the `placement` record and starts every skill of the subject from it. Leaving half-way changes no estimate.

## Showing the result

`reportPlacement(graph, state, subject, name)` returns the grade range, what the learner can do, what comes next, how sure it is, and `text`, whole sentences that say the same. For example:

> You can most likely do this already: Add fractions with the same denominator; Compare two fractions.
> In math, work at grade 3 to grade 5 level fits you now.
> Good next steps: Add fractions with different denominators.
> Your 11 answers point to the same level, so this is a good place to start.
> You can take this check again at any time.

It reports the moment of placement. For what the learner knows today, read [mastery](mastery.md).
