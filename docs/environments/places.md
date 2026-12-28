# The globe and places to visit

Where geography courses happen, and where a history lesson goes when it visits an actual place. A learner turns a globe by latitude and longitude, looks closely at the markers and goes to the sites. All of it comes from a journey file, so a new place needs content only.

## A journey

```json
{
  "id": "river-civilizations",
  "title": "Rivers and the first cities",
  "summary": "Visit three places where people first built cities.",
  "sources": [],
  "locations": [
    {
      "id": "giza",
      "name": "Giza",
      "about": "A red marker in the northeast of Africa, just west of the Nile.",
      "story": "The words of its label.",
      "sources": ["source-id"],
      "latitude": 29.98,
      "longitude": 31.13,
      "site": {
        "land": "desert",
        "water": "river",
        "period": "About 2500 BCE",
        "scenery": [{ "form": "palm", "x": -14, "z": 28 }],
        "points": [
          {
            "id": "great-pyramid",
            "name": "Great Pyramid",
            "about": "What a person would see.",
            "story": "Why it matters.",
            "sources": ["source-id"],
            "form": "pyramid",
            "x": 10,
            "z": 60
          }
        ]
      }
    }
  ]
}
```

The file is `content/journeys/<id>.json`, and `npm run content:check` checks it. A course or an activity goes there by naming it as `journey`. The types for the rooms are in `src/env/places/journey.ts`.

- **Coordinates** are in degrees. South and west are negative.
- **Ids** of locations and points must all be different, because lessons point at them. `globe`, `globe-room` and `world-map` are taken, and so is the id of any location followed by `-site`.
- **`site`** is optional. A location without one is only a marker, and its label still opens.
- **`about`** is the only description some learners get. Say what a person would see.

Pins that are close together fan out, on the globe and on both maps. Each needle still leads to the right place, so give the true position.

## A site

| Field     | Values                                                                       |
| --------- | ---------------------------------------------------------------------------- |
| `land`    | `desert`, `grass`, `forest`, `rock`, `snow`                                  |
| `water`   | `river` crosses the view from `z` 13 to 23. `sea` begins at about `z` 35 and ends the land there. `lake` looks the same, and the words call it a wide lake |
| `time`    | `day` or `evening`                                                           |
| `period`  | When it is. Labels of its points show it, unless a point has its own `date`  |
| `scenery` | Things without words of their own. Up to about 30                                         |
| `points`  | Things to look at closely. Up to 8                                           |

`x` is meters to the right and `z` meters away, from a point 8 meters in front of the learner. `height` is in meters too. A large thing moves back by itself until it no longer blocks the view. The ground is level under each thing, and things that stand close together share one level. Nothing is drawn taller than 45 meters or farther out than `z` 80, so give the real size of a taller building in its story. A thing in the sea or in a lake stands in the water, which suits a `boat`, a `canoe`, an `iceberg` or a `stilt-house`.

| For            | `form`, with its usual height                                                        |
| -------------- | ------------------------------------------------------------------------------------ |
| Monuments      | `pyramid` (30), `temple` (8), `gate` (9), `obelisk` (12), `statue` (6), `column` (5) |
| Buildings      | `wall` (3), `tower` (15), `house` (4), `mud-house` (3), `tent` as a cone (2.5), `ger` as Mongolian herders live in, round, with a low sloping roof (2.5), `stilt-house` on posts, with a ladder (5) |
| Plants         | `palm` (7), `tree` (7), `pine` (9), `cactus` (3), `bush` with few leaves (1), `grass` as a tuft (0.6)                                     |
| Land and water | `rock` (1.5), `mountain` (40), `iceberg` (6), `boat` with a sail (4), `canoe` (1)                             |
| Anything else  | `sign` (1.5)                                                                         |

A site is a simple picture of a place, not a reconstruction. Say in the story what is known, what is guessed and how the real place differs. Do not show graves, sacred ceremonies or places that people ask others not to picture. Tell of them in words.

## In a course

- A **geography** course opens at the globe. `bay` names a location, and the course then starts at its site.
- A **history** lesson leaves the museum when its `place` names a `journey`. It then happens at the globe, or at the site that `bay` names.
- A `scene` step with the cue `focus` and the id of a location turns the globe to it. With the id of a point, it takes the learner to that site.
- A **lab** can ask the learner to turn the globe to a place. It can also show climates, large cities or plates on the globe, add pins and draw a route. See [Labs](labs.md#turning-the-globe).

The land, water, time of day and kinds of scenery are described in words by themselves.

All of it works in flat view and with the keyboard. A small map beside the view shows where the middle of the globe is.

## The coastlines

They are made from [Natural Earth](https://www.naturalearthdata.com/) data in the public domain, simplified to about a third of a degree. There are no borders between countries, because some are disputed. Small islands are missing, so a marker can stand in open sea.
