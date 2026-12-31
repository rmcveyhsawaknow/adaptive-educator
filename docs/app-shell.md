# App shell and screens

The shell (`src/app/shell.ts`) opens the store, follows the address, and draws the header, notices, scene and tabs around one screen at a time. It was built for issue #10. What each screen shows is in [design/flows.md](design/flows.md).

## Addresses

| Address                                                     | Screen                                                                                                                                                              |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `#home` or nothing                                          | Welcome, or who is learning                                                                                                                                         |
| `#home=file`                                                | Open a progress file                                                                                                                                                |
| `#onboarding`, `#onboarding=<step>`                         | Setup                                                                                                                                                               |
| `#placement`, `#placement=<subject>`                        | Placement                                                                                                                                                           |
| `#plan`                                                     | Today                                                                                                                                                               |
| `#course`                                                   | All courses                                                                                                                                                         |
| `#course=<id>`                                              | One course                                                                                                                                                          |
| `#course=<id>&lesson=<id>`, also `lab` and `assessment`     | One activity                                                                                                                                                        |
| `#course=<id>&example=<id>`                                 | An industry example of the course                                                                                                                                   |
| `#labs`                                                     | All labs, with suggestions. `&from=labs` on a lab or lesson makes the way back lead here, and `&from=plan` leads back to Today, and `&from=path.<id>` to a lab path |
| `#strengths`                                                | Strengths                                                                                                                                                           |
| `#pathway`, `#pathway=<id>`                                 | Pathways. `#pathway=path.<id>` is a lab path                                                                                                                        |
| `#fields`, `#fields=<field>`, `#fields=industry.<industry>` | Fields and industries, or one of them. The view is never in the address                                                                                             |
| `#standards`                                                | Standards and alignment: how the courses fit the standards of all states, for educators. This address can be shared                                                 |
| `#settings`                                                 | Settings                                                                                                                                                            |
| `#settings=offline`                                         | Use it offline: save courses on the device                                                                                                                          |
| `#settings=states`                                          | How our courses fit your state: standards, coverage and tests. The chosen state is never in the address                                                             |
| `#settings=accessibility`                                   | What works for whom, and what does not yet                                                                                                                          |
| `#settings=data`                                            | My data: save, reset or erase a learner                                                                                                                             |
| `#kit`                                                      | The component gallery, outside the shell                                                                                                                            |

Make links with `hrefTo(route)`, and never by hand. `parseRoute` refuses anything that is not a plain id, and ignores parts it does not know.

## Adding a screen

1. Write `src/app/screens/<name>.ts` with a function that takes the app context and the route, and returns a `Screen` (`src/app/screen.ts`).
2. Point the route at it in `src/app/screens/index.ts`.
3. Add a test to `browser/`. Open the screen from its address.

```ts
export const plan: ShowScreen = async ({ store, learner, go }) => ({
  title: 'Today',
  content: [button('Start', { kind: 'main', onPress: () => go({ name: 'course' }) })],
  tab: 'today',
})
```

- Every screen must open without a learner, because a link can be pasted on a new device.
- Throw a `NotFoundError` when the address names something that does not exist. Any other error shows a screen with a way to try again.
- The shell draws `title` as the page heading and moves the focus there, so start your own headings at level 2.
- Give `step` when the screen has steps or questions, so a [problem report](quality/triage.md) names the right one. It returns an id from the content, and nothing about the learner.
- `enter` runs once the screen is on the page. Start clocks and sound there, not while the screen is being made.
- `destroy` runs when the learner leaves, before the next screen is made, and also when the page closes. Record unfinished work there. The next screen can wait for it with `saved()`.
- After a change to the profile or preferences, call `reloadLearner()`. It applies the look.
- To switch learners, or after creating one, call `useLearner(id)`. Each tab keeps its own learner, so two children with two tabs never mix their answers.
- `record(...)` saves learning events and lets the engine learn from them. It does nothing without a learner.
- `saved()` waits until everything recorded so far is saved. Call it before reading the engine's records, because the learner may have finished something a moment ago.

## The scene

