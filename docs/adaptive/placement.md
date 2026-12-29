# Placement in code

`src/engine/placement.ts` follows section 3 of the [model](model.md#3-placement-21). It has no UI, storage or renderer imports. The assessment runtime shows the items and keeps the session.

## In the app

`src/app/placement.ts` joins the banks of one subject into an `Assessment`, and `src/app/screens/placement.ts` runs it. A bank takes part when its id starts with `placement-`. The content index lists them under `placements`, and `catalogOf` tells the planner which subjects have a check.

What is read aloud: everything, except items that measure decoding or fluency (for decoding before grade 3 the direction is read, without the words to read, and the answer does not count as read aloud), and in the reading check every item of a skill from grade 3 up. For spelling, and for reading items that say "Look at", only the prompt is read. Someone who listens to a passage has not shown that they can read it, and the result of the reading check decides which answers in other subjects count.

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
- Items after grade 12 go in a bank `placement-<subject>-college-career`. They join the check of the subject, and only learners with strong answers meet them.
- An item measures its first skill. It is left out while that skill is not in the graph.
- Read every prompt aloud, except when reading is what is measured, and mark its answer as read aloud. Do the same when a prompt needs no reading. Otherwise answers of a learner who finds reading hard may not count, and after five of those the placement stops.
- Place reading first.

`offerBreak(grade, answered)` says when to offer a break. Pause the session during it.

`createLearn` follows the saved events. When the session is complete, it stores the result in the `placement` record and starts every skill of the subject from it. Leaving half-way changes no estimate.

## Showing the result

`reportPlacement(graph, state, subject, name)` returns the grade range, what the learner can do, what comes next, how sure it is, and `text`, whole sentences that say the same. For example:

> You can most likely do this already: Compare two fractions; Read a number line.
> In math, your answers are typical for grade 4 to grade 6.
> Good places to start: Add fractions with the same denominator.
> We have a good idea of your level.
> You can take this check again at any time.

It is undefined before the first result, and also when fewer than four answers of a finished placement could be counted. Then say that the check could not tell, and offer it again read aloud.

It reports the moment of placement. For what the learner knows today, read [mastery](mastery.md).

## Known limit

Events carry the assessment id, not the session. If one learner runs the same placement in two tabs at once, the answers mix and the result is wrong. Taking it again repairs it.
