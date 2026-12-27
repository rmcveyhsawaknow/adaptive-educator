# The museum

Where history and other themed courses happen. The whole museum is made from a wing file, so a new exhibit needs content only.

## A wing

A course names its wing as `variant`, and may start in one of its rooms:

```json
"environment": { "kind": "history", "variant": "ancient-egypt", "bay": "writing" }
```

The wing itself is `content/wings/<id>.json`. It has 1 to 6 rooms with 1 to 8 exhibits each. No two rooms or exhibits of a wing may have the same id, because lessons point at them by id. The [content schema](../content/schema.md#museum-wing) has every field.

| Part | What the learner gets |
| --- | --- |
| Room `panel` | A panel on the wall, and its words beside the view |
| Room `timeline` | A line on the wall with a mark for each year, and the list beside the view. The earliest year comes first, and years BCE are negative |
| Exhibit `about` | What a person would see. It is the only description some learners get, so name colors, material and wear |
| Exhibit `story` | Why it matters. It appears on the label with date, origin, picture and sources |
| Exhibit `form` | The 3D shape on the plinth, from the list below |

## Shapes

| For | `form` |
| --- | --- |
| Vessels and light | `jar`, `bowl`, `lamp` |
| Writing | `tablet`, `scroll`, `book` |
| People and animals | `statue`, `mask`, `figurine` |
| Buildings | `pyramid`, `temple`, `house` |
| Work and travel | `tool`, `machine`, `boat`, `globe`, `textile` |
| Worn or carried | `necklace`, `helmet`, `coin` |
| Anything flat | `picture`, which shows the exhibit's own `image` in a frame |

A form that is not in this list appears as a covered shape. Shapes are general on purpose. Say in `about` how the real object differs, and use an `image` when its look matters.

Do not put human remains on show, and take care with sacred objects. When people today ask for an object not to be shown, leave it out and tell its story in words.

## Tours

- **Free roaming**: the learner walks between rooms and looks closely at what they like. Its label opens beside the view.
- **Tour**: Previous and Next lead through every panel and exhibit, in the order of the file.
- **Lesson**: a `scene` step with the cue `focus` and the id of an exhibit takes the learner there and turns the view toward it.

All three work in flat view and with the keyboard. When the device has a voice, Read this label aloud reads the open label: its title and story, or the panel and the timeline. It stops when another label opens, and never talks over the lesson.

When another activity starts in the same room, an open label closes and the learner is back at the entrance.
