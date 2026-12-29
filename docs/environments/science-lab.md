# The science lab

Where science courses happen. It has a safety station in the middle and benches on each side. Measurements are calculated from the physics, so a learner who changes one thing sees the real effect.

Courses after grade 12 have [the research lab](research-lab.md) as well. Its instruments:

| Instrument                          | `equipment`                                                        |
| ----------------------------------- | ------------------------------------------------------------------ |
| Burette with pH meter               | `titrator`                                                         |
| Calorimeter, and two half-cells     | `calorimeter`, `half-cells`                                        |
| Spectrophotometer                   | `spectrophotometer` with a `cuvette`                               |
| Optical bench with gratings         | `optical-bench` with a `light-source`                              |
| Air track with timers, oscilloscope | `air-track`, `oscilloscope` with a `sensor`                        |
| Thermal cycler and gel box          | `thermal-cycler`, `gel-box` with a `sample-tube`                   |
| Incubator and plates                | `incubator`, `gas-burner`, `wire-loop`, `pipette`, `culture-plate` |

The microscope with slides is here, on the [discovery table](#living-things-weather-rocks-and-space).

## Asking for a bench and materials

```json
"environment": { "kind": "science", "bay": "circuit-bench" }
```

| `bay` | Always there | Set out unless a lab brings its own materials |
| --- | --- | --- |
| `safety-station` | `safety-goggles`, `lab-coat`, `heat-gloves`, `eyewash`, `first-aid-kit`, `fire-extinguisher`. The lab starts here when no bay is named | |
| `chemistry-bench` | `sink`, `hot-plate` | `beaker`, `water`, `vinegar`, `baking-soda`, `cabbage-juice`, `thermometer`, `ph-meter`, `timer` |
| `measuring-bench` | `balance`, `measuring-cylinder` | `aluminum-rod`, `brass-rod`, `oak-rod`, `pebble`, `ruler` |
| `circuit-bench` | `power-supply`, `circuit-board` | `resistor-100`, `resistor-200`, `bulb`, `voltmeter`, `ammeter` |
| `demonstration-table` | `ramp`, `pendulum` | `cart`, `weight`, `stopwatch` |
| `discovery-table` | | Everything under [living things, weather, rocks and space](#living-things-weather-rocks-and-space) |
| `physics-table` | | Everything under [magnets, light, waves, motion and heat](#magnets-light-waves-motion-and-heat) |

A lab's `materials` work as in [the workshop](workshop.md#asking-for-a-bay-and-tools). They are set out in the bay the lab names. Bring at most one of each thing that is always there. A second one works, but it looks like a cardboard box.

To have learners say what an experiment shows, bring `card`, `chart`, `tray`, `row`, picture cards or anything else for [the work table](labs.md#things-for-the-work-table). They are on a table of their own in the same bay, so they never cover the experiment. The learner goes there and back with one button, and the notebook stays beside the room. In a chart that is for sorting, say [`"only": true`](labs.md#only-the-right-things).

To weigh a beaker while things are mixed in it, use the `measuring-bench` and list the beaker and the chemicals as materials.

## What can be measured

The learner picks up an instrument and uses it on a thing. Each result goes into the lab notebook beside the room, with what it depended on. A lab check can use the property on the thing in the last column.

| Property | How | On |
| --- | --- | --- |
| `mass` (g) | Place it on the `balance` | `beaker`, the lid and the wraps, the rods, `pebble` |
| `length`, `diameter` (cm) | `ruler` | the rods |
| `volume` (mL) | Place a sample in the `measuring-cylinder`, which starts at 50 mL | `measuring-cylinder` |
| `temperature` (°C) | `thermometer` | `beaker` |
| `ph` | `ph-meter` | `beaker` |
| `voltage` (V) | `voltmeter` | `circuit-board` or a part on it |
| `current` (mA) | `ammeter` | `circuit-board` or a part on it |
| `time` (s) | `stopwatch` | `ramp` (one run), `pendulum` (ten swings) |

The properties always hold the true value, also before the learner measures. To check that something was measured, name the action in the step:

- Mass: `place`, with the sample as `target` and the balance as `to`. The check can be on `mass`.
- Volume: `place` with the measuring cylinder as `to`. The volume belongs to the cylinder and not to the sample, so check it in a next step that has the learner `inspect` the cylinder.
- Everything else: `measure`, with the instrument as `with`.

A beaker also has `volume` (mL), `color` (`clear`, `red`, `pink`, `purple`, `blue`, `green` or `yellow`), `cloudy` (true with cornstarch in it) and `fizz`, how often it has foamed. Cornstarch does not change `color`, so check `cloudy` for it.

A `bulb` tells in words how bright it is, for every view: it glows faintly below 3 V across it, glows dimly below 6 V, shines brightly below 9 V, and shines very brightly from there. When it changes, the learner also hears whether it is brighter or dimmer than when it was last lit. To check it, use `voltage` or `current` on the bulb.

### An unknown powder

`white-powder` is a jar without a label. `"values": { "powder": 1 }` makes it baking soda, 2 salt and 3 cornstarch. The content check wants one of the three. Nothing in the room says which. Give it a name such as "Mystery powder" or "Powder A".

| Powder | In water | In vinegar | With cabbage juice in water |
| --- | --- | --- | --- |
| 1, baking soda | Clear | Foams | Blue |
| 2, salt | Clear | Nothing happens | Stays purple |
| 3, cornstarch | Cloudy | Cloudy, no foam | Purple and cloudy |

### Keeping heat in

A lid and three wraps go on a `beaker`, each once. The learner puts them on at the bench, not on the hot plate, and wears `heat-gloves` when the beaker is hotter than 50 °C. The `thermometer` and the `ph-meter` go through a hole in the lid. Nothing can be poured in until the lid is off.

| `equipment` | `mass` (g) | A beaker with only this loses, in W for each degree |
| --- | --- | --- |
| None | | 0.50 |
| `beaker-lid` | 15 | 0.33 |
| `foam-wrap` | 4 | 0.36 |
| `wool-wrap` | 12 | 0.40 |
| `foil-wrap` | 3 | 0.42 |

- The beaker has `heat-loss`, the number in the last column, and `cover-mass`, the grams of everything on it. A design with a limit can ask for `cover-mass` of at most 20 in one step and a `temperature` in another. After ten minutes, 100 mL that started at 80 °C is at 49.3 °C without covers, 52.8 with foil, 53.8 with wool, 55.8 with foam, 57.4 with the lid and 65.6 with lid and foam. More water cools more slowly, so say how much to use.
- All four together lose 0.17 W for each degree. `mass` of the beaker includes what is on it, as the `balance` shows it.
- Time passes for all beakers at once, so a bare one beside it makes a fair test.
- These four and the powder are there only when a lab lists them.

The `ramp` has `load`, how many weights lie on the cart that is on it: 0 or 1. The `cart` has it too. A loaded cart takes as long as an empty one, so a step that asks for a run with the weight needs this in [`given`](labs.md#what-must-be-true-first).

Settings: `on` for the `hot-plate` and the `power-supply`, `voltage` on the `power-supply` (1 to 12 V), `layout` on the `circuit-board` (`series` or `parallel`), `angle` on the `ramp` (5 to 30 degrees, in steps of 5) and `length` on the `pendulum` (20 to 80 cm, in steps of 10). The room refuses to change the `layout`, or to connect and disconnect parts, while the power supply is on.

## Living things, weather, rocks and space

These are models with a few settings. The result follows at once, and the learner reads it in words after each change. A check can use every setting and result.

| `equipment` | Settings | Results |
| --- | --- | --- |
| `microscope` | `magnification`: `"40"`, `"100"` or `"400"`, which are texts and not numbers. `focus` from 0 to 100, sharp near 30 at 40 times, near 50 at 100 times and only at 70 at 400 times | `sharp`, `power` as a number, and `field`, the width of the view in mm. It holds one `slide` |
| `slide` | `values`: `specimen`, 1 for onion skin, 2 for cheek cells, 3 for pond water, 4 for blood and 5 for the underside of a leaf. Name each slide | |
| `plant` | `light` in hours a day, `water` in mL a day, and `days`, 0 to 28 in weeks | `height` in cm, `leaves`, and `color`: `green`, `yellow` or `brown` |
| `body-model` | `system`: `bones`, `heart-and-blood`, `breathing`, `digestion` or `nerves`. `effort` from 0 to 10 | `heart-rate` and `breaths` a minute, `temperature` in °C |
| `weather-model` | `temperature` from -10 to 40 °C and `vapor`, 0 to 40 g of water in a cubic meter of air | `humidity` in %. `dew-point` in °C, never above the temperature, and `none` without vapor. `sky`: `clear`, `hazy` from 70 %, `cloudy` when the air is full, and `rain` or `snow` when 1 g or more is too much. `fallen`, the grams that do not fit in the air |
| `stream-table` | `slope` in degrees, `flow` in L a minute, `cover`: `bare-sand` or `plants`, and `minutes` | `eroded`, the grams of sand that were carried away |
| `rock-layers` | `depth` of the drill, 0 to 50 m in steps of 5 | `rock`: `soil`, `sandstone`, `limestone`, `shale`, `mudstone` or `granite`. `fossil`: `none`, `leaf`, `ammonite`, `fish` or `trilobite`. `age` in millions of years |
| `orbit-model` | `day`, counted from December 21, and `moon-day`, counted from the new moon | `phase`, such as `first quarter`, `lit` in %, `season` in the north, and `daylight` in hours at 40° north |
| `food-web` | `grasshoppers`, `mice`, `frogs`, `snakes` and `hawks`: `there` or `gone` | How many there are of each, such as `mice-level`, and `grass-level`. 50 is usual |

- **A fair test**: ask for one change at a time, and for the comparison in the reflection. The settings stay where the learner leaves them.
- **The microscope** is small from where the learner stands. Start with a step to `inspect` it, which goes closer. It holds one slide, so ask for the first one to be taken off before the next.
- **How large is a cell?** The view tells about how many cells would fit across it side by side. The learner divides `field` by that number. Ask for it in a question after the lab.
- The page names no phase and no season, as naming them is the learner's work. It says where the Moon stands, how much of the side we see is lit and on which side, as seen from the north.
- `day` and `moon-day` are set one by one. When 30 days pass, the Moon does not go around by itself.
- `plant` with `days` at 0 always looks the same. Set light and water first, and then let the days pass.

## Magnets, light, waves, motion and heat

These work like the models above, on the `physics-table`. All but the `collision-track` stand there outside a lab too.

| `equipment` | Settings | Results |
| --- | --- | --- |
| `magnet-pair` | `gap` from 1 to 10 cm, and `facing`: the `south` or `north` end that faces the left magnet's north end | `force` in N, and `pulls`, true or false |
| `material-sample` | `values`: `material`, 1 for iron, 2 aluminum, 3 copper, 4 wood, 5 plastic, 6 glass and 7 rubber. Name each sample | `conducts` and `magnetic`, true or false |
| `sample-tester` | Holds one `material-sample` | `lit` when the sample conducts, and `clings` when the magnet goes to it |
| `coil` | `turns` from 40 to 200, `current` from 0 to 3 A, and `core`: `air` or `iron` | `strength` in mT, and `clips`, how many paper clips it holds |
| `light-box` | `piece`: `mirror`, `glass` or `water`. `angle` of the ray, 0 to 80 degrees. `from`: `air` or `inside`, which changes nothing for the mirror | `out-angle` in degrees, and `path`: `reflected` or `refracted` |
| `lens-bench` | `distance` from the candle to the lens, 5 to 60 cm. `values`: `focal`, the focal length in cm, 10 unless set. Below zero is a lens that spreads light | `image`: `real`, `virtual` or `none`. `image-distance` in cm and `size`, 1 for as large as the candle. Both are `none` without a picture |
| `wave-spring` | `frequency` from 1 to 4 a second, `amplitude` in cm, and `spring`: `loose` or `tight` | `speed` in m/s and `wavelength` in m |
| `string-box` | `length` from 20 to 60 cm, and `pull` from 1 to 9 | `pitch` in shakes a second |
| `collision-track` | `mass-1` and `mass-2` from 0.5 to 2 kg, `speed-1` and `speed-2` from 0 to 2 m/s, and `way-2`: the blue cart goes `left` or `right`. The red one goes to the right. `bumpers`: `springs` or `clay` | `after-1` and `after-2` in m/s, below zero to the left. `meet`, `momentum` in kg m/s, `energy-before` and `energy-after` in J |
| `insulated-cup` | `wrap`: `none`, `foam` or `foam-and-a-lid`, and `minutes` from 0 to 60 | `temperature` in °C, from 80 at the start |
| `push-box` | `from-left` and `from-right`, 0 to 10 N, and `ground`: `ice` or `rough-wood` | `net` force in N, `acceleration` in m/s² and `moves`: `left`, `right` or `no`. To the right is above zero |

- The string of the `string-box` is plucked after each change. It is drawn 60 times slower than it shakes in life, and with reduced motion it stays still. With sound on, the learner hears its pitch. The number of shakes is in the message too, so ask about that number.
- The learner is not told the momentum, the energy, the net force or the strength of the coil. They work these out, or answer a question about them after the lab.
- The lens bench has two dots, one focal length away on each side of the lens. The words do not give the focal length, so give it in the instruction when the learner needs it. Use a `focal` of 5, 10, 15 or 20, or one below zero. With others the picture is often too large for the bench. A picture more than 60 cm behind the lens is past the end of the rail, and the learner hears that nothing is sharp.
- A learner who works out the strength of the coil needs its length, 10 cm, and that iron makes it 20 times as strong. For the net force on rough wood they need the 3 N that it holds back. Give these in the instruction.
- Carts do not meet when both stand still, or when the blue one goes to the right as fast as the red one or faster.

## The models, and what they leave out

| Experiment | Model | Left out |
| --- | --- | --- |
| Density | Rods of 20 mL: aluminum 54 g, brass 170 g, oak 14 g. Pebble: 18 mL, 47.7 g. Oak floats and pushes aside its own weight | Water that clings to a sample |
| Mixing | Vinegar is 5 % acetic acid, 50 mL at a time. A level spoon of baking soda is 4.2 g. One mole of each makes one mole of carbon dioxide, which leaves the beaker. The pH comes from the balance of charges, with pKa 4.76, 6.35 and 10.33 | Gas that stays dissolved, heat of the reaction, and the volume of the powder |
| Heating | The hot plate gives 100 W. The beaker loses 0.5 W for each degree above the room at 20 °C. The `timer` lets one minute pass at once | Water that evaporates, and the heat the glass takes |
| Keeping heat in | Of the 0.5 W, 0.25 leaves at the top, 0.05 at the bottom and 0.2 by the side. A lid brings the top down to 0.08. The side is a resistance of 5 degrees for each watt, and wraps add to it: foam 11.4, wool 5 and foil 3.3 | Air that gets in at the edges. The numbers are estimates for sleeves of 8 mm foam, 4 mm wool and one layer of foil, and were not measured |
| White powders | A level spoon is 4.2 g of baking soda, 6 g of salt or 2.6 g of cornstarch. Salt and cornstarch leave the pH as it is | Cornstarch that sinks after a while or gets thick when it is hot, and salt that no longer dissolves |
| Circuits | Ohm's law, with 100, 200 and 150 ohms (`bulb`). In series, the board bridges the places between the parts. A board with no parts is an open circuit, and so is an empty place in parallel | A real bulb's resistance changes as it warms, and wires and meters have a little resistance |
| Microscope | The width of the view is 180 mm divided by the magnification. Cells have typical sizes | The picture is not turned around as in a real one, the samples are stained, and pond life stands still |
| Weather | The most water that air can hold, from the Magnus formula. Rain above 0 °C and snow below | Wind, pressure, and the heat that is freed when vapor turns into drops |
| Seasons and phases | An axis that leans 23.4 degrees, a year of 365.25 days and a month of 29.53 days, both with an even speed | The stretched paths, the lean of the Moon's path, eclipses, and all sizes and distances |
| Plant | It grows with light up to 12 hours and water up to 40 to 60 mL a day, and stretches in the dark. For two weeks a bean in the dark is taller than one in the light, on food from its seed. Then it stops | Temperature, soil and seasons. In real life a bean in the dark dies after some weeks. The numbers are typical and not measured |
| Stream | Twice the slope, the flow or the time carries twice the sand. Plants keep back four fifths | Grain size, and the way real channels move |
| Body | At rest 70 beats and 14 breaths a minute, and more with effort in even steps, up to 38 °C | Age, fitness and health. Real people differ, so say that in the lesson |
| Food web | Less food means fewer animals, and fewer hunters mean more. A change goes on through the web until it settles | Time, seasons, and everything else the animals eat |
| Rock layers | A made-up cliff with the oldest rock at the bottom | Folds and faults. Millions of years are missing between some layers, as in real cliffs, where rock wore away before the next layer came |
| Magnets and coils | The force falls with the square of the gap and 1 cm more. The coil is 10 cm long, and an iron core makes it 20 times as strong | The exact shape of the magnets, and iron that takes no more |
| Light | Snell's law with 1.5 for glass and 1.33 for water, and the thin lens formula | The part of the light that bounces off glass and water, colors, and the thickness of the lens |
| Waves and sound | Waves run at 2 m/s on the loose spring and 4 m/s on the tight one. The string shakes at the root of its pull, divided by its length | Waves that come back from the end, waves that die out, and overtones |
| Collisions | Momentum stays the same. Springs also keep the energy, and clay makes the carts stick together | Friction, and bumpers in between |
| Heat | The cup loses 5 % of the difference to the room each minute, 2 % in foam, and 0.8 % with a lid | Steam, and the heat that the cup takes |
| Pushes | A box of 2 kg. Rough wood holds back up to 3 N | A grip that is stronger before the box moves than after |
| Motion | A track of 1 m without friction, and a pendulum with small swings. Gravity is 9.80665 m/s² | Friction, air, and the turning of the wheels |

A measurement made twice gives the same result. Real ones differ a little, so say that in the lesson.

## Safety rules

The lab refuses an unsafe action, says why, and says what to do instead.

| Equipment | Rule |
| --- | --- |
| `vinegar`, `baking-soda`, `white-powder`, `cabbage-juice`, `hot-plate` | Needs `safety-goggles` |
| `beaker` hotter than 50 °C | Needs `heat-gloves` to pick it up or to put a lid or wrap on or off, and they stay on while it is held |
| `beaker` with no liquid in it | Does not go on a `hot-plate` that is on, and a hot plate with it on top cannot be switched on. Cold water can crack a hot, empty beaker |
| `beaker` with a lid or a wrap | Does not go on the `hot-plate`, and is not emptied into the `sink` |
| `circuit-board` | Parts are connected and removed only with the `power-supply` off |

The rules follow the US workplace rules in 29 CFR 1910: 133 (eyes and face), 138 (hands) and 151 (eyewash). The lab is practice. It does not replace a teacher in a real one.

## Adding an experiment

1. Describe the equipment in `src/env/rooms/science-lab.world.ts` and draw it in `src/env/rooms/science-lab-tools.ts`. A fixture is drawn in its bay in `src/env/rooms/science-lab.ts`.
2. Put the formula in `src/env/lab/physics.ts`, with a test against a known value.
3. Connect them in `src/env/lab/experiments.ts`. It works by equipment, so a lab can name things as it likes.
4. Add the ids, the model and what it leaves out to this page. A test checks the ids.
