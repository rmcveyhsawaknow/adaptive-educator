# Facts about each state

What each US state asks for: its standards, its tests and its rules for graduation. There is one file for each of the 50 states and Washington, D.C., in `content/standards/states/`, named after the postal code, such as `tx.json`. The report and the insights page on state alignment ([#344](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/344)) read these files.

`npm run content:check` checks the format. `npm run content:states` lists what is still missing.

## Rules

- **Read the state's own page.** National overviews only help to find it. When a state sends readers to another official site for its standards, that site counts.
- **Never guess.** Nothing found is a result, and the file has a place to say so.
- **Codes and links only.** Write notes in your own words and never copy the text of a standard.
- **Every fact has a `source` and a `checked` date**, the day the page was read. `moreSources` holds other pages that were needed.
- A new host goes into `links` in `scripts/outbound-hosts.json`, in the same pull request. The app never contacts it. It only shows a link.

## Three ways to answer

Each subject under `standards`, and `tests` and `graduation`, has a `status`:

| Status | Meaning | What else is needed |
| --- | --- | --- |
| `found` | The state says so | The facts below |
| `none` | The state says it has none | `source`, `checked` |
| `not-found` | We looked and found no answer | `looked` (the pages that were read), `checked` |

Inside a found fact, some fields may still be unknown. Name them in `missing`, for example `"missing": ["adopted"]`. The check fails when such a field is neither there nor named. In `graduation`, use `notSet` for what the state itself leaves open.

## Fields

| Field | Meaning |
| --- | --- |
| `id`, `name` | Postal code in lowercase, and the full name |
| `agency` | The department of education: `name`, `link`, `source`, `checked` |
| `standards` | One entry for each of `math`, `ela`, `science`, `social-studies`, `arts`, `computing` and `practical`. Geography belongs to `social-studies`. `practical` is career and technical education |
| `tests` | Every test that all students of a grade or course take. Leave out tests for some students only, such as tests of English for learners of the language |
| `graduation` | What the state asks for a standard diploma |

### A document under `standards.<subject>.documents`

List the version in use. When a new one is decided, list both, with `until` on the old one.

| Field | Meaning |
| --- | --- |
| `title` | As the state writes it |
| `link` | Where to read the standards |
| `adopted`, `inUse`, `until` | Years. `inUse` is the year of the fall in which schools have to start. `until` is optional |
| `codeExample` | One code as the state writes it, such as `111.6(b)(3)(A)` |
| `relation` | `adopted`: a shared set of standards, unchanged. `adapted`: a shared set, changed or extended. `own`: written by the state |
| `basedOn` | For `adopted` and `adapted`: the id of the shared set in `content/standards/sources.json`, such as `ccss-math`. Say `adapted` only when the state or the document says so |
| `note` | Optional |

May be `missing`: `adopted`, `inUse`, `codeExample`.

### A test under `tests.tests`

| Field | Meaning |
| --- | --- |
| `id`, `name`, `link` | The link is the official page about the test |
| `subjects` | From the list above |
| `grades`, `courses` | Grades as numbers, or the courses it ends, such as `Algebra I`. One of the two is needed |
| `schoolYear` | The school year the page speaks of, such as `2026-27` |
| `note` | Optional |

May be `missing`: `schoolYear`. One test with different grades for each subject is written as one entry for each subject.

### `graduation`

| Field | Meaning |
| --- | --- |
| `decidedBy` | `state`, `district`, or `both` when districts add to a minimum set by the state |
| `classOf` | The graduating class the rules are for |
| `unit`, `total` | `credits`, `years` or `courses`, and how many in all |
| `subjects` | The amount for each subject, with an optional `note` |
| `test` | `required`, `one-of-several` when there are other ways to meet the rule, or `none`. `testNote` explains it |
| `other` | Optional list of everything else, such as a civics course |

`notSet` is for what the state itself leaves open.

May be `missing`: `classOf`, `unit`, `total`, `subjects`, `test`. May be in `notSet`: the first four.
