# Facts about each state

What each US state asks for: its standards, its tests and its rules for graduation. There is one file for each of the 50 states and Washington, D.C., in `content/standards/states/`, named after the postal code, such as `tx.json`. The app shows them under Settings, How our courses fit your state. The report and the insights page on state alignment ([#344](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/344)) read these files.

`npm run content:check` checks the format. `npm run content:states` lists what is still missing. `npm run content:old` lists facts that were read more than a year ago ([yearly check](../quality/state-alignment.md#the-yearly-check)).

## Rules

- **Read the state's own page.** National overviews only help to find it. When a state sends readers to another official site for its standards, that site counts.
- **Never guess.** Nothing found is a result, and the file has a place to say so.
- **Codes and links only.** Write notes in your own words and never copy the text of a standard.
- **Every fact has a `source` and a `checked` date**, the day the page was read. `moreSources` holds other pages that were needed.
- A new host goes into a file in `scripts/outbound-hosts/`, such as `<state>.json`, in the same pull request. The app never contacts it. It only shows a link.

## Three ways to answer

Each subject under `standards`, and `tests` and `graduation`, has a `status`:

| Status      | Meaning                       | What else is needed                            |
| ----------- | ----------------------------- | ---------------------------------------------- |
| `found`     | The state says so             | The facts below                                |
| `none`      | The state says it has none    | `source`, `checked`                            |
| `not-found` | We looked and found no answer | `looked` (the pages that were read), `checked` |

Inside a found fact, a field can still be open. Give it a value, or name it in one of two lists. The check fails when it is in none of the three.

- `missing`: we looked for it and did not find it. For example `"missing": ["adopted"]`.
- `notSet`: the state has no one answer. It leaves the matter to districts, has no such thing, or the answer is not the same throughout. For example, use `"notSet": ["codeExample"]` when a state's standards have no codes.

## Fields

| Field        | Meaning                                                                                                                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`, `name` | Postal code in lowercase, and the full name                                                                                                                                                 |
| `agency`     | The department of education: `name`, `link`, `source`, `checked`                                                                                                                            |
| `standards`  | One entry for each of `math`, `ela`, `science`, `social-studies`, `arts`, `computing`, `personal-finance` and `practical`. Geography belongs to `social-studies`. `practical` is career and technical education |
| `tests`      | Every test that all students of a grade or course take. Leave out tests for some students only, such as tests of English for learners of the language                                       |
| `graduation` | What the state asks for a diploma                                                                                                                                                           |

### A document under `standards.<subject>.documents`

List the version in use. When a new one is decided, list both, with `until` on the old one. When a state has dozens of documents for a subject, as is common in career and technical education, link the page that lists them as one document, say so in `note`, and put the fields that differ in `notSet`.

| Field              | Meaning                                                                                                                                                                                             |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `title`            | As the state writes it                                                                                                                                                                              |
| `link`             | Where to read the standards                                                                                                                                                                         |
| `grades`           | The grades it covers. Kindergarten is 0                                                                                                                                                             |
| `adopted`, `inUse` | Years. `inUse` is the year of the fall in which schools have to start                                                                                                                               |
| `until`            | Optional. The year of the spring in which the use ends                                                                                                                                              |
| `codeExample`      | One code as the state writes it, such as `111.6(b)(3)(A)`                                                                                                                                           |
| `relation`         | `adopted`: a shared set of standards, unchanged. `adapted`: a shared set, changed or extended. `own`: written by the state. Say only what the state or the document says. Otherwise it is `missing` |
| `basedOn`          | For `adopted` and `adapted`: a list with the ids of the shared sets in `content/standards/sources.json`, such as `["ccss-math"]`. A set without an id goes in `basedOnOther`, by name               |
| `note`             | Optional                                                                                                                                                                                            |

May be open: `grades`, `adopted`, `inUse`, `codeExample`, `relation`.

### Tests

When the pages leave unclear whether there is a test in some subject, name that subject in `tests.notFound`. Each entry in `tests.tests` has:

| Field                | Meaning                                                                                                                                             |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`, `name`, `link` | The link is the official page about the test                                                                                                        |
| `subjects`           | From the list above                                                                                                                                 |
| `grades`, `courses`  | Grades as numbers, or the courses it ends, such as `Algebra I`. One of the two is needed                                                            |
| `once`               | `true` when a student takes it in only one of these grades, such as 10, 11 or 12. Then write the grades with a yearly test as an entry of their own |
| `schoolYear`         | The school year the page speaks of, such as `2026-27`                                                                                               |
| `until`              | Optional. The year of the last spring it is given, when that is decided                                                                             |
| `note`               | Optional, for example that districts choose between two tests                                                                                       |

May be open: `schoolYear`. Write one test with different grades for each subject as one entry for each subject.

### A diploma under `graduation.diplomas`

The standard one comes first. Add others that the state offers to everyone, and new rules for later classes, as entries of their own.

| Field            | Meaning                                                                                                                                                                                                                                                                                        |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`           | The diploma, or the rules, as the state calls them                                                                                                                                                                                                                                             |
| `decidedBy`      | `state`, `district`, or `both` when districts add to a minimum set by the state                                                                                                                                                                                                                |
| `classOf`        | The first graduating class the rules are for                                                                                                                                                                                                                                                   |
| `enteringGrade9` | Optional. The year of the fall in which these students start grade 9, when the state counts that way. `classOf` is then four years later: 2030 for the fall of 2026                                                                                                                            |
| `unit`, `total`  | `credits`, `years` or `courses`, and how many in all                                                                                                                                                                                                                                           |
| `subjects`       | A list of `areas`, `amount` and an optional `note`. Areas are the subjects above and `health-pe`, `languages`, `electives` and `other`. With `other`, a note says what it is. Name several areas when the student may choose, such as `["arts", "languages", "practical"]` |
| `test`           | `required`, `one-of-several` when there are other ways to meet the rule, or `none`. `testNote` explains it                                                                                                                                                                                     |
| `other`          | Optional list of everything else, such as a civics course                                                                                                                                                                                                                                      |
| `note`           | Optional, for example that the total is our sum                                                                                                                                                                                                                                                |

May be open: `classOf`, `unit`, `total`, `subjects`, `test`.

## How much our courses cover

One file for each state in `content/standards/coverage/`, such as `tx.json`. A script writes them from the course evaluations ([#350](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/350)), so do not edit them by hand. The content check tests the form. A state without a file, or a subject that is not in it, is shown as not compared.

`compared` is the day of the oldest course evaluation behind the counts. `subjects` has a list for each subject, with one entry for each grade or group of grades:

| Field                        | Meaning                                                                                                           |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `grades`                     | Grades as numbers, such as `[6, 7, 8]`                                                                            |
| `document`                   | The `title` of the state document that was compared, and its `link` when we have one                              |
| `older`                      | `true` when the state has a newer version than this document                                                      |
| `total`                      | How many different codes the document has for these grades                                                        |
| `covered`, `part`, `missing` | Lists of the state's codes. Each code stands in one list only, and in one entry of the subject                    |
| `courses`                    | Ids of the published courses behind `covered` and `part`. A draft does not count, because learners cannot open it |
| `note`                       | Optional, in plain words for parents. For example that one code stands for several standards                      |

`missing` holds only codes that were compared and that no published course teaches. `untaught` counts the others that were read and that no published course names, and the [ledger](../quality/closing-gaps.md) lists them. The page adds both up as not covered yet. What is in none of these is shown as not checked yet, such as a standard that waits for a new evaluation of a changed course. An entry with three empty lists and no `untaught` holds more standards for a grade that another entry compares, so that the count of that grade is complete. A code that stands for several standards is `covered` only when all of them are.

The page uses one word: Covered when every code is covered, Not covered yet when every code is missing, Partly when any code is covered or partly covered, and otherwise Not checked. When the state has standards for grades that no entry names, the page says so, and the word is never Covered or Not covered yet. An entry may span several grade groups. It then counts in each of them, and the page says that too. A subject can only be here when the state file has standards for it.
