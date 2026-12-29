# Fields, industries, need and examples

A **field** is something to study, such as chemistry. An **industry** is where people work, such as energy. A **need record** is one number about how many people work somewhere or will be needed. An **example** is a question from an industry that a learner tries inside a course. The plan is epic #562, and the research behind it is `docs/research/fields-and-workforce.md`.

The formats are defined in [`src/schema/fields.ts`](../../src/schema/fields.ts). `npm run content:check` checks every file. It also lists codes in need files that no field or industry uses, because a mistyped code finds nothing. Text here is plain, without Markdown, unless the table says so.

## How they are joined

```
course, pathway  <--courses, pathways--  field  --industries-->  industry  <--industry--  example in a course
                                           |  jobs (SOC)            |  jobs (SOC), naics
                                           +------ need numbers find both by these codes ------+
```

Write a link in one place only. The app finds the way back: a course card in `index.json` names its fields. The links to courses are outside the course folder, because a change there would ask for a new review of the course.

Whoever writes a course names its fields in a file of its own, `content/fields/courses/<course-id>.json`. Two teams then never change the same file:

```json
{
  "$schema": "../../../src/schema/json/course-fields.schema.json",
  "id": "the-power-grid",
  "fields": ["energy", "electrical-engineering"]
}
```

Older courses are listed under `courses` in the fields. Both ways read the same, and one is enough. Do not add to those lists. Whoever writes a pathway adds its id to `pathways` of the fields it belongs to.

The app reads all fields, industries and numbers from one file, `content/fields.json`, which the build makes.

## Field and industry

`content/fields/<id>.json` and `content/industries/<id>.json`.

