# A test across disciplines, in code

`src/engine/parts.ts` follows section 15 of the [model](model.md#15-a-test-across-disciplines-671). The engineering capstone (#672) will use it. Any assessment with `parts` does, so nothing in the code is about engineering.

| Call | Answer |
| --- | --- |
| `scoreParts(parts, answers)` | For each part: points, share, whether its floor is reached, and the skills to `review` |
| `toStrengthen(results)` | The parts below their floor, the weakest first |
| `partsSummary(results)` | One or two sentences for the top of the result |

`AssessmentSession` calls the first one when the assessment has `parts`. `result.parts` then holds the results, and `result.passed` needs every floor. `src/app/assessment/parts-view.ts` draws them.

## For authors

```json
{
  "passScore": 0.7,
  "delivery": { "mode": "fixed" },
  "parts": [
    { "id": "civil", "title": "Civil", "domains": ["engineering.civil"], "floor": 0.6 },
    { "id": "fluids", "title": "Fluids", "domains": ["engineering.fluids"], "floor": 0.6 }
  ]
}
```

- Name in `skills` every discipline a task really needs. A task that needs one counts for that part. A task that needs two counts for the whole test only.
- Give each part about 8 points of its own, spread over several tasks. The content check asks for at least 4, and that one miss does not decide.
- Tasks in several steps tell more than ones that are only right or wrong.
- A skill that is in no part, such as one about the whole system, counts only for the whole.
- A floor cannot be above the pass score.

## A floor for each skill

A check with several skills can be passed with every question on one of them wrong. To prevent that, give each skill a part of its own. `domains` takes the whole id of a skill too:

```json
"parts": [
  { "id": "tens-ones", "title": "Tens and ones", "domains": ["math.place-value.tens-ones"], "floor": 0.25 },
  { "id": "add-sub-100", "title": "Sums to 100", "domains": ["math.place-value.add-sub-100"], "floor": 0.25 }
]
```

- **3 points are enough** when the floor asks for one of them at most, so 0.33 or less. Above that, a part needs 4.
- **Use 0.25 for three questions of one point.** Then one right answer is enough, also with a hint that costs a quarter. With 4 or 5 points, use 0.15 for the same. A higher floor fails too many children by chance: with six skills of 3 questions each, a child who gets 8 of 10 right misses a floor of two right answers on some skill in about half of all tries, and a floor of one in about 1 of 20.
- One right answer can be a guess, so a floor is a safety net and no proof of the skill. The estimates of the plan look at each skill by itself.
- Write each `title` as words for the learner's age. The result says "Practice more: Tens and ones. Then try again."
- `npm run content:lint` names the skills that a learner can get all wrong and still pass.

Learners up to grade 5 see this result without percent (`partsResultInWords`). It names the two weakest skills to practice, also when the learner passed.
