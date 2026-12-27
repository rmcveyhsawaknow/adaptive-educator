# Strengths and behavior in code

`src/engine/strengths.ts` and `src/engine/behavior.ts` follow section 5 of the [model](model.md#5-strengths-23). The dashboard (#19), the planner (#25) and pathways (#27) read them.

## Strengths

```ts
const strengths = rankStrengths(graph, mastery, start.grade)
```

It returns all eight dimensions, highest score first, worked out from the saved mastery records. Nothing else has to be stored.

| Field | Meaning |
| --- | --- |
| `dimension` | One of the eight |
| `score` | Logits above the learner's own average |
| `uncertainty` | Standard deviation of the score. Draw it, and never show a score without it |
| `confidence` | Chance that it is above the learner's own average |
| `status` | `strength`, `unsure` or `growing`. Only call something a strength when it says so |
| `skills` | Up to three skill ids with the most evidence for the score, for "why?" |

Rules for screens and plans:

- Leave out the dimensions in the `dismissedStrengths` record. The learner said they do not fit.
- `unsure` is not a low score. Say that the app does not know yet, and offer something to try.
- `strengthHistory` holds the scores of each week, for growth over time.
- `resetStrengths(state)` returns the changes for "Reset my strengths" (P11 in the [privacy baseline](../privacy.md)). Save them with `store.saveEngine`, after any answers still being saved, because it writes every mastery row.

## Behavior

```ts
const { persistence, pace, hintUse, hintSuccess, modality, handsOnLead } = describeBehavior(record)
```

`record` is the saved `behavior` record. A signal is missing until 20 events support it, and again after a long break. Describe these, never rank them.

| Field | Meaning |
| --- | --- |
| `persistence` | Share of misses tried again and activities finished |
| `pace` | Typical seconds for a right answer |
| `hintUse`, `hintSuccess` | Hints per item, and the share that was right after one |
| `modality` | The form that clearly worked better so far. Offer it first and keep the others available. Do not call it a learning style |
| `handsOnLead` | Above zero when hands-on work goes better than book work |