| Field | Meaning |
| --- | --- |
| `id`, `title`, `summary` | Plain words, reading grade 6. Say what people do, for any kind of person |
| `group` | Where its tile stands on the page: `science`, `health`, `build` (Build and power), `computing`, `land` (Food, land and sea), `people` (People and money) or `arts` (Arts and ideas) |
| `icon` | One of the icons in the list of the schema. The title always stands beside it, so two fields may share one |
| `jobs` | `{ "code": "17-2051", "title": "Civil Engineers", "level": "professional" }`. `level` is `technician`, `professional` or `researcher`. The code is the six-digit SOC code, without the `.00` of O*NET |
| `days` | One typical working day for each level that has a job, and for no other |
| `industries` | Fields only. Industries it leads to, the main one first |
| `courses`, `pathways` | Fields only. Ids of the pathways and older courses that belong to it. A new course has [a file of its own](#how-they-are-joined) |
| `naics` | Industries only. NAICS codes such as `"3254"`, or a range such as `"31-33"` |

At least two fields have to lead to every industry.

## Need

`content/need/<id>.json` holds `sources`, and any of `tables`, `records` and `drivers`. Put numbers together that are refreshed together, such as all of one yearly release. A source is written as in a course.

### Tables

For an official projection with many occupations or industries:

```json
{
  "id": "occupations-2025-2035",
  "about": "occupation",
  "place": "us",
  "from": 2025,
  "to": 2035,
  "payYear": 2025,
  "sources": ["bls-projections"],
  "rows": [
    {
      "code": "49-9051",
      "name": "Line workers",
      "employed": 120000,
      "projected": 127800,
      "changePercent": 6.5,
      "openings": 10700,
      "pay": 92560,
      "education": "high-school"
    }
  ]
}
```

These numbers are made up. `about` is `occupation` (SOC codes) or `naics`. A row needs one number and may leave out the rest. People are full numbers: `120000`, not 120 thousand, and rounded to hundreds as offices publish them. `openings` are a year, `pay` is the median a year. The check compares `changePercent` with the two counts. A fall is a negative `changePercent`. `payExactness` is `at-least` where the office caps the highest pay. A row from another page than the rest names its own `sources`. `note` says what a reader has to know. The build turns each number into a record as below.

### Records

For a single number, such as one about the whole world or from a survey:

```json
{
  "id": "civil-engineers-change",
  "name": "Civil engineers",
  "about": { "occupation": "17-2051" },
  "measure": "change-percent",
  "value": 5,
  "place": "us",
  "when": { "from": 2024, "to": 2034 },
  "kind": "projection",
  "sources": ["bls-engineering"]
}
```

| Field | Meaning |
| --- | --- |
| `id` | Used once for a record in all need files |
| `name` | What or who is counted, as a reader sees it |
| `about` | Exactly one of `occupation` (SOC), `naics`, `field`, `industry` or `group`. Use a code when one fits. `field` and `industry` are for numbers without a code, such as quantum computing. `group` is a total that is none of these, such as `all-work` or `stem` |
| `measure` | `employed`, `change-percent`, `change-count`, `openings` (a year), `hires` (over the whole period), `pay` (median a year in US dollars), `shortfall`, `needed` (by that year, also in place of those who leave), `share-percent`, or `education` |
| `value` | The full number: `368900`, not 368.9 thousand. For `education`: `none`, `high-school`, `some-college`, `certificate`, `associate`, `bachelor`, `master` or `doctorate` |
| `exactness` | Optional: `about`, `at-least`, `more-than`, `less-than` or `up-to`, when the source says so |
| `place` | `us` or `world`. For a part of the world, write `world` and name the part in `name` |
| `when` | `{ "year": 2025 }`, or `{ "from": 2025, "to": 2035 }`. A change and hires always have a period, `employed` and `pay` always one year |
| `kind` | `count`, `projection`, `estimate`, `survey`, `industry-study` or `scenario`. The app shows it, so an employer survey never looks like a count |
| `sources`, `note` | At least one source. `note` is what a reader has to know to read the number right |

### Drivers

A driver is a reason why the need moves beyond the official ten years. It has a `title`, a `body`, a `direction` (`rising`, `steady`, `falling`, `unknown`), a `place`, the `fields` or `industries` it moves, `sources`, and optionally `until`, the year its source looks ahead to. A driver that ends within the ten years is still shown, but it sets no direction for later. It has no number, because nobody counts jobs that far ahead.

## People

`people` in `course.json` names one to three people who use what the course teaches. Learners up to grade 5 get them in place of an example, because comparing two methods is too much for them. The page of the course shows them under "Where people use this" and reads them aloud. From grade 3 the industry is a link.

```json
"people": [{ "industry": "food-beverage", "who": "A baker", "does": "Counts eggs in tens to fill the boxes." }]
```

`who` has up to 40 characters, and `does` is one sentence with up to 140. Say what the person does with the skills of this course, in words a learner of that grade reads. No pay, no need and no "you could become". Vary who does the work, and do not name a real person or company. Like every change to a course, it asks for a review of the new part.

## Example

`content/courses/<course>/examples/<id>.json`. An example stands beside the units. A course is complete without it, and it does not count toward progress. It is part of the course for its [review](../quality/content-review.md), so adding one to a reviewed course asks for a review of the example.

| Field | Meaning |
| --- | --- |
| `title` | The question somebody at work has |
| `industry`, `skills` | An industry, and skills of the course that the example uses |
| `scenario` | Markdown. Who asks, and why it matters to them |
| `input` | `ask` is what the learner changes. `options` are 3 to 9 settings in order, each with a `label`, the `result` of the course's method, the number for the `familiar` way, and `says`, what this shows in words. A number may be below 0. The bars then start at a line that marks 0 |
| `outcome` | What both numbers count: `name`, and optionally `unit` (`$` and `%` are written the usual way) and which is `better`, `more` or `less` |
| `method`, `familiar` | The way this course teaches, and what people do without it. Each has a `name` and an `about` |
| `leavesOut` | 1 to 5 things a real case has and this does not |
| `numbers` | `made-up` or `measured`. The app says when they are made up. Measured numbers need `sources` from the course |

Every option carries its results, so there are no formulas in the file and a reviewer can check each number by reading.
