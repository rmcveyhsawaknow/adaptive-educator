# Interests in code

`src/engine/interests.ts` follows section 6 of the [model](model.md#6-interests-24). Interests are kept apart from strengths, because liking something is not the same as being good at it. Nothing here has UI, storage or renderer imports.

## Interest profiles

Every subject in `content/subjects/` should say how much its work appeals to each of six types, from 0 to 1. Leave out types that do not apply. A course needs its own only when it differs from its subject.

```json
"interests": { "investigative": 1, "conventional": 0.6 }
```

| Type | Learners read | Work such as |
| --- | --- | --- |
| `realistic` | Making and fixing | Tools, machines, building, plants and animals |
| `investigative` | Finding out | Experiments, puzzles, data, causes |
| `artistic` | Creating | Design, writing, music, performance |
| `social` | Helping people | Teaching, care, working things out together |
| `enterprising` | Leading and starting things | Leading, persuading, running a business |
| `conventional` | Organizing | Records, schedules, checking, order |

The names in the second column are in `INTEREST_LABELS`. Do not show the first column to learners.

## Connecting it

Give `createLearn` a function that finds the profile of anything the app offers:

```ts
const learn = createLearn(graph, (among, id) => {
  if (among === 'subject') return subjects.get(id)?.interests
  const course = among === 'course' ? courses.get(id) : undefined
  return course && (course.interests ?? subjects.get(course.subject)?.interests)
})
```

Then record a `chose` event whenever a learner picks freely, with every option that was on screen in `offered`. Plan items are looked up in the saved plan. Do not record a choice when only one thing could be opened, or when the app opened it.

## The inventory

`INVENTORIES[gradeBand]` in `src/engine/inventory.ts` has the question, the answers and the statements in the order to show them. Every statement and the whole inventory can be skipped. When the learner finishes or skips it, save this as the `interests` record:

```ts
answerInventory(state.records.interests, INVENTORIES[band], ratings, Date.now())
```

`inventoryDue(record, time)` says when to put it in the plan. The [learner journey](../design/flows.md#3-interests) offers it from grade 6. The versions for younger learners are there for families who want them earlier. Statements for kindergarten to grade 2 need a picture and a recording for each `id` before they are used. Neither exists yet.

### Wording

All statements are original. Do not copy from the O\*NET Interest Profiler or other instruments. To change one, keep to these rules:

- Something to do, not a job title, so nobody turns it down for the name of the job.
- At most 8 words for kindergarten to grade 2, and 11 for others.
- Nothing that needs money, a certain home or a certain family, and nothing tied to one gender or culture.
- One activity, unless the second only makes the first clearer.

A test checks length, balance and the time it takes, at slow reading speeds.

## Reading it

| Call | Answer |
| --- | --- |
| `interestsAt(record, time)` | The six values. 0 is neutral or not known |
| `rankInterests(record, time)` | The types, most liked first |
| `interestsKnown(record)` | There is enough evidence to plan or suggest from |
| `resetInterests(time)` in `learn.ts` | Changes to save when the learner resets their interests |

The quick pick in onboarding is not counted yet. It is a list of ids in the profile. It can count once those options have interest profiles.
