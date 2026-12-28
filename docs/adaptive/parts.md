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
