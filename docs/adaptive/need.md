# Need for people in code

`src/engine/need.ts` follows section 13 of the [model](model.md#13-need-for-people-571). It reads the numbers of the content and knows nothing about the learner.

## Reading it

```ts
const model = new NeedModel(await content.fields(), new Date().getFullYear())
model.field('civil-engineering', 'us') // or model.industry('energy', 'world')
```

Make one model and keep it. It is undefined for an id that does not exist.

| Part | What it is | Where the page uses it |
| --- | --- | --- |
| `now` | People who work in it | Now |
| `growth.percent`, `growth.allWork`, `growth.pace` | Its growth, that of all jobs over the same years, and the word. `PACE_LABELS` has the words | 10 years |
| `openings` | A year, over the same years | 10 years, beside growth |
| `later.direction`, `later.drivers`, `later.early` | A direction, its reasons, and reasons that end within the projected years and so set no direction. `DIRECTION_LABELS` has the words | Later |
| `jobs` | Each job with its level, people, growth, openings, pay and usual education | Three ways to work in it |
| `more` | Other numbers, such as people missing or to be hired, estimates for a later year and past growth | Under the need card |
| `confidence` | How sure it is, as a whole. `CONFIDENCE_LABELS` has the words | The label |
| `small` | So few people that growth in percent says little | A note beside growth |

A part that nobody has published is left out. Say "No figure" then, never zero.

Every number is a `Figure`. Show its `when` and its `sources` (keys of `sources` in the field list), and its `kind`, which can differ from number to number. `exactness` goes before the value: "at least 400,000". `sum` means that the app added published numbers up, so say that. `notes` are what a reader has to know.

## For content authors

- The figure for all jobs is a record with `"about": { "group": "all-work" }` and the measure `change-percent`, for the same place and years as the table. Without it no field is called faster or slower.
- A row needs `employed`, `projected` and `changePercent` for the growth of a field with several jobs.
- Name drivers for the place they are about. A driver for the world is not shown for the US.