Return `scene` to show a place beside the text. Make it with `settingOf(content, course, place)`, which also loads the museum wing of a history course. `place` is that of the activity, when it has one. `cue()` points at things in the room, or hides and shows them. It waits until the learner has arrived, and the room is put back for the next activity. The shell keeps one canvas for the whole visit, and downloads three.js the first time a place is shown in 3D. [Flat view](quality/flat-view.md) takes over when the learner chooses it or 3D does not work. If the room itself cannot load, the text takes the whole page. Set `sceneIsDecoration` when there is nothing to do in the room.

`enter` gets the scene. `tell()` puts the step of a lab over the 3D view, or takes it away, and `present()` shows a card on the board of the room. The page must have the same words.

Return `studies`, the place that events get, to show the words about the [study model](environments/study-models.md) of the scene: its views and steps, the picked part, facts, what it simplifies and its sources with their quotes (`src/app/study/panel.ts`). The panel stands above the list of actions and acts through the world of the room, so it works in 3D and in 2D mode. Everything the learner looks at is recorded as an `explored` event, once each time the activity is opened. What a step of a lesson shows is not recorded. An assessment leaves `studies` out, because the facts could give an answer away.

## Fields and industries

`src/app/screens/fields.ts` shows [flows.md, 15](design/flows.md). `load.ts` joins the lists of `fields.json` with the courses and paths of this edition, `map.ts` draws tiles or a list, and `detail.ts` opens one. Tiles and list hold the same links in the same order, and no view changes that order. A field counts the skills of its paths, or of its courses while it has no path. An industry counts those of all fields that lead to it.

Learners up to grade 5 see names and things to try. Their grown-ups open the same page with progress from "For grown-ups" (`#fields=grown.ups`, and `grown.` before the id of a field or industry). Nothing links to the page while no course or path belongs to a field.

The view "Need" reads [the need model](adaptive/need.md) and has two more switches: US or World, and Now, 10 years or Later. `need-words.ts` puts every number in words, and a tile without a number says "No figure". `need.ts` draws "Is it needed?" on the page of a field or industry. Build every number there with `figure()`, which adds its years, its kind and its sources, so that none can stand alone. `age.ts` works out "My working years" by [the rules for age](privacy.md#age-and-working-years). `fit.ts` shows "Fits you" from [the engine](adaptive/fit.md): a star on the tiles, one line over the map with the reasons one tap away, and a card on the page of the field. Below grade 6 only grown-ups see it, and nothing ever says that a field does not fit. `choose.ts` is "Learn toward this": it shows what [`chooseField`](adaptive/fit.md#what-the-learner-decides) would change, and saves it only after a yes. Only the learner chooses, so the page for grown-ups has no button. Nothing about need is shown to learners up to grade 5. "Print or save as PDF" opens all sources and writes their addresses out.

## Courses and labs

`src/app/screens/browse/` sorts the courses, and the labs in them, for `#course` and `#labs`. `groups.ts` has the rules without a page. By interest, a course stands in the fields of study that list it. By industry, it stands where its `people` and `examples` are, or else in the first two industries of its fields. `view.ts` draws the switches, the search and the groups, and makes the links of a group only when it opens. On `#labs` it also has the filter by interest and the tiles. What was chosen lasts as long as the visit, for each learner. What is typed in the search is never saved, recorded or put in an address.

The end of every lab, the Labs page and Today show steps from [the engine](adaptive/labs.md) through `src/app/screens/labs/`. The result never waits for them.

## Content

Files made by the build: `alignment.json` with the report on state standards in short, `standards-left.json` with [what each state still needs](quality/closing-gaps.md), `index.json` with all courses, `fields.json` with [fields, industries and the need for people](content/fields.md), and `states.json` with [the facts about each state](content/states.md).

`context.content` reads course data (`src/app/content.ts`). `scripts/content-files.ts` puts the files of `content/` into the build and writes an index of the courses. A build has published courses only. `npm run dev` also shows drafts.

A published course brings its source links into the build. Add each new host to `scripts/outbound-hosts/<course-id>.json`, as [privacy.md](privacy.md) describes.
