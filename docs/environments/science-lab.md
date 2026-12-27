# The science lab

Where science courses happen. It has a safety station in the middle and two benches on each side. Measurements are calculated from the physics, so a learner who changes one thing sees the real effect.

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

A lab's `materials` work as in [the workshop](workshop.md#asking-for-a-bay-and-tools). They are set out in the bay the lab names. Bring at most one of each thing that is always there. A second one works, but it looks like a cardboard box.

To weigh a beaker while things are mixed in it, use the `measuring-bench` and list the beaker and the chemicals as materials.

## What can be measured

The learner picks up an instrument and uses it on a thing. Each result goes into the lab notebook beside the room, with what it depended on. A lab check can use the property on the thing in the last column.

| Property | How | On |
| --- | --- | --- |
| `mass` (g) | Place it on the `balance` | `beaker`, the rods, `pebble` |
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

A beaker also has `volume` (mL) and `color` (`clear`, `red`, `pink`, `purple`, `blue`, `green` or `yellow`).

Settings: `on` for the `hot-plate` and the `power-supply`, `voltage` on the `power-supply` (1 to 12 V), `layout` on the `circuit-board` (`series` or `parallel`), `angle` on the `ramp` (5 to 30 degrees, in steps of 5) and `length` on the `pendulum` (20 to 80 cm, in steps of 10). The room refuses to change the `layout`, or to connect and disconnect parts, while the power supply is on.

## The models, and what they leave out

| Experiment | Model | Left out |
| --- | --- | --- |
| Density | Rods of 20 mL: aluminum 54 g, brass 170 g, oak 14 g. Pebble: 18 mL, 47.7 g. Oak floats and pushes aside its own weight | Water that clings to a sample |
| Mixing | Vinegar is 5 % acetic acid, 50 mL at a time. A level spoon of baking soda is 4.2 g. One mole of each makes one mole of carbon dioxide, which leaves the beaker. The pH comes from the balance of charges, with pKa 4.76, 6.35 and 10.33 | Gas that stays dissolved, heat of the reaction, and the volume of the powder |
| Heating | The hot plate gives 100 W. The beaker loses 0.5 W for each degree above the room at 20 °C. The `timer` lets one minute pass at once | Water that evaporates, and the heat the glass takes |
| Circuits | Ohm's law, with 100, 200 and 150 ohms (`bulb`). In series, the board bridges the places between the parts. A board with no parts is an open circuit, and so is an empty place in parallel | A real bulb's resistance changes as it warms, and wires and meters have a little resistance |
| Motion | A track of 1 m without friction, and a pendulum with small swings. Gravity is 9.80665 m/s² | Friction, air, and the turning of the wheels |

A measurement made twice gives the same result. Real ones differ a little, so say that in the lesson.

## Safety rules

The lab refuses an unsafe action, says why, and says what to do instead.

| Equipment | Rule |
| --- | --- |
| `vinegar`, `baking-soda`, `cabbage-juice`, `hot-plate` | Needs `safety-goggles` |
| `beaker` hotter than 50 °C | Needs `heat-gloves` to pick it up, and they stay on while it is held |
| `circuit-board` | Parts are connected and removed only with the `power-supply` off |

The rules follow the US workplace rules in 29 CFR 1910: 133 (eyes and face), 138 (hands) and 151 (eyewash). The lab is practice. It does not replace a teacher in a real one.

## Adding an experiment

1. Describe the equipment in `src/env/rooms/science-lab.world.ts` and draw it in `src/env/rooms/science-lab-tools.ts`. A fixture is drawn in its bay in `src/env/rooms/science-lab.ts`.
2. Put the formula in `src/env/lab/physics.ts`, with a test against a known value.
3. Connect them in `src/env/lab/experiments.ts`. It works by equipment, so a lab can name things as it likes.
4. Add the ids, the model and what it leaves out to this page. A test checks the ids.
