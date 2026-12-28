# Fields and industries that fit, in code

`src/engine/fit.ts` follows section 14 of the [model](model.md#14-fields-and-industries-that-fit-573). It orders and explains. Every field and industry stays on the page.

## Reading it

```ts
const profiles = fieldProfiles(graph, fieldList, index) // once, index is the content index
suggestFields(graph, state, profiles, time, { needOf })
```

| Call | Answer |
| --- | --- |
| `suggestFields(…, { kind, needOf })` | `fits` in the order to show: the learner's choices, then the best. `missing` says what the engine still has to learn. `audience` is `grown-up` below grade 6: do not show the suggestions to the learner then |
| `explainField(graph, state, profiles, id, time)` | The same for one, also when it is not named. Undefined while evidence is missing |
| `fieldProgress(profile, hasSkill)` | `secure` and `all`: how many of its skills the learner has. Use `planner.hasSkill` |

`kind` is `field` unless you ask for `industry`. The id of an industry has "industry." in front (`industryKey`), because a field and an industry can share a name. `needOf` gives the [need](need.md) for a profile. Leave it out where no figures are loaded.

## Showing it

- Mark a field with "Fits you" when `fits` is true. Show nothing in its place when it is not.
- `reason` is a full sentence. `strengths`, `likes` and `skills` are the parts behind it. `skills` are the ones the learner does best in this field.
- `need` is a sentence of its own, only there when need moved the field up. Place it beside need, never inside the reason.
- `match` is only for ordering. Never show it, also not as a bar or a percentage.
- Progress has no goal and no comparison with others.

## What the learner decides

`records.fields` holds a `choice` for a field or industry: `followed` or `dismissed`. Without one it is open like any other. The learner can take it back at any time.

```ts
store.changeEngine(learner, (state) => chooseField(planner, state, id, 'followed', Date.now()))
```

`chooseField` returns the choice together with a plan that fits it, so today keeps nothing that rests on an old choice. Pass `undefined` to open it again. It saves nothing itself: call it without saving to show what would change, and compare the item ids of the two plans. When today has no plan yet, there is none in the result.

What is open today stays when it still makes sense, so a choice mostly changes the days after. To show where the way starts, use `planner.towards(state, profile.skills, time, 3)`. Items chosen for a field have its id in `field`.

## For content authors

The order of `industries` in a field matters. The first two are the industries it mainly leads to, and the profile of an industry comes from such fields. An industry that no field names that early uses the ones that name it soonest.

A field takes its profile from the pathways that name it. Without one it uses its courses, so a field with neither never fits anyone. The weights of a course's skills then decide, which is less exact than a pathway.
