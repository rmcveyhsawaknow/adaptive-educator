# Labs

A lab runs from its content file in the room of its course. The [content schema](../content/schema.md#lab) has the fields. This page says what they do to the learner, and what can be put on a table. The code is in `src/env/procedure/session.ts`, and the screen is `src/app/screens/lab.ts`.

## Where the materials are

| Room                                                                        | Materials                                                                                                                                                                                                                                               |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Workshop](workshop.md)                                                     | On the bench of the `bay` the lab names. A material that is a machine or safety gear of the room stands for that one, with the lab's name                                                                                                               |
| [Science lab](science-lab.md)                                               | The equipment of the lab as in the workshop. Everything under [Things for the work table](#things-for-the-work-table) is on a work table in the same bay, one step away. The learner starts at the bench, or at the work table when everything is there |
| Study nook, classroom, [museum](museum.md) and [historic places](places.md) | On a work table that only a lab has. The learner starts there and can still walk around. A lab can also use the [globe](#turning-the-globe)                                                                                                             |

With a `quantity`, each piece is a thing of its own, called for example "one-fourth strips 2", or "rod of 10, piece 2" when the name has a number in it. What stands on a `card`, a `word-card` or an `event-card` is read in quotation marks, as in: The card “Monday: rain” is on the tray. Names that say what the thing is, such as "Picture of a barn", stay as they are. Steps name the material and accept any piece. `values` say how large each piece is, and the check compares with them. A value with the name of a setting that is a number is where that setting starts, such as `"slope": 8` for a stream table. It must be a number that the learner can set, too.

An `equipment` id that a room does not know appears as a small box with the name of the material. A test of the courses fails then, and names the lab and the id. A material must not have the id of something that belongs to the room, such as `lamp`, `book` or `board`, or `globe` unless it is one, or of a station such as `desk`. A test sets out every lab to catch that.

## Turning the globe

In the room with the [globe](places.md), a material with `"equipment": "globe"` stands for the globe of the room. A lab with nothing else happens in the room itself, and starts at the globe unless its `bay` names a site. Other materials are on the work table.

```json
"materials": [{ "id": "globe", "name": "Globe", "equipment": "globe" }]
```

```json
{
  "id": "find-latitude",
  "instruction": "Turn the globe to 34° south.",
  "action": "set",
  "target": "globe",
  "check": { "type": "range", "property": "latitude", "min": -39, "max": -29 }
}
```

- A second step sets `longitude`, for 151° east from 146 to 156. South and west are below zero.
- The globe turns in steps of 5 degrees, so it shows 35° S for 34° S. Say in the instruction that close is good enough, and give a range of 5 degrees to each side.
- Avoid places near 180° longitude. The globe ends there, and −180 and 180 are the same line.
- After each turn the learner reads where the middle of the globe is. They press Check when they think it is right.
- The lab needs the room with the globe. A geography course opens there, and another course gets there with a `journey` in the lab's `place`. The content check refuses a globe anywhere else, and more than one.
- A place of the journey is named when it is near the middle, and looking closely at its marker turns the globe to it. When finding a place is the task, use a journey without it.
- The globe must not have the id of a place in the journey.

### Layers, pins and routes

```json
"materials": [
  { "id": "globe", "name": "Globe", "equipment": "globe", "values": { "layers": 1 } },
  { "id": "rome", "name": "Rome", "equipment": "map-pin", "values": { "latitude": 41.9, "longitude": 12.5 } },
  { "id": "xian", "name": "Xi'an", "equipment": "map-pin", "values": { "latitude": 34.3, "longitude": 108.9 } },
  { "id": "road", "name": "Silk road", "equipment": "route" }
]
```

**Layers.** With `"layers": 1` the learner chooses what the globe and both flat maps show, with the setting `layer`. After each turn they read what the layer shows in the middle. These values are there with any layer, so a check does not depend on the choice.

| `layer`      | What it shows                                                     | Value of the globe for checks                                                                                                  |
| ------------ | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `map`        | Land and sea                                                      | `latitude`, `longitude`                                                                                                        |
| `climate`    | Five main climates                                                | `climate`: `tropical`, `dry`, `mild`, `cold-winters`, `polar`, `sea`, or `unknown` on a small island                           |
| `population` | Cities with a million people or more, larger dots for more people | `cities`: how many are within 1,000 kilometers of the middle                                                                   |
| `plates`     | 15 plates and their edges                                         | `plate`, such as `pacific`, `north-american` or `juan-de-fuca`. `near-edge`: true within about 500 kilometers of another plate |

- The climates are those of 1986 to 2010, in cells of 2 degrees, so a mountain range or a narrow coast can have the climate beside it. The globe turns to a pin in whole degrees. Tasks work best in the middle of a large area, and not close to the edge of a climate or a plate.
- The cities show where many people live close together. People in villages and smaller towns are not on it, so say "large cities" and not "population" in the text.
- Small plates are part of the large plate beside them, as on the map of the US Geological Survey.

**Pins.** A `map-pin` marks a place for this lab, without a journey. Each has an entry of its own and needs `latitude` and `longitude`. A pin works like a marker of the journey: it is named when it is near the middle, and looking closely at it turns the globe to it. A pin must not have the id of a place in the journey, or the lab can't open.

**Routes.** A `route` is a colored thread. The learner sets its start `from`, a stop on the way `via` and its end `to`. Each is the id of a pin, or of a place in the journey when the lab has no pins. `none` stands for no place. Two to six places are enough, because each is an action of its own. Up to three routes have their own colors.

- It follows the shortest way over the ground, which looks curved on the flat map. A real road or sea route is longer. Say so.
- `kilometers` is its length, rounded to 10, or 0 without a start and an end. `direction` is the way it sets off, one of eight from `north` to `northwest`.
- Check each of the settings in a `set` step with `target` the route, such as `{ "type": "equals", "property": "from", "value": "rome" }`.

## Study models

A [study model](study-models.md) is the thing the course teaches, such as an engine or a heart. It stands on a stand of its own in the open floor, in every room. A lab with nothing else to work with starts there. A lab with a model opens there, so the model is the first thing to see. After Start, a lab whose first step needs something else takes the learner to where that is, and the stand is one step away. A task in an assessment starts at the other materials. In any room, a lab or a task with nothing at the place where it would open starts where most of its materials are.

```json
"materials": [{ "id": "engine", "name": "Petrol engine", "equipment": "study-model", "model": "petrol-engine" }]
```

| Property of `study-model`                          | Values                                                            |
| -------------------------------------------------- | ----------------------------------------------------------------- |
| `view`                                             | `complete`, `transparent`, `cutaway`, and the layers of the model |
| `step`                                             | 0 for none, or the number of the step                             |
| `running`                                          | true or false, with `switch-on` and `switch-off`                  |
| `part`                                             | The id of the part that was looked at last, or `none`             |
| the settings and readings in the file of the model | such as `throttle` and `engine-speed`                             |

| What a step asks for                                 | `action`                       | `target`            | `check`                                           |
| ---------------------------------------------------- | ------------------------------ | ------------------- | ------------------------------------------------- |
| Look at the whole model                              | `inspect`                      | the material        | `done`                                            |
| Change the view                                      | `set`                          | the material        | `equals` on `view`                                |
| Stop at a step of the process                        | `set`                          | the material        | `equals` on `step`, with its number               |
| Find a part                                          | `inspect`, with `"find": true` | `<material>-<part>` | `done`                                            |
| Start or stop the motion                             | `switch-on`, `switch-off`      | the material        | `done`, or `equals` on `running`                  |
| Change a setting, also to bring a reading to a value | `set`                          | the material        | `equals` or `range` on the setting or the reading |

- Its parts are `<material>-<part>`, such as `engine-piston`. A part can only be inspected.
- A part inside a complete model cannot be looked at, and the learner reads why. Ask for a view first.
- After a change of view the learner reads what can be seen now, and after a step they read its text. Do not repeat it in the instruction.
- Turning and zooming are free and not part of a lab. No step can ask for them.
- The explanations below the picture are hidden in an assessment.
- Choosing a step stops the motion, and switching the motion on leaves the step.
- The name of a step stands on its control. When the name is the answer, such as "Half past four" on a clock that the learner has to read, write `"stepNames": false` beside `"model"`. The steps then have only numbers. Everyone still gets the text of the step, because someone who cannot see the model needs it. So for each step that a learner could mix up, the text in the model file has to say what is seen, such as where both hands point, and not what it means. `npm run content:check` looks for the names of the steps in the texts. It does not find the same in other words, such as "4:30". Ask for the time in the words of the skill, such as "Stop the clock at half past four".

- The readings are in the description of the model at any time.
- A part that was looked at stays solid and the others go pale, until the learner turns to nothing, to the whole model or to another view.

A lesson shows a model with a `scene` step that names it, with a `view` and a `step` if it needs them. [Content schema](../content/schema.md#study-model) has the rules.

## Things for the work table

**Words.** A `card` and an `event-card` show their words, and a `chart`, a `tray` and a `row` have a sign with their name, without "Chart" or "Card" before it. So write names that a learner can read at a glance. More than about 60 letters become small, and are then read in the label beside the card or in the list.

**Dragging.** In 3D, a thing that can be picked up can also be dragged onto its place. Everything that can take it gets a green frame while it is in the hand, right and wrong places alike, so the frame never gives an answer away. On a row, a wall or a map it stays where it was let go. Let go over nothing, it goes back to where it was. ![A card on its way to one of two charts, both with a frame](reference/work-table/after.webp)

Two taps, the keyboard, a gamepad and the list do the same, so an instruction should say what goes where and not how to move it.

They work in every room but the workshop. The science lab has no strips and no `paper-card`, because they are measured in inches and its ruler is in centimeters. Of its own things, a tray there takes a `pebble`, a `slide` and a `material-sample`.

| `equipment`             | What it is, and what checks can use                                                                                                                                                                                                                                                                                  |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `fraction-strip`        | `values`: `share`, the part of the whole it is, such as `0.25`. It is the whole strip unless set. Other strips go on it end to end, and no more than fit. `covered` is the part that is covered, from 0 to 1. Compared with another strip it gives `twelfths-longer`, and with the whole strip also `share-of-whole` |
| `paper-strip`           | `values`: `length` in inches, 3 unless set. Measured with the ruler it gives `length`                                                                                                                                                                                                                                |
| `paper-card`            | `values`: `length` of its edge in inches, 5 unless set. Paper strips go along the edge, also past the end. Measured with the ruler it gives `length`, and `covered` for the strips on it, both in inches                                                                                                             |
| `ruler`                 | Marked in eighths of an inch                                                                                                                                                                                                                                                                                         |
| `counter`, `tray`       | Counters to sort into trays                                                                                                                                                                                                                                                                                          |
| `card`, `chart`         | Up to 12 cards go on a chart. Up to four stay as large as they are on the table                                                                                                                                                                                                                                      |
| `pencil`, `highlighter` | Mark a card. `marked` is then true. Marking it again takes the mark off                                                                                                                                                                                                                                              |

### Scenes to bring things to

A lab with only cards and charts gives the learner little to do and to see, so give the things a place that belongs to the subject. A scene takes up to 6 cards, letters, plants and things, as a `chart` takes cards, and `place` steps check them the same way. Its sign shows its name. For a name such as Chest “From that time”, the sign shows only the words in quotes. The app says that a card is at the chest or with the nurse, so no name needs a word for that.

| `equipment`                                                                                                                                                             |                                                                                                                                                                                                        |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `scene-nursery`, `scene-parade`                                                                                                                                         | A bedroom with a cradle, and a street with a drum and flags                                                                                                                                            |
| `scene-town-hall`, `scene-state-house`, `scene-capitol`                                                                                                                 | The buildings of a town, a state and the country                                                                                                                                                       |
| `scene-stair`                                                                                                                                                           | One stair for each step of an order. `"values": { "step": 1 }` to 4 is its height, from low to high                                                                                                    |
| `land-rainforest`, `land-desert`, `land-grassland`, `land-tundra`                                                                                                       | Bare land without plants                                                                                                                                                                               |
| `plant-moss`, `plant-cactus`, `plant-tall-grass`, `plant-tall-tree`                                                                                                     | Plants. They stand up on the land                                                                                                                                                                      |
| `letter`                                                                                                                                                                | An envelope. What stands on it is read as on a `card`                                                                                                                                                  |
| `world-quarter`                                                                                                                                                         | A quarter of the world map. `"values": { "west": 1, "south": 0 }` for the one in the north-west                                                                                                        |
| `map-marker`, `map-ship`                                                                                                                                                | A pin and a ship with a label. `"values": { "latitude": 64, "longitude": -22 }`, south and west below 0. On any quarter they stand as far from the equator and the prime meridian as their numbers say |
| `land-snow`, `land-lake`                                                                                                                                                | A cold place, and a lake with land around it                                                                                                                                                           |
| `scene-station`, `scene-market`, `scene-post-box`                                                                                                                       | Places for people, goods and news on the move                                                                                                                                                          |
| `scene-old-town`, `scene-new-town`, `scene-old-and-new`                                                                                                                 | Long ago, today, and a bridge that joins both                                                                                                                                                          |
| `thing-boots`, `thing-sun-clothes`, `thing-mud-house`, `thing-pole-house`, `thing-rowboat`                                                                              | Clothes, homes and a boat for a kind of place                                                                                                                                                          |
| `thing-family`, `thing-traveler`, `thing-banana-ship`, `thing-shoe-truck`                                                                                               | Who and what is on the move                                                                                                                                                                            |
| `thing-roman-house`, `thing-tag`, `thing-jump-rope`, `thing-cell-phone`, `thing-first-phone`, `thing-walk-phone`                                                        | Life long ago and today                                                                                                                                                                                |
| `scene-crab-coast`, `scene-crab-danger`, `scene-crab-help`                                                                                                              | Red crabs on a beach, beside a warning sign, and with people who look after them                                                                                                                       |
| `scene-magnifier`, `scene-old-chest`, `scene-weak-wall`, `scene-writer`, `scene-dominoes`                                                                               | For work with texts: what can be checked, what is old, what does not hold, what somebody thinks, and cause and effect                                                                                  |
| `scene-nurse`, `scene-social-worker`, `scene-therapist`, `scene-bedside`                                                                                                | People and a bed on a hospital ward                                                                                                                                                                    |
| `scene-open-door`, `scene-closed-door`                                                                                                                                  | What is allowed and what is not                                                                                                                                                                        |
| `scene-stage`                                                                                                                                                           | A theater stage. `"values": { "actor": 1, "dagger": 1 }` puts an actor and a dagger of glass on it                                                                                                     |
| `scene-open-book`, `scene-two-books`                                                                                                                                    | For a theme or a conclusion, and for comparing two works. `"values": { "open": 0 }` for both books open, 1 for the left one, 2 for the right one                                                       |
| `scene-scales`, `scene-checklist`, `scene-helper`, `scene-masks`, `scene-crown`, `scene-shadow`                                                                         | For a fair verdict, somebody careful, somebody kind, a hidden feeling, pride, and a metaphor                                                                                                           |
| `scene-hourglass`, `scene-bell-tower`, `scene-gorge`, `scene-film-camera`                                                                                               | For time in a story, a bell, a rope bridge, and a plan for a film                                                                                                                                      |
| `scene-greece`, `scene-india`, `scene-tortoise`, `scene-geese`, `scene-chapel`, `scene-window`                                                                          | Places and animals of known stories                                                                                                                                                                    |
| `scene-weight`, `scene-basket`, `scene-megaphone`, `scene-council`, `scene-target`                                                                                      | For and against, what does not help, a claim, who decides, and an aim. `"values": { "side": -1 }` lets the balance tip to the left, `{ "person": 1 }` puts a person in front of the megaphone          |
| `scene-abacus`, `scene-gears`, `scene-puzzle`, `scene-question`, `scene-bubble`, `scene-footprints`                                                                     | What can be counted, what follows from a reason, what can be put together, what is open, what people say, and what they did                                                                            |
| `scene-jar`, `scene-crossroad`, `scene-chain`, `scene-shield`, `scene-other-side`, `scene-handshake`, `scene-crowd`                                                     | Too few cases, a choice with a third way, an argument that holds, a rebuttal, the other side, a concession, and many people                                                                            |
| `scene-rope`, `scene-torch`, `scene-fence`, `scene-finish`                                                                                                              | A break, courage, a limit, and an ending. `"values": { "mend": 1 }` is a torn rope that can be mended                                                                                                  |
| `scene-bookshelf`, `scene-newspaper`, `scene-toolbox`                                                                                                                   | Sources, news and tools                                                                                                                                                                                |
| `scene-kelp`, `scene-otter`, `scene-old-ship`, `scene-milk-stand`, `scene-balloon`, `scene-witness`, `scene-hailstone`, `scene-school`, `scene-rain-cloud`, `scene-tap` | Places and things that texts for reading are about                                                                                                                                                     |
| `scene-telescope`, `scene-ribbon`, `scene-sun`, `scene-ball`                                                                                                            | The night sky, long and short, and two things whose names begin with a sound. `"values": { "long": 1 }` for the long ribbon                                                                            |
| `scene-microphone`, `thing-photo`, `thing-recorder`, `thing-poster`                                                                                                     | A radio studio, and what could be used there                                                                                                                                                           |

![Letters at three buildings, and the steps of a law on four stairs](reference/work-table/scenes.webp)

- `tests/content/hands-on.test.ts` refuses a lab that has only cards, charts, trays and racks.
- Keep numbers and sentences on cards. Turn what can be picked up in real life into a thing.
- A sign should not give the answer away. The land for a biome shows its ground, and the learner brings what lives there.
- The description of a thing is what a learner in flat view has instead of the picture. Facts that the task needs belong in the instruction too.
- The description must stay true after something is placed on the thing. It also holds the facts that only a step names, because the steps are hidden at the level "On my own".
- A scene reacts to what a `place` step wants there: a train comes in, dominoes fall, or a small lamp lights up. A plant in the wrong place falls over, other things lean, and a card lies askew. This needs nothing in the lab file. Words about right and wrong still belong in `feedback`, for learners in flat view.
- Things are packed on the table in the order of `materials`, row after row. The four quarters of the world lie as on a map when three markers come after each pair.
- Say in the goal what a building or a scene stands for, when it stands for more than itself.

### Words, letters and toys in a row

A `row` with `"values": { "train": 1 }` is a toy train. Each thing on it gets a wagon, and the engine puffs when the learner checks a row that is right. With `"values": { "press": 1 }` it is a printing press, which prints the words of a right row on its sheet. Both do what the plain rack does, and checks read `order`, `spells` and `pieces` in the same way.

- Use a train for parts that couple, such as letters, parts of words and the steps of a story. Use a press for sentences and texts.
- `"values": { "block": 1 }` makes a `word-card` a wooden block. The press prints more than the block shows when the name goes on after a colon, as in: Report “First …”: strong wind carries raindrops up.
- `toy-bed`, `toy-bee`, `toy-bell`, `toy-bird`, `toy-box`, `toy-bus`, `toy-cloud`, `toy-cup`, `toy-duck`, `toy-key`, `toy-leaf`, `toy-pig`, `toy-rain`, `toy-seed`, `toy-snake`, `toy-snow`, `toy-sock`, `toy-sprout`, `toy-sun`, `toy-tree` and `toy-umbrella` are small toys for learners who cannot read yet. They go on trains, scenes and trays, as picture cards do.

### Small models with words on a plate

When a card is about a thing that can be seen, use a small model in its place. It has a plate in front with the words from its name, so nothing that a learner has to read gets lost. Write the name as `Box “Pumps, 60 pounds each”`: the plate then shows what stands in the quotation marks, and the list says "the box “Pumps, 60 pounds each”". The places take up to 6 models, cards, word cards and letters, and `place` steps check them as on a `chart`.

- A model shows the subject, never a reading or an answer. A gauge and a thermometer have their value on the plate.
- A place can stand for an idea, such as the arch for partners. Say in the goal which place stands for what.
- A place reacts to what a `place` step wants there: leaves grow on the bare trees, a ball flies into the goal, or a small lamp lights up. What the lab does not want there lies askew. This needs nothing in the lab file.
- `place-shelf` has `values`: `level` 1 to 3, from low to high. `place-valley` has `far` 1 to 3, for how far the ice has gone back. `place-dock` has `people` 1 to 4. `place-pail` has `size` 1 or 2. `place-stair` has `step` 1 to 6. `place-slope` has `up` 1, 0 or -1. `place-carer` has `uniform` 1 to 3, and `place-flags` has `many` 0 to 2. `place-cable-tower` has `over` and `under`, the red and the yellow side: 1 is the tower, 2 the ground, 3 the cable. `thing-thermometer` has `degrees`, from -20 to 40, for the height of its column. Give it whenever the plate shows a temperature.

| `equipment`              | What the learner sees                                                                                          |
| ------------------------ | -------------------------------------------------------------------------------------------------------------- |
| `place-shelf`            | One level of a steel rack with a wide board                                                                    |
| `place-stop`             | A barrier with red and white stripes across the way                                                            |
| `place-go`               | An open lane with a white arrow on the floor                                                                   |
| `place-cart`             | A flat cart with four wheels and a handle                                                                      |
| `place-door`             | A room with an open door right behind it                                                                       |
| `place-corner`           | The far corner of a room. A lamp hangs above it                                                                |
| `place-cable`            | A switch cabinet on the left, a motor on the right, and a long cable between them                              |
| `place-shaft`            | A motor on the left, a pump on the right, and one steel shaft between them                                     |
| `place-pipe`             | A pump on the left, and a wide pipe that goes from it to the right                                             |
| `place-basket`           | A flat basket on a counter. It keeps what belongs to one order together                                        |
| `place-counter`          | A counter. A person stands on the other side                                                                   |
| `place-pharmacist`       | A desk with a lamp. A pharmacist in a white coat sits behind it                                                |
| `place-ice-cave`         | A dark cave in a wall of blue ice                                                                              |
| `place-ice-hut`          | A red hut on the ice, with snow on its roof                                                                    |
| `place-hurt-woods`       | River woods with bare trees along the bank                                                                     |
| `place-new-woods`        | A bank of a river, with dark soil and a row of small stakes                                                    |
| `place-crate`            | A large wooden crate on the grass                                                                              |
| `place-den`              | A den between rocks, with some old bones in front of it                                                        |
| `place-tug`              | A rope between two posts. Two figures pull it in different directions                                          |
| `place-arch`             | Two stones that lean on each other. Each one keeps the other from falling                                      |
| `place-burnt`            | Black ground with three burnt stumps. Thin smoke rises from one                                                |
| `place-valley`           | A valley that a glacier has left. The ice stands far or near behind it                                         |
| `place-dock`             | A wooden dock at a lake. Someone waits on it                                                                   |
| `place-buoy`             | A red and white buoy, far out on the lake                                                                      |
| `place-playground`       | A playground with a climbing frame and a sandbox. Children play there                                          |
| `place-meadow`           | A green meadow in a park, with a path and a tree                                                               |
| `place-fence`            | A bench behind a low white fence                                                                               |
| `place-field`            | A wide field with a high goal and a ball                                                                       |
| `place-open-gate`        | A park gate that stands wide open. Four people go in                                                           |
| `place-shut-gate`        | A high park gate that is shut. Two people stand outside                                                        |
| `place-notice`           | A wooden board with a small roof at the entrance of a park                                                     |
| `place-lighthouse`       | A red and white lighthouse on rocks by the sea                                                                 |
| `place-reef`             | Sharp gray rocks that stick out of the sea, with white foam around them                                        |
| `place-pail`             | A steel pail with water in it                                                                                  |
| `place-measure`          | A tape measure on the floor, and a camera on three legs                                                        |
| `place-armchair`         | A person sits in a large soft armchair                                                                         |
| `place-round-table`      | People stand around a table and talk                                                                           |
| `place-easel`            | A wooden easel with a sheet of paper                                                                           |
| `place-wall`             | A light wall with framed pictures                                                                              |
| `place-telephone`        | A red telephone with a cord                                                                                    |
| `place-tool-wall`        | A board on a wall, with screwdrivers, a hammer and rings                                                       |
| `place-plaza`            | A round fountain on a paved plaza, with houses and trees                                                       |
| `place-beds`             | Three flower beds with wooden edges. A cord is stretched between two stakes                                    |
| `place-bus-stop`         | A bus stop with a roof, a bench and a round sign                                                               |
| `place-press`            | A machine with rollers that prints on a long strip of paper. A pile of printed sheets lies beside it           |
| `place-desk`             | A desk with a sheet of paper, a pencil and an eraser                                                           |
| `place-trash`            | A round steel wastebasket                                                                                      |
| `place-cabinet`          | A wide filing cabinet with six drawers                                                                         |
| `place-magnifier`        | A large magnifying glass on a sheet with writing                                                               |
| `place-logbook`          | A thick open book with lines of writing                                                                        |
| `place-safe`             | A gray steel safe with one shelf inside                                                                        |
| `place-shredder`         | A machine with a slot that cuts paper into strips                                                              |
| `place-sieve`            | A round sieve on four legs                                                                                     |
| `place-mail-tray`        | A tray for letters, with two levels                                                                            |
| `place-review-desk`      | A person sits at a desk with a lamp and a pile of papers                                                       |
| `place-start`            | A start line with a green flag, and a small red car                                                            |
| `place-loop`             | A round track with a small red car on it                                                                       |
| `place-finish`           | A finish line with a black and white flag, and a small red car                                                 |
| `place-podium`           | A stage with a wooden stand and a microphone                                                                   |
| `place-inspector`        | An inspector beside a board with two boxes. `ticks` 0 to 2 says how many are ticked                            |
| `place-permit`           | A desk with a stack of forms and a large rubber stamp                                                          |
| `place-saw`              | A table with a round saw. A board lies on it                                                                   |
| `place-computer`         | A computer with a program on its screen                                                                        |
| `place-sensors`          | Three posts with sensors in the water. One of them is bent                                                     |
| `place-canal-gate`       | A steel gate in a canal, between two walls                                                                     |
| `place-food-truck`       | A food truck with an open window and a striped roof                                                            |
| `place-gas-tank`         | A gas tank with a hose to a stove                                                                              |
| `place-stream`           | A stream with a bridge. With `broken` 1, the bridge is broken                                                  |
| `place-clock`            | A large clock on a post                                                                                        |
| `place-road`             | A road with two cars, and children beside it                                                                   |
| `place-coins`            | Three high piles of coins                                                                                      |
| `place-mirror`           | A person who looks at a mirror                                                                                 |
| `place-ballot-box`       | A box with a slot for votes                                                                                    |
| `place-bus-bench`        | A bus stop with a sign and a bench                                                                             |
| `place-lots`             | A round drum full of balls in two colors, with a handle                                                        |
| `place-two-cups`         | Two cups that look the same. They stand upside down                                                            |
| `place-form`             | A form with a line for a name, and a pen                                                                       |
| `place-factory`          | A factory with two chimneys                                                                                    |
| `place-bank`             | A bank with columns and a round steel door                                                                     |
| `place-dial`             | A box with a large knob that can be turned                                                                     |
| `place-ruler`            | A long ruler that stands upright                                                                               |
| `place-cliff`            | A path that ends at a cliff                                                                                    |
| `place-robot`            | A robot arm beside a belt                                                                                      |
| `place-folder`           | A large open folder                                                                                            |
| `place-flasks`           | Two glass flasks on a lab table                                                                                |
| `place-vacuum`           | A round steel chamber with a window, and a pump beside it                                                      |
| `place-waves`            | A measuring device with a wave on its screen                                                                   |
| `place-price`            | A large price tag and an arrow. With `down` 1, the arrow points down                                           |
| `place-tower`            | A high office tower of glass                                                                                   |
| `place-heart`            | Two open hands that hold a heart                                                                               |
| `place-six-seats`        | A round table. Six people sit around it                                                                        |
| `place-login`            | A laptop on the left and a server on the right, with a cable between them                                      |
| `place-chair`            | A desk with a laptop. The chair beside it is turned away                                                       |
| `place-router`           | A waiting room with two chairs and a box with two antennas                                                     |
| `place-xray`             | A white table with the arm of an X-ray machine above it                                                        |
| `place-stair`            | A stair of stone. The higher the number, the higher it is                                                      |
| `place-chain`            | A long string for round beads, with the first bead on it                                                       |
| `place-helix`            | Two long strands that wind around each other, with short bars between them                                     |
| `place-penguin`          | A grown penguin on a wooden stand                                                                              |
| `place-eggs`             | A nest of stones with three eggs                                                                               |
| `place-slope`            | A path from left to right. It goes up, stays level or goes down                                                |
| `place-even-steps`       | Bars in a row. Each one is higher than the one before by the same amount                                       |
| `place-growing-steps`    | Bars in a row. Each one is 1.7 times as high as the one before                                                 |
| `place-belt`             | A belt that carries round metal parts under a camera                                                           |
| `place-ladder`           | A ladder at a brick wall, with a person on it                                                                  |
| `place-candles`          | A candle with a thin wick, a candle with a thick wick, and a ruler between them                                |
| `place-fog`              | Hills behind thick fog                                                                                         |
| `place-forest-road`      | A road through the woods. A deer stands beside it                                                              |
| `place-taxi`             | A street with houses, and a yellow taxi                                                                        |
| `place-hall`             | A hall with a stage and rows of red seats. Each row has more seats than the one before                         |
| `place-chimney`          | A factory with smoke above its high chimney, next to a village                                                 |
| `place-band`             | Three people play music on a stage. Others stand nearby and listen                                             |
| `place-fireworks`        | Many people on a dark field look up at fireworks                                                               |
| `place-big-shop`         | One very large shop. There is no other shop on the street                                                      |
| `place-bridge`           | A bridge that leads from one bank of a river to the other                                                      |
| `place-broken-bridge`    | A broken bridge. Its two halves end at different heights and do not meet                                       |
| `place-music-stand`      | A music stand with a sheet of music, and a cello                                                               |
| `place-twin-tiles`       | Two triangles of wood. They have the same shape and the same size                                              |
| `place-two-sizes`        | Two triangles of wood. They have the same shape, but one is twice as large                                     |
| `place-unlike-triangles` | Two triangles of thin rods that differ in shape and in size                                                    |
| `place-cable-tower`      | A tower, the ground in front of it, and a cable from its top to the ground. Two of the three sides are colored |
| `place-carer`            | A person in work clothes, beside a cart                                                                        |
| `place-dawn`             | A street with a house and a lamp post, early in the morning. The sun comes up                                  |
| `place-van`              | The back of a van. Its doors stand open                                                                        |
| `place-flags`            | A lawn with a small fountain and up to two flags                                                               |
| `place-congress`         | A long white building with columns and a high dome                                                             |
| `place-white-house`      | A white house with four columns in front of its door                                                           |
| `place-court`            | A building with wide steps and high columns. Brass scales stand on its roof                                    |
| `place-courtroom`        | A judge behind a high desk, and a person at a table on each side                                               |
| `place-locked-house`     | A house with a lock on its door                                                                                |
| `place-vitals`           | A screen on a stand. A green line goes across it                                                               |
| `place-speech`           | A person in bed, with a large speech bubble                                                                    |
| `place-cooler`           | A tall cooler with two glass doors                                                                             |

| `equipment`             | What the learner sees                                                           |
| ----------------------- | ------------------------------------------------------------------------------- |
| `thing-pumps`           | A strong wooden box with a pump in it                                           |
| `thing-filters`         | A cardboard box with three round filters                                        |
| `thing-foam`            | A light box full of soft white blocks                                           |
| `thing-bent-post`       | A blue steel post of a rack. It is bent inward near the floor                   |
| `thing-dock-door`       | A high wall with a wide door. The door is open, and behind it is only air       |
| `thing-trailer`         | A long trailer with a wedge of wood in front of its wheels                      |
| `thing-raised-forks`    | A forklift holds its forks high in the air. A person with a broom is below them |
| `thing-forklift`        | A forklift carries a box just above the floor                                   |
| `thing-full-rack`       | One level of a rack with three large boxes side by side                         |
| `thing-bells`           | A tray with bicycle bells                                                       |
| `thing-spokes`          | A bundle of long thin steel spokes                                              |
| `thing-brake-pads`      | Two pairs of black brake pads                                                   |
| `thing-locks`           | Two bicycle locks with a steel bow                                              |
| `thing-bike-frame`      | A bicycle frame without wheels                                                  |
| `thing-glue`            | A small box with three tubes of glue                                            |
| `thing-gauge`           | A round gauge with a needle, on a stand. Its needle shows no real value         |
| `thing-hand-wheel`      | A red wheel that is turned by hand to open or close a valve                     |
| `thing-pill-bottle`     | A plastic bottle with a white cap, for tablets or capsules                      |
| `thing-liquid-bottle`   | A tall bottle for a liquid medicine                                             |
| `thing-drop-bottle`     | A small bottle with a long tip that lets out single drops                       |
| `thing-label`           | A long printed label that comes off its roll                                    |
| `thing-thermometer`     | A thermometer on a post. Its reading is on the plate                            |
| `thing-drain`           | A gray pipe that sticks out of a bank. Brown water runs out of it               |
| `thing-vine`            | A tree trunk with a thick vine wound around it up to the top                    |
| `thing-willow`          | A young willow with thin branches that hang down, and low herbs around it       |
| `thing-net`             | Two small plants, each inside a tube of net                                     |
| `thing-tower`           | A high wooden tower with a ladder and a small roof                              |
| `thing-lawn`            | A flat square of short green grass                                              |
| `thing-moose`           | A large brown moose with wide antlers. It stands in deep snow                   |
| `thing-wolf`            | A gray wolf that runs with its head low                                         |
| `thing-fir`             | A young fir. Its lower branches are bitten off on one side                      |
| `thing-owls`            | Two owls on the two ends of one branch                                          |
| `thing-weeds`           | Three small carrots with high weeds around them                                 |
| `thing-pine-roots`      | A pine on a block of soil that is cut open. White threads run around its roots  |
| `thing-bee`             | A bee on a large yellow flower                                                  |
| `thing-fallen-trees`    | Three trunks that lie on a slope, all in the same direction                     |
| `thing-crust`           | Gray silt with a thin black skin on it                                          |
| `thing-moss`            | Flat green cushions on wet stones                                               |
| `thing-alder`           | A thick bush with many stems and round leaves                                   |
| `thing-spruce`          | A dark spruce with thick branches down to the ground                            |
| `thing-hemlock`         | A small hemlock with a bent tip between two tall trunks                         |
| `thing-sailboat`        | A small sailboat with one white sail                                            |
| `thing-swing`           | A swing with two seats on chains                                                |
| `thing-pond`            | A round pond with stones around it and two ducks                                |
| `thing-garden`          | A small garden with three rows of flowers                                       |
| `thing-fish`            | A greenish fish on two short pins                                               |
| `thing-bus`             | A yellow bus                                                                    |
| `thing-street-sign`     | A green street sign on a post                                                   |
| `thing-building`        | A brick building with two rows of windows                                       |
| `thing-rider`           | A person with a brown bag                                                       |
| `thing-hands`           | Two framed photos, each of one open hand                                        |
| `thing-paper-birds`     | Folded paper birds that hang from a wooden bar on thin threads                  |
| `thing-speaker`         | A wooden box with two round loudspeakers                                        |
| `thing-picture`         | A picture of a red bird in a wooden frame                                       |
| `thing-phone`           | A cell phone in a stand. Its screen is on                                       |
| `thing-price-tag`       | A price tag on a red string. No number stands on it                             |
| `thing-calendar`        | A desk calendar with rows of small squares                                      |
| `thing-key`             | A brass key                                                                     |
| `thing-hammer`          | A hammer with a wooden handle                                                   |
| `thing-server`          | A black computer cabinet with small green lights                                |
| `thing-disk`            | An open hard disk with a round shiny plate                                      |
| `thing-clipboard`       | A sheet of paper with writing, on a clipboard                                   |
| `thing-id-card`         | A card with a small picture of a person and some lines beside it                |
| `thing-coins`           | Three piles of coins                                                            |
| `thing-portrait`        | A picture of a person in a frame, without a face                                |
| `thing-clip`            | Thin bars, some high and some low, that stand for a sound                       |
| `thing-stud-wall`       | A wooden frame for a wall, before the sheets go on                              |
| `thing-open-wall`       | A wooden frame with a wire and a pipe in it                                     |
| `thing-wire`            | A roll of yellow cable beside an outlet                                         |
| `thing-heating`         | A radiator with a copper pipe                                                   |
| `thing-paint`           | An open can of paint and a roller                                               |
| `thing-carpet`          | A carpet. Half of it is rolled up                                               |
| `thing-cabinet`         | A cabinet with two doors                                                        |
| `thing-drywall`         | A stack of large flat sheets                                                    |
| `thing-sofa`            | A sofa with a box and a lamp beside it                                          |
| `thing-food-trays`      | Two stacks of trays. `tacos` and `noodles` say how many of each                 |
| `thing-beam-bridge`     | A flat bridge on two posts                                                      |
| `thing-rope-bridge`     | A bridge that hangs on ropes between two towers                                 |
| `thing-arch-bridge`     | A bridge with an arch below it                                                  |
| `thing-truss-bridge`    | A bridge with a frame of triangles on its sides                                 |
| `thing-councillor`      | A person with a red folder in front of a high door                              |
| `thing-old-woman`       | An old woman with gray hair and a cane, on a bench                              |
| `thing-baker`           | A baker with a white hat, behind loaves of bread                                |
| `thing-water-glass`     | A glass of water under a tap                                                    |
| `thing-old-pipe`        | An old gray pipe in an open trench                                              |
| `thing-river`           | A river that flows past a border post                                           |
| `thing-opening-hours`   | A clock above an open door                                                      |
| `thing-crossing-guard`  | A person in a yellow vest holds up a red sign on a road                         |
| `thing-raised-crossing` | A crossing with white stripes. It is higher than the road                       |
| `thing-high-bridge`     | A bridge high over a road, with an elevator on one side                         |
| `thing-slug`            | Two brown slugs on a leaf                                                       |
| `thing-lettuce`         | A head of lettuce and a fork                                                    |
| `thing-straw-bed`       | Two garden beds. Straw covers the soil of one of them                           |
| `thing-grow-lamp`       | A lamp on a stand above a table, with a round timer                             |
| `thing-measured-plants` | A row of young plants, with a ruler beside them                                 |
| `thing-seed-tray`       | A tray with twelve young plants                                                 |
| `thing-seedling`        | One young plant in a small pot                                                  |
| `thing-snacks`          | An apple, a cookie and a carton of milk                                         |
| `thing-records`         | A thick book of records. A wet umbrella lies beside it                          |
| `thing-walker`          | Two students who walk past a tree                                               |
| `thing-coin`            | A large coin that stands on its edge                                            |
| `thing-adelie`          | A small penguin with a black head. A white ring goes around its eye             |
| `thing-gentoo`          | A tall penguin with an orange bill and a white band over its head               |
| `thing-cold-fridge`     | A white cylinder that hangs from a frame. Golden plates are inside              |
| `thing-lasers`          | A metal table with a laser and two mirrors. A red beam goes between them        |
| `thing-circuit-board`   | A green board with chips and golden lines                                       |
| `thing-lab-computer`    | A computer. A cable goes from it to a measuring device                          |
| `thing-blackboard`      | A blackboard full of lines of chalk                                             |
| `thing-chip`            | A square chip with golden legs, below a microscope                              |
| `thing-cooling-worker`  | A person beside a large fan and two pipes                                       |
| `thing-phone-repairer`  | A person at a table with an open phone and a soldering iron                     |
| `thing-web-writer`      | A person at a desk with a wide screen                                           |
| `thing-old-phones`      | A box with three phones, and a price tag                                        |
| `thing-coats`           | Three thick coats on a rail                                                     |
| `thing-foreign-money`   | Piles of coins and bills in front of a palm tree                                |
| `thing-bananas`         | A crate full of bananas                                                         |
| `thing-potatoes`        | A sack and a pile of potatoes                                                   |
| `thing-plumber`         | A person with a wrench beside a pipe                                            |
| `thing-truck`           | A truck with a box on its back                                                  |
| `thing-cargo-ship`      | A ship with containers on its deck                                              |
| `thing-customs`         | A booth with a barrier and an officer                                           |
| `thing-crane`           | A crane at a dock. A container hangs from it                                    |
| `thing-storm-ship`      | A ship that leans in high waves, below a dark cloud                             |
| `thing-boxes`           | A pile of cardboard boxes                                                       |
| `thing-lamps`           | Three lamps with steel shades                                                   |
| `thing-floor-scale`     | A box on a scale                                                                |
| `thing-origin-box`      | A box with a round label and a small globe                                      |
| `thing-invoice`         | A long sheet of paper with a sum at the end, and a calculator                   |
| `thing-nurse`           | A nurse beside a bed                                                            |
| `thing-electrician`     | A person on a ladder at a lamp                                                  |
| `thing-solar-installer` | A person beside a solar panel                                                   |
| `thing-small-town`      | Four houses at a street                                                         |
| `thing-trainees`        | Five people with yellow helmets                                                 |
| `thing-hot-roof`        | A person on a roof, below a large sun                                           |
| `thing-laptop`          | An open laptop                                                                  |
| `thing-film`            | A dark sheet with light bones on it                                             |
| `thing-padlock`         | A brass padlock                                                                 |
| `thing-plug`            | A white plug at the end of a cable. It is pulled out                            |
| `thing-bead`            | A round bead on a thin rod                                                      |
| `thing-photos`          | A pile of photos of a round metal part                                          |
| `thing-tank`            | A glass tank with water, and a pipe above it                                    |
| `thing-bowl`            | A bowl of soup with steam above it                                              |
| `thing-panes`           | Four panes of glass in a row, with a beam of light in front of the first one    |
| `thing-snowman`         | A snowman with an orange nose                                                   |
| `thing-high-swing`      | A swing. Its seat is far out to the side, high above the ground                 |
| `thing-ladder`          | A wooden ladder                                                                 |
| `thing-fence`           | A fence with wire between wooden posts                                          |
| `thing-door`            | A wooden door in a wall. It is shut                                             |
| `thing-warning-sign`    | A yellow sign on a post, with an exclamation mark                               |
| `thing-tunnel`          | A road on a bank of earth, with three round tunnels under it                    |
| `thing-green-bridge`    | A wide bridge with grass and trees on it, over a road                           |
| `thing-newspaper`       | A folded newspaper                                                              |
| `thing-mill`            | A brick mill with a water wheel at a river                                      |
| `thing-night-truck`     | A truck with a long blue box                                                    |
| `thing-bread`           | Three loaves of bread on a board                                                |
| `thing-dike`            | A high green bank between the sea and a small house                             |
| `thing-beacon`          | A white tower with a light, on rocks in the sea                                 |
| `thing-ferry`           | A white ferry with a row of windows                                             |
| `thing-pipes`           | A pile of steel pipes                                                           |
| `thing-sheet`           | A sheet with two lines of music                                                 |
| `thing-metronome`       | A wooden metronome with an arm that swings                                      |
| `thing-microphone`      | A microphone on a short stand                                                   |
| `thing-triangle`        | A flat triangle of wood                                                         |
| `thing-rope`            | A coil of rope                                                                  |
| `thing-bed`             | A bed with a pillow and a blue blanket                                          |
| `thing-car`             | A small red car. One of its windows is open                                     |
| `thing-cup`             | A cup of hot coffee on a saucer                                                 |
| `thing-parcel`          | A parcel with a label                                                           |
| `thing-map`             | A folded map with a red line on it                                              |
| `thing-pole`            | A pole with red and white stripes, for measuring heights                        |
| `thing-suitcase`        | A brown suitcase with two locks                                                 |
| `thing-protest-sign`    | A white sign on a stick, with red writing                                       |
| `thing-gavel`           | The wooden hammer of a judge                                                    |
| `thing-law-book`        | A thick red book                                                                |
| `thing-half-bridge`     | A bridge over a river. Its middle is missing                                    |
| `thing-cloud`           | A dark cloud with lightning over high waves                                     |
| `thing-two-chairs`      | A table with two chairs. A person sits on one of them                           |
| `thing-tractor`         | A green tractor                                                                 |
| `thing-window`          | A window. One side of it stands open                                            |
| `thing-bucket`          | A steel bucket with pieces of ice in water                                      |

### For counting, measuring and algebra

Each of these has a value that a check can read. The learner reads what a setting does in words too, such as "3 rows of 4", so a task also works without the picture.

| `equipment`                                  | What it is, and what checks can use                                                                                                                                                                                                                                                                                                                                     |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `base-ten`                                   | `values`: `cubes`, which is 1, 10, 100 or 1000, for a small cube, a rod, a flat or a large cube. Add `value` when a block stands for something else, such as 0.1 for a rod when the flat is one whole                                                                                                                                                                   |
| `coin`, `bill`                               | `values`: `cents`, such as 25 or 500. Coins of 1, 5, 10, 25 and 50 cents have their true sizes next to each other. Name each one, such as "Dime". Nothing is written on them                                                                                                                                                                                            |
| `mat`                                        | Up to 24 pieces go on it. `total` is what its blocks are worth together, and `cents` is the money on it. A `tray` has both too                                                                                                                                                                                                                                          |
| `shape-piece`                                | `values`: `sides`, from 3 to 12, or 0 for a circle, and 4 unless set. All sides are equal. With 4 sides, `width` makes it longer than it is high, such as 2                                                                                                                                                                                                             |
| `tile-grid`                                  | The learner sets `rows` and `columns`, from 1 to 12. It gives `area` and `perimeter`. With `layers` in its `values`, from 2 to 6, it has cubes in place of tiles, the learner also sets `high`, and it gives `volume`                                                                                                                                                   |
| `number-line`                                | `values`: `from`, `to` and `step`, which are 0, 10 and 1 unless set. For thirds or sixths use `parts` in place of `step`, such as 3, and the numbers are written as fractions. `start` for where the marker is first, and `label-every` for which numbers are written. At most 11 are. The learner sets `at`. For a fraction, check a small range, such as 0.33 to 0.34 |
| `clock`                                      | The learner sets `hour`, from 1 to 12, and `minute`, in fives. `values`: `minute-step` 1 for single minutes, and `start-hour`                                                                                                                                                                                                                                           |
| `pan-balance`                                | The learner sets `left-bags`, `left-ones`, `right-bags` and `right-ones`, from 0 to 12. `values`: `bag`, the weight of each bag, 3 unless set, and `start-left-bags` and so on for what is in the pans first, also at most 12. `balanced` is true when both sides weigh the same                                                                                        |
| `cube`, `square-pyramid`, `triangular-prism` | The learner sets `fold`, from 0 for flat to 100 for closed, in steps of 25. The learner reads how the faces lie when it is flat and how the edges run when it is closed                                                                                                                                                                                                 |
| `cylinder`, `cone`, `sphere`                 | To look at, pick up and sort                                                                                                                                                                                                                                                                                                                                            |

- **Make a number**: a `place` step with the blocks as `target`, the mat as `to` and a range on `total`. Give a step for each kind of block, with a range that goes up: 200, then 230, then 234. The stage must be `"ordered": true`, because 200 cannot be read any more once the rods are on. For a stage in any order, check `placed` for each kind of block. Set out more blocks than are needed.
- **Set a time**: two steps, one for `hour` and one for `minute`. The hour hand moves on with the minutes, as on a real clock.
- **Solve an equation**: for 2 bags and 3 = 9, take 3 from each side in two steps, and then set each side to one bag and what it weighs. One bag is not named anywhere, so ask for the answer in the reflection or on a number line.
- A balance that is level at the start says so. Ask for a change on both sides, not only for `balanced`.
- The numbers of faces, edges and corners are never told, so a question about them can follow the lab. A step cannot ask for them.
- Other starting values are not read. A tile grid always starts with 1 row of 1.

### Graphs

A `graph-board` is a sheet with two axes. What the learner can move on it comes from its `values`. It has one point unless they name something.

| `values`                                            | What the learner sets, and what checks can use                                                                                                                                                                              |
| --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `x-from`, `x-to`, `x-step`, and the same for `y`    | The axes, from -10 to 10 in steps of 1 unless set. Everything on the graph moves by these steps                                                                                                                             |
| `points`: 0 to 4                                    | Points A to D. `x1` and `y1`, `x2` and `y2`, and so on                                                                                                                                                                      |
| `join`: 1                                           | With 2 points, a line through both. It gives `join-slope`, `join-start`, which is its height at 0, and `length`, the distance from A to B                                                                                   |
| `join`: 2                                           | With 3 or 4 points, a shape. It gives `area` and `perimeter`. When two sides cross, `area` is `none` and no check on it passes                                                                                              |
| `join`: 3                                           | With 2 points, a ray from A through B and on to the edge of the grid, with an arrow. It gives `join-slope` and `join-start`                                                                                                 |
| `join`: 4                                           | With 2 points, a line segment from A to B. It gives `join-slope`, `join-start` and `length`                                                                                                                                 |
| `join-2`: 1, 3 or 4                                 | With 4 points, the same for C and D, also beside a `join` of A and B. It gives `join-slope-2` and `join-start-2`, and `length-2` unless it is a ray                                                                                                |
| `lines`: 1 or 2                                     | `slope` and `start`, and `slope-2` and `start-2`. Two lines give `cross-x` and `cross-y`. `slope-step` is 0.5 unless set. Slopes go from -10 to 10, and further when the axes need it, such as 0 to 600 miles over 10 hours |
| `curve`: 1                                          | A parabola: `vertex-x`, `vertex-y` and `stretch`, from -5 to 5. `stretch-step` is 0.25 unless set                                                                                                                           |
| `curve`: 2                                          | Growth or decay: `first`, the height at 0, and `factor`, which it is multiplied by for each 1 across, up to 4. `factor-step` is 0.1 unless set. Growth of 5% needs 0.05. Count years from 0, not from 1900                  |
| `curve`: 3                                          | A wave: `height`, `period` and `middle`, with angles in full turns, not degrees                                                                                                                                             |
| `tangent`: 1                                        | With a curve, a line that touches it. The learner sets `at`, and `steepness` is the slope there                                                                                                                             |
| `dot-1-x`, `dot-1-y`, up to 20                      | Dots that are drawn already. They have to be on the grid. With a line or a curve, `miss` is how far they are above or below it on average. With two lines, it is about the first                                            |
| `given-slope`, `given-start`                        | A dashed line that is drawn already. With a point, `on-line` is true when point A is on it. The page also says whether the point is above or below                                                                          |
| `given-stretch`, `given-vertex-x`, `given-vertex-y` | A dashed parabola that is drawn already, also with `on-line`                                                                                                                                                                |

Any setting can start somewhere else with `start-` and its name, such as `start-x1` or `start-slope`.

```json
{
  "id": "graph",
  "name": "Graph of the taxi fare",
  "equipment": "graph-board",
  "values": { "x-from": 0, "x-to": 10, "y-from": 0, "y-to": 30, "lines": 1, "slope-step": 1 }
}
```

- Each setting is a step of its own. To place a point, ask for how far across first and then how far up.
- To read a line, give it with `given-slope` and `given-start`, and ask for `on-line`, or for the height at 0. Someone who cannot see the graph is told up to five places it goes through, with the height at 0 and the turning point among them. Use lines that go through whole steps.
- To fit a line to data, check a range on `slope`, then on `start`. The page says how many dots are above and below.
- The learner reads where two lines cross, as others see it. Ask for the lines, or for what the crossing means.
- Name the graph after what it shows. The axes have no names of their own, so say in the instruction what goes across and what goes up.
- For a ray that points one way, check the points. Two points on an upright ray have the same number across, and `join-slope` is `none` there. The page says which way the ray goes, such as "straight up", and not that it is perpendicular to anything.

A `bar-chart` has `bars` in its `values`, from 1 to 8 and 4 unless set, `most` for the highest number and `step`. The learner sets `bar-1`, `bar-2` and so on. It gives `total` and `mean`. The bars have numbers, so say in the instruction what each one is.

### Draw an angle

A `protractor-board` is a sheet with a protractor on a corner point. A green ray lies on a zero of the protractor and stays there. The learner turns the red ray by single degrees and reads the scale. A step asks for `angle`, the size of the angle between the rays, from 0 to 180.

| `values`      | What it does                                                                    |
| ------------- | ------------------------------------------------------------------------------- |
| `opens-left`  | 1 when the green ray points to the left. Then the outer scale counts            |
| `start-angle` | The angle at the start, 90 unless set. Choose one that is not right for the step |

```json
"materials": [
  { "id": "protractor", "name": "Protractor", "equipment": "protractor-board", "values": { "opens-left": 1 } }
]
```

```json
{
  "id": "draw-48",
  "instruction": "The green ray points to the left. Turn the red ray, so that the angle is 48 degrees.",
  "action": "set",
  "target": "protractor",
  "check": { "type": "range", "property": "angle", "min": 47, "max": 49 },
  "feedback": "Start at the 0 where the green ray lies, and count up on that scale."
}
```

- The board never says how large the angle is, not even at a close look. The learner reads where the red ray crosses both scales, such as "8 marks past 40 on the inner scale, 2 marks past 130 on the outer scale". Which scale counts is for them to find out. Tell the size in the step that comes after.
- With the green ray on the right, the inner scale counts. For practice with both scales, set out two boards, one for each side.
- A range of one or two degrees on each side is fair, because the marks are close. A round picture in a corner of the sheet shows them larger.

### Pictures, letters and words

For learners who cannot read yet. The screen of a lab reads its goal, steps, hints and feedback aloud for them by itself (grades K to 2, or when it is switched on in the settings). The button Read aloud repeats the step with the feedback and the hints on the page.

| `equipment`   |                                                                                                                                                                                       |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `picture-…`   | A card with a drawing, from the list below                                                                                                                                            |
| `letter-tile` | A wooden tile. `"values": { "letter": 2 }` is a b, up to 26 for z. `"capital": 1` makes it a capital                                                                                  |
| `word-card`   | A card that shows the part of its name in quotation marks, or else its whole name: `"name": "Word “dog”"` shows dog                                                                   |
| `beat-block`  | A block with a word for a sound, as long as the sound: `"values": { "beats": 1, "sounds": 2 }`. With 0 sounds it is an empty frame, for silence. It reads and checks as a `word-card` |
| `tone-bar`    | A metal bar with a letter, longer for a lower note. `values` as for a `letter-tile`, and it checks as one                                                                             |
| `row`         | A long rack for up to 10 of these. A new one goes to the right end, and the learner moves it with its setting `position`                                                              |
| `number-card` | A card with a `number` from 0 to 20, and a field for up to 20 pieces of `counter`                                                                                                     |
| `number-pond` | The same as a pond, for up to 20 pieces of `duck`                                                                                                                                     |
| `tray`        | For sorting. Give each tray a name such as "Begins with b"                                                                                                                            |

Pictures: `picture-apple`, `picture-ball`, `picture-banana`, `picture-bed`, `picture-bee`, `picture-bell`, `picture-bird`, `picture-boat`, `picture-book`, `picture-box`, `picture-bread`, `picture-bus`, `picture-car`, `picture-carrot`, `picture-cat`, `picture-cloud`, `picture-cup`, `picture-dog`, `picture-drum`, `picture-duck`, `picture-egg`, `picture-fish`, `picture-flower`, `picture-frog`, `picture-hat`, `picture-house`, `picture-key`, `picture-kite`, `picture-leaf`, `picture-moon`, `picture-nest`, `picture-pig`, `picture-rain`, `picture-rainbow`, `picture-rock`, `picture-seed`, `picture-snake`, `picture-snow`, `picture-sock`, `picture-sprout`, `picture-star`, `picture-sun`, `picture-tree`, `picture-umbrella`.

A check can read these:

| Property                                                |                                                                                               |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `order` of a `row`                                      | The ids of the materials from left to right, such as `"seed-sprout-tree"`, or `"none"`        |
| `spells` of a `row`                                     | What its letters and words say, in small letters: `"cat"`, or `"the-dog-runs"` for word cards |
| `pieces` of a `row`, a `number-card` or a `number-pond` | How many lie on it                                                                            |
| `matches` of a `number-card` or a `number-pond`         | True when there are as many counters as its number says                                       |
| `placed`                                                | How many pieces of one material lie on a tray                                                 |

- Name a picture by what it shows, such as "cat". The learner hears "Pick up the cat". When naming it is the task, call it "mystery picture" and set `"values": { "unnamed": 1 }`, because names and descriptions are read aloud. Then a learner who can't see the picture needs another way to do the task.
- **Use a `set` step for anything that takes several cards or counters**: `"action": "set"`, `"target"` the row or the number card, and a check on `order`, `spells`, `pieces` or `matches`. The learner lays and moves things freely, and it counts when they press Check. A `place` step with such a check counts the cards before the last as wrong tries, or ends by itself when the last counter lands.
- A tray that a later step uses should not be needed as a parking place in the step before.
- Don't check the `position` of a card. Check the `order` of the row.
- About 6 pictures lie side by side on a tray. More are laid on top.
- A drawing that is missing can be asked for in an issue. The drawings are code, so they need no license entry.

### Timelines and exhibitions

| `equipment`    |                                                                                                                                                                                     |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `timeline`     | A long board for 8 things, from the earliest on the left to the latest. With `"values": { "dates": 1 }` the learner can show the dates below the things                             |
| `gallery-wall` | A wall with 2 rows of 4 places. The learner moves a picture with its settings `column`, 1 to 4, and `level`, 1 for the upper row and 2 for the lower. On a taken place the two swap |
| `event-card`   | A card that shows the part of its name in quotation marks, or else its whole name                                                                                                   |
| `museum-…`     | A small copy of an [exhibit](museum.md#shapes), from the list below. Only for the timeline                                                                                          |
| `art-…`        | A framed picture, from the list below, in cool colors, or in warm ones with `"values": { "warm": 1 }`                                                                               |

- Objects: `museum-jar`, `museum-bowl`, `museum-tablet`, `museum-scroll`, `museum-book`, `museum-statue`, `museum-mask`, `museum-necklace`, `museum-tool`, `museum-boat`, `museum-pyramid`, `museum-temple`, `museum-house`, `museum-coin`, `museum-lamp`, `museum-globe`, `museum-helmet`, `museum-textile`, `museum-figurine`, `museum-machine`.
- Pictures: `art-landscape`, `art-still-life`, `art-city`, `art-waves`, `art-shapes`, `art-pattern`.
- [Picture cards](#pictures-letters-and-words) fit on both.
- `"values": { "year": -3100 }` dates a thing. Years BCE are negative. The learner hears a year only when the dates are shown, so write it into the name when it should be known.
- `"values": { "weight": 3 }` says how strongly a picture draws the eye. It is 1 unless set. Say in the lab what makes a picture strong, such as size, contrast or color, because the learner sees only which half of the wall draws the eye more.

| Property                                 |                                                                                                                                                                                         |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `in-order` of a `timeline`               | True when all things with a year are on it and no year is earlier than the one before. When some belong elsewhere, `"values": { "pieces": 3 }` of the timeline says how many are enough |
| `balanced` of a `gallery-wall`           | True when everything that can hang there does, or as many as its value `pieces` says, and both halves weigh the same                                                                    |
| `order` of either                        | The ids of the materials from left to right, on the wall row by row, or `"none"`                                                                                                        |
| `pieces` of either                       | How many are there                                                                                                                                                                      |
| `left-weight`, `right-weight`, `balance` | What each half of the wall weighs, and the left minus the right                                                                                                                         |

Use one `set` step on the timeline or the wall, as for a row: the learner arranges freely, and it counts when they press Check. Don't split it into two steps, because a step that is done is not looked at again.

To compare things, use a `tray` for each side with a name such as "Only in 1900" and "Then and now". Four to six objects or cards lie side by side on a tray, or two framed pictures.

### A town map

The learner lays out a town on a map with 6 columns, A to F, and 4 rows, 1 at the top. North is at the top. A new piece takes the first free square, and its settings `across`, 1 to 6, and `down`, 1 to 4, move it. On a taken square the two swap. After each move the learner reads where the piece is, what is beside it and how far it is from a home.

| `equipment`                                                                                      | What it is                                                                                                                                                             |
| ------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `town-map`                                                                                       | `values`: `river`, a column from 2 to 5 that a river fills. Nothing can go there, and a piece moves on to the other side. Bridges cross it, so distances do not change |
| `town-house`, `town-apartments`                                                                  | Homes                                                                                                                                                                  |
| `town-school`, `town-shop`, `town-library`, `town-hospital`, `town-fire-station`, `town-station` | Services. The last one is a train station                                                                                                                              |
| `town-park`, `town-forest`, `town-farm`, `town-factory`                                          | Other uses of land                                                                                                                                                     |

| Value of the map                                  | What it is                                                                                                                                                                                                       |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pieces`                                          | How many pieces are on it                                                                                                                                                                                        |
| `farthest-<kind>`, such as `farthest-park`        | Blocks from the home that is farthest from one to its nearest one, or 99 while there is no home or none of this kind. For "every home is at most 2 blocks from a park", use a `range` with `"min": 1, "max": 2`  |
| `nearest-<kind>`, such as `nearest-factory`       | Blocks from a factory to the nearest home, or 0 while one is missing. For "no home is closer than 3 blocks to the factory", use a `range` with `"min": 3, "max": 90`. Never let 0 pass, or an empty map does too |
| `<kind>-from-<other>`, such as `school-from-park` | The way from the park to the school: `north`, `northeast` and so on, or `none` while there is not exactly one of each. North is straight up, and northeast is anywhere up and to the right                       |

`<kind>` is the id without `town-`, such as `fire-station`. Distances count along the streets. A step checks one value, so give a plan with two rules two steps, and add a last step on `pieces` that says to look at the whole map again. A step that is done is not looked at again.

### Programs

A `program-board` has a grid with a robot and a row of places for blocks. The learner puts blocks on it and switches the robot on.

| `values` of the board                    |                                                                                                                    |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `columns`, `rows`                        | From 2 to 8, and 5 unless set. Squares have names such as C2: the third column, and the second row from the bottom |
| `start-column`, `start-row`, `start-way` | Where the robot starts, A1 unless set. `start-way`: 0 is up, 1 right, 2 down and 3 left                            |
| `goal-column`, `goal-row`                | The goal. There is none unless set                                                                                 |
| `wall-1-column`, `wall-1-row`, up to 20  | Squares the robot can't go to                                                                                      |
| `gem-1-column`, `gem-1-row`, up to 20    | Gems to pick up                                                                                                    |

| Blocks                                       | What the robot does                                                                    |
| -------------------------------------------- | -------------------------------------------------------------------------------------- |
| `block-forward`, `block-left`, `block-right` | Goes one square ahead, or turns on its square                                          |
| `block-pick-up`                              | Picks up the gem on its square                                                         |
| `block-repeat`                               | Does the blocks up to the end as often as the learner sets with `amount`, 2 to 9       |
| `block-repeat-until-goal`                    | Does them again and again. It looks for the goal before each round, and not inside one |
| `block-if-wall`, `block-if-gem`              | Does them only when it can't go ahead, or when there is a gem on its square            |
| `block-else`                                 | Between an if block and its end: what to do when the answer is no                      |
| `block-end`                                  | Closes the last repeat or if block. Give one for each                                  |
| `block-set-number`, `block-add-number`       | Its memory for one number. The learner sets `amount`                                   |
| `block-repeat-number`                        | Does the blocks up to the end as often as that number says                             |

A check on the board can read these after a `switch-on` step:

| Property         |                                                                                                             |
| ---------------- | ----------------------------------------------------------------------------------------------------------- |
| `at-goal`        | True when the program ended on the goal                                                                     |
| `program`        | The blocks in order, without `block-`, such as `"repeat-4-forward-end"`, or `"none"`. Also before it starts |
| `goal-blocks`    | How many blocks a program that reached the goal has, else `none`. Use a range to ask for a short program    |
| `square`, `path` | Where the robot is, such as `"c2"`, and all squares in order, such as `"a1-a2-b2"`                          |
| `gems`, `number` | Gems picked up, and the number in its memory                                                                |
| `crashed`        | True when it bumped into a wall or the edge                                                                 |
| `blocks`         | How many blocks are on the board, also before it starts                                                     |

- Give a `quantity` of each block, and a few more than are needed. The board has 16 places, and about 15 blocks fit beside it.
- A new block goes to the end. The learner moves it with its setting `position`. Any change sends the robot back to the start.
- To find a mistake in a program, let the learner build the one with the mistake first, in a stage of `place` steps with `"ordered": true`. Check `program` in each: `"forward"`, then `"forward-right"`, and so on. A `done` check is not enough, because it is true already when an earlier step has used the same block.
- A program with an open part does not start, and the learner hears which block it is. That is not a try, so the step stays open. One that does not end is stopped after 5000 steps.
- A wall on the square of the start, the goal or a gem is left out.
- With `block-if-wall`, both the edge and a wall count.

### Networks

A `network-board` has a phone, a laptop, four routers and two servers. A message takes the quickest way.

| The learner sets                                                      |                                                                                                            |
| --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `from`, `to`                                                          | `phone` or `laptop`, and `library` or `shop`                                                               |
| `lock`                                                                | The message is `open` or `locked`                                                                          |
| `hop`                                                                 | How many cables the message has passed, 0 to 5. It goes back to 0 when the message has to take another way |
| `home-north`, `home-south`, `north-south`, `north-east`, `south-east` | Each cable is `whole` or `cut`                                                                             |

A check can read `at`, the device the message is on: `phone`, `laptop`, `home`, `north`, `south`, `east`, `library` or `shop`. `path` is the whole way, such as `"phone-home-north-east-library"`. `cables` and `time` are how many cables that has and how many milliseconds it takes. `arrives` is true when the message has come to the receiver, and `can-read` is how many routers it has passed that could read what it says.

- `values` such as `"time-home-north": 40` change the time of one of those five cables.
- The total time is not told, so it can be asked for.
- What the model leaves out: a real message is cut into packets, which can take different ways, and routers know only part of the network. A lock hides what a message says, and not who it is for.

### Quantum circuits

A `quantum-board` has a line for each of 1 to 5 qubits. Every qubit starts as 0. The learner puts gate tiles on the board, which work from left to right, and switches the machine on to measure many times. The simulator is exact and runs on the device. Counts are drawn by chance from a fixed `seed`, so each learner gets the same ones. Every further run draws new ones.

Qubit 1 is the first digit of a result. `10` means that qubit 1 gave 1 and qubit 2 gave 0. Some software, such as Qiskit, writes the digits the other way round, so say so in a course that mentions it.

| `values` of the board              |                                                                                                                                                                                            |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `qubits`                           | From 1 to 5, and 2 unless set                                                                                                                                                              |
| `shots`                            | How many measurements the learner starts with: 1, 10, 100, 1000 or 4000. 1000 unless set                                                                                                   |
| `seed`                             | A whole number. Another one gives other counts                                                                                                                                             |
| `target-00`, `target-11` and so on | The state that `match` compares with, by the amount of each result. They need not add up to anything, so `1` and `1` are equal parts                                                       |
| `target-11-phase` and so on        | The phase of that part in degrees, 0 unless set                                                                                                                                            |
| `read-controls`                    | With 1 the learner can measure each qubit in the Z, X or Y direction, with the settings `read-1` to `read-5`: `z`, `x` or `y`                                                              |
| `flip-noise`, `phase-noise`        | The chance in percent, up to 50, that a step flips a qubit, or turns its phase by 180 degrees. It strikes each qubit that a tile works on                                                  |
| `noise-controls`                   | With 1 the learner can change both                                                                                                                                                         |
| `quiet-gates`                      | With 1 only wait tiles are noisy, and gates are perfect                                                                                                                                    |
| `hide-chances`                     | With 1 the chances and the spheres are covered until the machine runs, so the learner can say first what will happen. With 2 they stay covered, and only the counts tell about the chances |

| Tiles                                            | What the learner sets, beside `position`                                                               |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| `gate-x`, `gate-z`, `gate-h`, `gate-s`, `gate-t` | `qubit`                                                                                                |
| `gate-ry`, `gate-phase`                          | `qubit`, and `angle` from -180 to 180 degrees. `gate-phase` turns the phase of 1. It does what RZ does |
| `gate-cnot`, `gate-cz`                           | `control` and `qubit`, the target. They start as 1 and 2                                               |
| `gate-toffoli`                                   | `control`, `second-control` and `qubit`. They start as 1, 2 and 3                                      |
| `gate-wait`                                      | `qubit`. It does nothing for one step, and noise can strike                                            |
| `gate-mark`                                      | `result`, from 0 to 31, which it marks for a search by turning its phase by 180 degrees. 5 marks `101` |
| `gate-spread`                                    | Nothing. It is the second half of a search and mirrors all amounts at their average                    |

A tile can only be set to qubits that the board has. For a board with one qubit, tiles have no `qubit` setting.

`values` of a tile with the same names say what it starts with. `angle-step` is how far one step turns, 15 degrees unless set. With `result` the learner can't change which result a mark tile marks, and with `"hidden": 1` as well, no text says which one it is.

A check on the board can read these. All but the counts are there before the machine runs.

| Property                               |                                                                                                                                                                                                                                       |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `chance-00`, `chance-01` and so on     | The exact chance of each result, from 0 to 1                                                                                                                                                                                          |
| `count-00`, `count-01` and so on       | How often it came up, 0 before the machine runs                                                                                                                                                                                       |
| `taken`                                | How many measurements were made, 0 before the machine runs                                                                                                                                                                            |
| `match`                                | How close the state is to the target, from 0 to 1, or `none` without a target. Measuring in another direction does not change it. The board shows it to the learner in a lab, unless the chances are covered. It never does in a test |
| `gates`, `depth`                       | How many gates there are without wait tiles, and how many steps all tiles take, wait tiles too, when those on different qubits work at the same time                                                                                  |
| `circuit`                              | All tiles in order, such as `"h-1-cnot-1-2"`, with the angle before the qubits, as in `"ry-60-1"` or `"ry--60-1"`. A mark tile is only `mark`                                                                                         |
| `theta-1`, `phi-1` and so on           | Where the arrow of a qubit points, in degrees. `theta` is 0 for 0 and 180 for 1. `phi` is the phase, above -180 and up to 180, and 0 when the arrow is upright. Both are `none` when the qubit has no direction                       |
| `length-1` and so on                   | How long the arrow is. It is 1 for a qubit with a state of its own, and 0 for one half of a Bell pair                                                                                                                                 |
| `entangled-1-2` and so on, lower first | True when these two qubits alone are entangled. In a GHZ state of three qubits no two of them are, so check `match` there                                                                                                             |

- For a circuit that the learner designs, use one `switch-on` step on the board and check `match`, a chance or a count. In the content tests, add a circuit under the id of the step to `CIRCUITS` in `tests/content/play.ts`.
- Give a range for a count, wide enough for chance: with 1000 shots, a chance of one half gives 450 to 550 nearly always.
- A gate with the same qubit twice is left out until the learner puts it right, and they hear so. The machine does not start and `match` is `none`, but the chances of the other gates can be read. So check a circuit with `switch-on` first.
- The board has 16 places. With 5 qubits it draws 16 of the 32 results, the likeliest ones. The spheres and the text beside them show the state at the end of the circuit.
- What the model leaves out: errors when reading a qubit, qubits that fall back to 0 by themselves, and measuring in the middle of a circuit. Gates on real machines also differ from each other in how good they are.

### Simulations

A `simulation-board` works out one amount step by step, such as the foxes in a valley year by year or the warmth in a house hour by hour. The learner sets what the course leaves open and switches the simulation on. A line grows on a screen, and the words beside it tell the same. After a change the line stays as a pale one, so two runs can be compared. Everything runs on the device. Chance comes from a fixed `seed`: each learner gets the same runs, and every further run draws new ones.

```json
{
  "id": "valley",
  "name": "Fox valley",
  "equipment": "simulation-board",
  "values": {
    "start": 40, "steps": 30, "grow": 30, "room": 120,
    "lose": 28, "open-lose": 1, "lose-max": 40, "cost-lose": 2,
    "spread": 1, "runs": 100, "limit": 10
  },
  "names": { "amount": "foxes", "step": "year", "lose": "foxes that die on the road", "money": "thousand dollars" }
}
```

In each step the board does this, in this order. A rule without a value is off.

| Rule                  | What it does                                                                                                                                       |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `start`               | The amount at the start, 100 unless set                                                                                                            |
| `grow`                | Percent of the amount that comes                                                                                                                   |
| `room`                | The most there is room for. `grow` gets smaller the closer the amount comes to it, and above it the amount shrinks                                 |
| `add`                 | A fixed number that comes                                                                                                                          |
| `lose`                | Percent of the amount that goes                                                                                                                    |
| `rest`                | The level that `lose` goes toward, 0 unless set. For a warm house it is the temperature outside, and `lose` is a percentage of the difference      |
| `take`                | A fixed number that is taken, such as a catch. No more than there is                                                                               |
| `harm`, `harm-chance` | Percent of the amount that is lost in a bad step, and the chance in percent that a step is a bad one                                               |

`grow`, `add` and `lose` are all worked out from the amount at the start of the step.

| Other `values`                         |                                                                                                                                                    |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `steps`                                | How many steps a run has, up to 200. 20 unless set                                                                                                 |
| `open-lose` and so on                  | With 1 the learner can change this rule. It needs a value to start with. `start` can be open too                                                    |
| `lose-min`, `lose-max`, `lose-step`    | What the learner can choose from. Unless set, percentages go from 0 to 100 and numbers from 0 to twice the value, by steps of 1. The steps have to end on the max                    |
| `cost-lose`                            | The price of changing an open rule by 1, up or down, from the value in the course. It is paid once, not in each step                               |
| `limit`                                | A line that must not be crossed. When `start` in the course is on or above it, a run fails below it. Otherwise it fails above it. For a species that dies out, use 1                                 |
| `spread`                               | With 1 growth, loss and harm are drawn one by one, and amounts are whole numbers. Use it for what is counted, with whole numbers for `start`, `add` and `take`, and without `rest`                   |
| `runs`, `open-runs`                    | 1, 10 or 100 runs at once. With `open-runs` the learner chooses, and a check reads `runs` as text, such as `"100"`. Only with chance, because all runs are the same without it                        |
| `seed`                                 | A whole number. Another one gives other runs                                                                                                       |

`names` says what a rule is called, by its id. `amount`, `step`, `unit`, `money` and `limit` can have names, too. Write a name so that it fits into "Raise the … to 19 %" and "The line for … is at 40 in year 0". The content check finds values and names that the board does not know.

| Property                                                               | What a check can read. All but `cost`, `taken` and the settings are `none` before a run, and after a change until the next run |
| ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `end`, `lowest`, `highest`                                             | The amount at the end, and the lowest and highest of a run. The mean of all runs                                 |
| `failed`                                                               | How many percent of the runs crossed the limit. With one run, 0 or 100                                           |
| `cost`                                                                 | What the changes cost                                                                                            |
| `taken`                                                                | How many runs were made at once, 0 before a run                                                                  |
| `total-add`, `total-grow`, `total-lose`, `total-take`, `total-harm`    | What came and went over the whole run. The start with what came and without what went is the end                 |
| `lose` and so on                                                       | What the learner has set                                                                                         |

- When the learner may try many plans, use one `set` step with the hardest rule in `check`, such as `failed`, and the others in `given`, each with its own `feedback` and about the same board. Put a result that is `none` before a run in `check`, and `cost`, `taken` or a setting in `given`, or word the feedback so that it also fits a learner who has not run it yet. Runs are free, and Check says that this is the plan. Two steps for two rules could be passed with two different plans.
- A `switch-on` step with a check counts each run that does not pass as a wrong try. Use it when the learner knows the numbers. In an assessment the last run is the answer, so use `switch-on` with `given` there.
- The switch stays on after a run, so two `switch-on` steps right after each other are both done with one run. Let the learner change a number in between. Any change clears the results and switches it off.
- Results with chance differ from run to run. Try your numbers with several seeds and leave room in the range. Ask for `failed` only with a `limit` and with 100 runs.
- For a budget of energy, use `add` for what a heater gives, `lose` with `rest` for what goes through the walls, and `total-add` and `total-lose` to compare both. A close look at the board tells them, and the lowest and highest point.
- What the model leaves out: ages, seasons, two kinds that depend on each other, and anything that spreads over a map. Say in the lesson which of these matter for the real case, and give the source of your numbers.

`placed` works everywhere. It is how many pieces of the `target` are on the material in `to`.

## How steps are checked

- A step is done when its action was done and its check passes. A step whose result is already true when its turn comes is ticked off. When the room was like that from the start, it does not count as the learner's work.
- **Settings** (`set` with a value or range) count when the learner presses Check or goes on to the next thing. Passing through the right value is not enough. When the learner has only worked on a later part, a check is no miss of the open step. They hear that another part comes first, or, when they work alone and the later part is wrong, the words of that part. The same goes for a value that a later step of the stage asks for with the same control, once for each step, and for going on to a card or a tool before anybody has worked on the setting. Going on with a wrong setting is a miss of that setting. A check while nobody has worked on an open setting is no miss either, such as a second press after a step is done, or a press after a right card. They hear what comes next. So a setting that is wrong from the start and left as it is gets no `feedback`: say in the step that it has to be changed. An `order` with fewer cards than it needs is no miss, and the words don't say if the cards so far are right. A word that is spelled with a letter too few is a miss, and only an empty row is none. Someone who changed another setting of the thing reads that this is not what is asked for.
- **Several goes**: a step such as covering a strip or filling a beaker can take many actions. Getting closer is progress, and only going past the check is a wrong try.
- A check reads the `target`. For `place` with a `to`, it reads what the target was laid on first, such as how much of a card is covered.
- **Measuring** needs a new reading. Set things up first, then measure. When two things of one kind are compared, such as strips, `target` is the one that is measured and `with` the one in the hand. The other way around does not count, is no wrong try, and the learner is told to swap them, unless the step has `find`.
- Do not write `travel` steps. The learner can always walk around, and Show me where takes them there.
- **Order**: placing on, connecting, using, marking and switching on are refused when their step comes later. The learner hears what is first. Looking, picking up, walking, putting on gear, measuring, setting and switching off are always free, and so is doing a finished step again.
- **Looking** at something with a check counts at its turn, when the check is true while the learner looks. An earlier look does not count, and neither does an early look at something with `find`, except for a learner who works alone.
- **Sorting** in any order: a wrong place shows the `feedback` of the thing in the hand, also when another step comes first in the list. A thing without a step of its own is told that it does not belong there, if the place is right for several things. If the place is right for one thing only, the `feedback` of that step is shown, so write it about the place. After Check, the `feedback` is about the setting that was changed last, or the card on which something was put or taken away.
- **Finding** something is the task when a step has `"find": true`, such as "Only one rod weighs more than 100 g. Put it on the scale". The room then never points at the `target`. It points at the tool in `with` and, once the learner holds something, at the place in `to`. When the instruction names the thing to work on and not the tool, such as "Choose the tool that mends the battery", the tool is the answer. The room then points at the battery and says that the tool is to be found, as long as no other battery is there. In a stage without an order whose steps have different places, the place is the answer unless the instruction names it, and the room leads only to its station. The room sees this by itself, so such steps need no `find`. It counts the places of the steps in this stage, and no others. Name all of them or none in the instruction. Show me where leads only to the station, and for something in the hand of a stage without an order it helps with the step for that thing. In an `inspect` step, a look at a wrong one tells the learner so and is no miss, since looking is how one finds. It does not show the step's `feedback`. When other things are right as well, such as the trees in a park, list them in `also`. Name the wrong ones in no hint, and give each thing an `about` or a reading that tells it apart. Use it only for steps where the instruction does not name the thing.
- **Marks** on cards can be taken off again. In a practical task the marks at the end are the answer, so a mark on another card costs the step.
- **A wrong try** is one with the wrong tool, the wrong place, a mark on the wrong card or a value outside the check. The learner reads the `feedback` and tries again.

## Only the right things

A `place` step looks at its own card, so a wrong card on the same chart does not stop the lab. Say `"only": true` on the chart, tray or board when sorting is the task:

```json
{ "id": "animals", "name": "Animals chart", "equipment": "chart", "only": true }
```

- What belongs there is what the steps put there with `to`. With something that a later step moves on or picks up, the later step counts.
- A wrong card on a chart whose steps are done gets feedback at once, and counts as a wrong try of the last of those steps. While steps of the chart are open, the learner reads the `feedback` of the open step, as before.
- The lab ends only when nothing else lies there. The learner is told on which chart to look, and not which card. A right card that was moved away opens its step again.
- In a practical task, each thing that does not belong there costs one of the steps of that chart.
- One piece of each material is enough. When the number matters, check `placed` in the step. It is looked at again at the end, and other checks are not. The learner is told whether something is gone or there is too much.
- Leave it out where things may stay, such as spare parts on a bench.

## What has to stay as it is

Counters come from one pile, so a learner can take one from a box that was right already. Say `"stays": true` on a `place`, `connect`, `set`, `wear`, `switch-on` or `switch-off` step when its result must be so at the end, too:

```json
{
  "id": "pack-two",
  "instruction": "Put 4 buttons into box 2.",
  "action": "place",
  "target": "button",
  "to": "box-2",
  "check": { "type": "equals", "property": "placed", "value": 4 },
  "stays": true
}
```

- **A drawing or a row of cards stays by itself.** What a step sets on a `bar-chart`, `graph-board`, `protractor-board`, `tile-grid`, `grid-board`, `row`, `timeline` or `gallery-wall` has to be right at the end without `stays`, because the learner can change a bar by mistake while working on the next one. When a later step sets the same thing again, only the last one stays, and on a row any later step lays a new one. A step that asks for something worked out from several settings, such as an `area`, does not stay when a later step sets one of them, and the other way around. Say `"stays": false` when the learner may change it afterwards, such as a bar that shows a trial.
- Number lines, study models and dials do not stay by themselves. They mostly answer one question, and then the next.
- Use it when the same pieces go to several places, when more pieces could be added after the step was done, or when a card says that its number is right (`matches`).
- When something is put on a thing that was right and is not any more, the learner reads it at once. This is no wrong try. What was taken away is told at the end, because the learner may be on the way with it.
- The lab ends only when all these steps are right at the same time. A step that is not opens again, and a setting then waits for Check.
- A look at the end with `given` for the same boxes is not needed then. It would count a wrong try for each look.
- **Say it on what makes the end safe,** such as the breaker that stays off, the lock that stays on it, or the glasses that stay on until the last step. Without it, a learner can switch the breaker on again after the last look at it, and the lab still ends.
- Leave it out when a later step changes the same thing, such as one more counter on the same card. Say it on the later step.
- Test it: follow the lab, then undo an early step before the last one.

## A proof that ends

A reading says how things were when it was taken. A board that was dead is not proven dead any more once somebody has switched the breaker on, and a tested pipe joint is untested once it was taken apart. Say in `until` which things the proof depends on:

```json
{
  "id": "prove-dead",
  "instruction": "Measure the board, to show that it is dead.",
  "action": "measure",
  "target": "board",
  "with": "meter",
  "check": { "type": "equals", "property": "voltage-at-feed", "value": 0 },
  "until": ["panel"]
}
```

It is for `measure`, `inspect` and `use` steps, and it needs at least one of these:

- **A `require-before` hazard whose `step` is the proof.** Say in `before` which work needs it, such as connecting the black wire. When the learner does this work again after the breaker was switched, or takes that wire off, the hazard stops them until they have measured the board dead again. Add a hazard for each step whose work needs the proof.
- **`"stays": true`.** At the end, a proof that has ended opens again, and the learner has to show it once more. In a practical task the step earns nothing. Use it on the last test of a board, or on a pressure test with the pipes in `until`.

What ends a proof is a deed on one of the things: it is set, switched, used on, marked, put on something or taken off it. Connecting something to it counts, and so does taking that off. Looking at it, measuring it, or laying a lock on it does not. Switching off, on and off again ends it, although all looks the same.

`until` can also name an earlier step that has `until` itself. This one ends when the learner shows that one for the first time, or again after it had ended itself. So the last test of a meter counts only for the zero before it. After the breaker was on, the learner needs a new zero, and then has to test the meter again:

```json
{
  "id": "meter-still-works",
  "instruction": "Measure the proving unit once more, to show that the meter still works.",
  "action": "measure",
  "target": "prover",
  "with": "meter",
  "check": { "type": "equals", "property": "voltage", "value": 240 },
  "until": ["prove-dead"],
  "stays": true
}
```

Measuring the board once more, only to be sure, ends nothing while the first zero still counts. Switching the breaker on ends the zero, and not yet the test of the meter. So let the hazard before the work name the zero, and not only the test of the meter.

A step of the lab may end the proof, such as switching on to test the lamp. Nothing opens then, as long as the proof has no `stays`. When work that needs the proof comes after such a step, let the learner show it again before that work, with a step that has the same check. `npm run content:check` tells you.

## What must be true first

A check looks at one thing. When a step only means something while another thing is in a certain state, say so in `given`. Here, 0 volts shows that the switch cuts the right wire only while the breaker is on:

```json
{
  "id": "holder-dead",
  "instruction": "Show that the lamp holder is dead while the light is off.",
  "action": "measure",
  "target": "board",
  "with": "meter",
  "check": { "type": "range", "property": "voltage-to-ground", "min": 0, "max": 1, "unit": "V" },
  "given": [
    {
      "target": "panel",
      "check": { "type": "equals", "property": "on", "value": true },
      "feedback": "The breaker is off, so 0 volts says nothing about the switch. Bring the power back first."
    }
  ]
}
```

In a lab, a try without it is a wrong try, and the learner reads the `feedback` of the first thing that is missing. In a practical task the step does not pass. See [what the review of a task says](#what-the-review-of-a-task-says).

Use a property that the thing keeps, such as `on`, and not one that only a meter shows. With a `quantity`, one piece in that state is enough, unless the step works on that piece itself. `placed` needs a step of its own. To ask for a loaded cart, use the `load` of the `ramp`: `{ "target": "ramp", "check": { "type": "range", "property": "load", "min": 1, "max": 1 } }`.

## What the review of a task says

After an assessment, the learner can look over a practical task. Each step that did not count has one reason, the first that fits:

| What happened | What the review says |
| --- | --- |
| A hazard stopped the learner at this step | "This does not count because of a danger", with the `name` and `teaching` of the hazard. A critical one comes first |
| A safety rule of the room did | "This does not count, because something here was not safe." |
| The step has `stays`, was right at its turn, and is not so at the end | "This was right, but something you did later undid it." For a setting, the `feedback` follows, because it says which value is right |
| Only something in `given` was missing, and still is | The `feedback` of that. A test for a later step does not count as a try of one that went wrong before |
| Anything else | The `feedback` of the step |

So the `feedback` of a step does not have to cover dangers and later changes. It has to be true when nobody did the step, and when somebody did it wrong.

## Levers and triggers

The trigger of the plasma cutter, the lever of the gas cutting set, the lever of the drill press and the table of the mill are let go after their work. A `set` step that asks for the press counts when the learner has pressed, also when they let go before they look or go on. One press counts for one step. A step that asks to let go counts only while the control is let go. In a practical task, the settings of the same machine that were right during the press have served and may be changed afterwards, such as the clamps of the mill. This also holds for a press that no step asks for, such as the lever of a drill press that runs. A setting with `stays` still has to be right at the end.

For new equipment, add `momentary: true` to such a control. Leave it out for a valve, a guard or anything else that has to stay as it was set.

## Hazards

A dangerous action is stopped before it happens. The learner reads the `teaching` and goes on when they are ready. Write what would happen in real life and what to do instead.

- `require-before` looks at the present. Gear that was put on and taken off again does not count. A measurement counts for good, unless it says [until when](#a-proof-that-ends).
- A `step` that turns a switch counts while the switch is as the step left it. When its `check` names something that is no switch or setting of the target, only that counts. So a hazard can ask for a press on the start button of a locked machine: `switch-on` with `tried` as `true`. Taking the lock off ends it.
- `require-before` never stops a deed that does the `step` itself. When `step` and `before` have the same `action`, `target` and `with`, such as two measurements of one board, it therefore stops nothing. Give them different targets. It also stops an earlier step that looks the same as `before`.
- `require-before` looks at the control, and not at its value. So a hazard before "open the ground switch" also stops the learner who closes that switch earlier. Add `"exact": true` to stop only a value that meets the `check` of the step in `before`: `{ "type": "require-before", "step": "people", "before": "unground", "exact": true }`. It is for a `set` step with a check. Leave it out where no change of that control is safe, because with it any other value passes without a word. A number moves one notch at a time. A learner who passes the value on the way to another one is stopped too, and one who stays short of it hears nothing. So use it for switches and choices, and for a number only when no earlier step moves that number past the value.
- `require-before` stops the work of the step in `before`, and not taking it apart again, unless the `step` has `until`. Add `"apart": true` when that is as dangerous: `{ "type": "require-before", "step": "locked", "before": "feed", "apart": true }` also stops the learner who takes the wire off with no lock on the breaker, or the filter out while the fan runs. It is for a `before` that puts something on another thing. In the steps of the lab, too, the lock has to stay until the wire is off. A lock keeps its `"stays": true` for the end.
- `limit` also notices a value that rises later, such as a temperature. A machine that starts above the limit sets off nothing until it is turned up.
- The workshop and the science lab have safety rules of their own, such as gloves for hot glass. A hazard in the lab file is told first. Add one when the lab teaches that point.

## Levels of help

| Level         | What the learner sees                               |
| ------------- | --------------------------------------------------- |
| `guided`      | Each step. What it needs is highlighted             |
| `hinted`      | Each step. The learner can ask where things are     |
| `independent` | The goal only. The learner can bring the steps back |

After a pass, the lab offers the next level.

## The score

| Part       | From 1 down                                                                               |
| ---------- | ----------------------------------------------------------------------------------------- |
| `accuracy` | The mean of all steps. The first try counts 1, the second a half, later ones a quarter    |
| `order`    | Less the share of steps that were tried too early                                         |
| `safety`   | Less a half for each `danger` and a quarter for each `caution` or safety rule of the room |

The weights of the rubric put them together. **Time is shown and recorded, but never scored**, because hurry is a danger of its own ([decision 8](../design/flows.md#8-time-in-lab-scores)). The weight for `time` is spread over the other parts.

Each try is evidence for the `skills` of the lab, a finished lab ticks off its plan item, and a hazard is recorded by its id. A lab that is left starts again next time, because the room does too.
