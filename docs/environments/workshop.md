# The workshop

Where trade courses happen. It is one long shop with a gear wall near the middle and bays on both sides. The learner can walk to any of them.

## Asking for a bay and tools

A course names its bay, and a lesson or lab can name another one:

```json
"environment": { "kind": "trade", "bay": "welding-booth" }
```

| `bay`               | Has                                                                                                                                                        |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `gear-wall`         | All safety gear and the first aid kit. The workshop starts here when no bay is named                                                                       |
| `welding-booth`     | Steel table, `welder`, `fume-hood`, `fire-extinguisher`, amber curtain                                                                                     |
| `electrical-bench`  | Bench, `practice-board`, `breaker`, and `test-point`, an outlet that always has power                                                                      |
| `woodworking-bench` | Bench, `vise`, `band-saw`                                                                                                                                  |
| `automotive-bay`    | Bench, `car` on a lift, `car-wheel`                                                                                                                        |
| `plumbing-bench`    | Bench, `test-rig`, `water-valve`, `drain-pipe`                                                                                                             |
| `machining-bench`   | Bench, `lathe`                                                                                                                                             |
| `climate-bench`     | Bench, `condenser`, `air-handler`, `thermostat`, `cut-off`                                                                                                 |
| `motor-bay`         | Bench, `conveyor-motor` with its panel                                                                                                                     |
| `pump-bay`          | Bench, `water-pump` with its tank                                                                                                                          |
| `heat-pump-bay`     | Bench, `heat-pump` with a door that opens                                                                                                                  |
| `site-corner`       | The corner of a house with a roof edge, `extension-ladder`, `scaffold`, `hard-hat`, `site-path`, and a pad where deliveries stand                          |
| `metal-shop`        | Bench, `drill-press`, `bench-grinder`, `mill`                                                                                                              |
| `cutting-bay`       | Small bench, `gas-cutting-set`, `plasma-cutter`, `cutting-goggles`                                                                                         |
| `house-frame`       | Small bench, `stair-frame`, `roof-frame`, `floor-frame`                                                                                                    |
| `slab-and-window`   | Bench, `slab-form`, `window-unit`, `waterproof-gloves`                                                                                                     |
| `trench-site`       | Small bench, up to two of `trench`                                                                                                                         |
| `axle-bay`          | Bench, `front-axle`                                                                                                                                        |
| `conduit-bench`     | Long bench                                                                                                                                                 |
| `bath-corner`       | Bench, `wash-basin`, `toilet`                                                                                                                              |
| `utility-room`      | Small bench, `front-door`, `water-heater`, `furnace`, `furnace-filter`, `duct`, `co-alarm`                                                                 |
| `warehouse-corner`  | Packing table, `pallet-rack` with `rack-bottom`, `rack-middle` and `rack-top`, `pallet`, `pallet-jack`, `walkway`, `barrier`, `loading-dock`, `dock-plate` |

A lab's `materials` are its tool set. They replace the tools that usually lie there:

```json
"materials": [
  { "id": "machine", "name": "MIG welder", "equipment": "welder" },
  { "id": "coupon", "name": "Practice plates", "equipment": "steel-plate" }
]
```

- When the equipment is a fixture, such as `welder`, the lab's id and name refer to the one that is already there.
- Everything else is set out in the bay, on the tool board or on the bench.
- Safety gear always hangs at the gear wall. List it in the materials only when a step needs to name it.
- Equipment that is not in this list appears as a cardboard box with the material's name. Ask the Environments team for a model.
- A material must not have the id of a bay. A test sets out every lab in `content/` and fails if one does.
- A lab must not hide safety gear that its tools need. The tools stay locked without it.
- With a `quantity`, each piece is a tool of its own. `values` say how large each one is. See [Labs](labs.md).

## Tools

| Bay                 | `equipment` ids                                                                                                                                          |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Welding             | `steel-plate`, `wire-brush`, `welding-gun`                                                                                                               |
| Electrical          | `electrical-cable`, `light-switch`, `outlet`, `wire-strippers`, `screwdriver`, `multimeter`, `breaker-lock`                                              |
| Woodworking         | `pine-board`, `box-base`, `tape-measure`, `pencil`, `combination-square`, `hand-saw`, `hammer`, `clamp`, `wall-frame`, `stud`, `framing-square`, `drill` |
| Automotive          | `lug-wrench`, `torque-wrench`, `tire-gauge`, `oil-filter`, `drain-pan`, `car-battery`, `starter`, `ignition-key`, `battery-charger`, `gear-set`          |
| Plumbing            | `water-pipe`, `pipe-fitting`, `pipe-cutter`, `reamer`, `pressure-gauge`, `spirit-level`                                                                  |
| Machining           | `round-bar`, `gauge-part`, `turning-tool`, `caliper`, `micrometer`                                                                                       |
| Heating and cooling | `gauge-set`, `air-thermometer`, `coil-brush`, `air-filter`                                                                                               |
| Motor               | `personal-lock`, `proving-unit`, `clamp-meter`, `infrared-thermometer`, `drive-belt`, `motor-bearing`, `motor-fuse`, `contactor`                         |
| Pump                | `pump-seal`, `pump-strainer`                                                                                                                             |
| Heat pump           | `run-capacitor`, `bleed-resistor`                                                                                                                        |
| Building site       | `do-not-use-tag`, `data-sheet`, `spray-bottle`, `crate`, `floor-scale`, `hand-truck`                                                                     |
| Metal shop          | `metal-plate`, `scriber`, `center-punch`, `hand-tap`, `metal-file`. The `caliper` measures the plate too                                                 |
| Cutting             | `leak-spray`, `spark-lighter`                                                                                                                            |
| Warehouse           | `carton`                                                                                                                                                 |

The `multimeter`, the `personal-lock` and the meters work on all three machines. A lab lists the ones it needs.

Settings a step can check: `amperage` on `welder` (30 to 200 A, in steps of 5), `torque` on `torque-wrench` (20 to 200 N·m, in steps of 5), and `on` for `welder`, `fume-hood`, `breaker` and `band-saw`.

## Wiring

The `practice-board` takes up to four parts: cables, a switch and outlets. The first cable brings the power. A second one goes to the lamp. With `"values": { "wired": 1 }` the board comes with a cable from the breaker, for a lab that only measures.

Every wire starts loose, so the wiring is the learner's own work. Wires can only be moved with the breaker off.

| Work           | How                                                                                   | What a step can check                                                                                                                                                                 |
| -------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Connect a part | `connect` a cable, `light-switch` or `outlet` to the `practice-board`                 | `done`                                                                                                                                                                                |
| Wire an outlet | `set` on the `outlet`                                                                 | `hot-to`, `neutral-to` and `ground-to`: `none`, `brass`, `silver` or `green`                                                                                                          |
| Wire a switch  | `set` on the `light-switch`                                                           | `wire`: `none`, `hot`, `neutral`, or `across` for one black and one white wire                                                                                                        |
| Tighten        | `use` the `screwdriver` on the `practice-board`                                       | `tight`. Moving a wire or a part makes it loose again                                                                                                                                 |
| Lock           | `place` the `breaker-lock` on the `breaker`, which must be off                        | `done`. The breaker stays off until the lock is picked up. Until then, `locked` on the `breaker` is true, so a zero test can ask for it in [`given`](labs.md#what-must-be-true-first) |
| Test           | `measure` the `practice-board`, an `outlet` or the `test-point` with the `multimeter` | `voltage` (hot to neutral), `voltage-to-ground`, `voltage-neutral-to-ground` and, except at the `test-point`, `voltage-at-feed`. Each is 0 or 120                                     |
| Light the lamp | `switch-on` the `light-switch` or the `breaker`                                       | `lit`                                                                                                                                                                                 |

The board shows the voltage at the lamp when there is a cable to it. Without one, it shows the first outlet, or else the ends of the cable.

- **Prove a board dead with `voltage-at-feed`.** `voltage` is also 0 when the wall switch is off, although the cable from the breaker is still live. The message warns about that.
- Check `on` when a step switches on the `breaker`. A breaker that trips has been switched on, so `done` would count.
- Use one switch for each board. The lamp only follows the first one.

| Mistake                                                                      | What happens                                                                                                                                           |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Hot shares a screw with neutral or ground, or a switch joins hot and neutral | The breaker trips at once and says why                                                                                                                 |
| Switch in the neutral wire                                                   | It works, but with the switch off the holder is live: 0 V to neutral, 120 V to ground. The neutral side is live too, through the bulb: 120 V to ground |
| Loose screws                                                                 | Nothing runs, but the wires are live: 0 V to neutral, 120 V to ground. At a lamp, the neutral shows 120 V to ground too                                |
| Hot on the silver or green screw of an outlet                                | 120 V from neutral to ground                                                                                                                           |
| Hot and neutral swapped on an outlet                                         | 120 V to neutral, 0 V from the brass screw to ground. The message says which side is live                                                              |
| Ground on the silver screw                                                   | 120 V to neutral. The message explains why the ground wire must not carry current                                                                      |
| No ground on an outlet                                                       | 120 V to neutral, 0 V to ground                                                                                                                        |

Screws are only loose when the lab has a `screwdriver`. The model uses exactly 120 V, and a real meter shows a few volts more or less. It is for learning to read a meter, and not a guide to real wiring.

## Wood

A small box takes a `box-base` and four boards. The base is only there when a lab brings it. A board that is cut too short stays short. The learner can `set` `piece` of a board to `new-one` at any time before it is nailed or put on a `box-base`, and starts with a board as long as the first one was. `piece` goes back to `this-one` at once, so no step can ask for it.

The bench has room for about six boards of 24 inches. With several longer ones, some things end up on the floor.

| Work                      | How                                                                                                                                                                                                                                                                                                                                                                 | What a step can check                                                                                                                                                              |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Measure                   | `measure` a `pine-board` with the `tape-measure`                                                                                                                                                                                                                                                                                                                    | `length` in inches. Give each board its own with `values`, up to 48. It is 24 unless set                                                                                           |
| Read the tape             | Give the board `"read-it": 1` in `values`. Then `measure` only lays the tape on it, and a large picture shows its end between the lines. The text says how many small lines it ends past a long line or a half line. The learner sets `reading`, in sixteenths, which is refused before the tape is on. Such a board is only for measuring and takes no pencil line | `reading` in inches, with `set`. The step for laying the tape on takes `done`                                                                                                      |
| Mark                      | The learner sets the place of the pencil line, in sixteenths of an inch from the left end. Then `mark` with the `pencil`                                                                                                                                                                                                                                            | `mark-at` in inches, and `marked`. It starts at 12, so ask for another place                                                                                                       |
| Cut                       | `use` the `hand-saw`. The board must be in the `vise` and have a line                                                                                                                                                                                                                                                                                               | `length` of the board, which is now where the line was                                                                                                                             |
| Assemble                  | `place` four boards on the `box-base`. The two longest become the front and the back                                                                                                                                                                                                                                                                                | `placed`                                                                                                                                                                           |
| Check                     | `measure` a board or the `box-base` with the `combination-square`                                                                                                                                                                                                                                                                                                   | `angle` in degrees. A board is at 90 unless its `values` say another `angle`, such as 88 for one to sort out. A box is at 90 when sides across from each other are the same length |
| Nail                      | `use` the `hammer` on the `box-base`. Boards that are joined without a base: `use` it on one of them, while the `vise` holds one                                                                                                                                                                                                                                    | `nailed`, for the board that was hit and the one in the vise. With only two boards in the lab, always for both                                                                     |
| Put a crooked joint right | Give a board a `joint-angle` in `values`, such as 87. The corner has that angle after the first nail, and is square after the `hammer` was used on it once more                                                                                                                                                                                                     | `angle`. Before it is nailed, the square checks only the end of the board, and the message says so                                                                                 |

## Welds

`use` the `welding-gun` on a `steel-plate`. The bead shows how it was made, and the message names the one thing to change first. The same settings always give the same bead.

| What the learner sets    | Property       | Good for a full score                                                      | No points at            |
| ------------------------ | -------------- | -------------------------------------------------------------------------- | ----------------------- |
| Current of the `welder`  | `amperage`     | Within 15% of 1 A for each 0.001 inch of steel. That is 125 A for 1/8 inch | 50% too low or too high |
| Speed of the gun         | `travel-speed` | 10 to 16 in/min                                                            | 4 and 24                |
| Lean of the gun          | `travel-angle` | 10° to 20°                                                                 | 45°                     |
| Wire past the copper tip | `stick-out`    | 3/8 to 1/2 inch                                                            | 0 and 1 inch            |
| Plates brushed first     | `clean`        | Yes                                                                        | Rusty plates get half   |

- `bead-score` on the plates is the lowest of the five, from 0 to 1. A weld is as good as its weakest part. Ask for 0.7 or more in a first lab.
- `bead-width` is in inches. More heat makes it wider.
- `thickness` in `values` is that of each plate, 0.125 inch unless set. The `tape-measure` shows it. Stay at 3/16 inch or less, because the welder ends at 200 A.
- The gun and the welder start with wrong settings, so that a good bead is the learner's own work.
- A step that sets the gun needs the gun in hand or in the same bay. Check `travel-speed`, `travel-angle` or `stick-out` with `set` steps on it.

This is a simple model for learning which way each setting pushes a bead. It is not a procedure for real welding. Current and the effect of speed follow [Miller, setting the correct parameters](https://www.millerwelds.com/resources/article-library/mig-welding-setting-the-correct-parameters). The lean and the wire length follow [Miller, tips for beginners](https://www.millerwelds.com/resources/article-library/mig-welding-tips-and-techniques-for-beginners), and [Lincoln Electric's GMAW guide](https://static.gasandsupply.com/docs/LIN_c4200.pdf) gives the same wire length for short-circuit welding. The range for speed follows [Lincoln Electric's VRTEX Engage procedures](https://ch-delivery.lincolnelectric.com/api/public/content/68e374fa4a174795a8880b11c6f67516?v=6c3ccb1b). Its flat and horizontal MIG passes at 18 to 20 volts, on steel from 10 gauge to 3/8 inch, run at about 10 to 16 in/min, and 15 is the most common. Passes at a higher voltage run faster, and vertical ones can run much slower. The booth does not teach those. For steel thinner than 10 gauge, using the same range is our own choice. A person who welds should still confirm the range.

When the learner looks closely at something or works on it, the view steps up to it. Going on to something else, Escape, or a tap beside it steps back. In flat view and for screen readers, the state of the work is read with each thing, such as "7 in long" or "nailed together".

## Pipes

| Work        | How                                                                                                        | What a step can check                                                                                                                                                                                |
| ----------- | ---------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Measure     | `measure` a `water-pipe` with the `tape-measure`                                                           | `length` in inches. It is 24 unless `values` say so. Two pipes of up to 24 fit on the test wall                                                                                                      |
| Cut         | `set` `cut-at` on the pipe, then `use` the `pipe-cutter`                                                   | `length`, and `sharp`, which is true after a cut                                                                                                                                                     |
| Smooth      | `use` the `reamer` on the pipe                                                                             | `sharp` is false                                                                                                                                                                                     |
| Join        | `set` `push-in` on each pipe, 0 to 1 inch, then `connect` two pipes and a `pipe-fitting` to the `test-rig` | `push-in`, `done`                                                                                                                                                                                    |
| Test        | `switch-on` the `water-valve`, then `measure` the `test-rig` with the `pressure-gauge`                     | When the valve opens: `leak` on the `water-valve`, which is `none`, `drip` or `spray`, and `untested` while the water is off. When measured: `pressure` now and `pressure-after` ten minutes, in psi |
| Set a drain | `set` `fall` on the `drain-pipe`, 0 to 1 inch on each foot. `measure` it with the `spirit-level`           | `fall`, and `flow`: `too-slow`, `clears` or `too-fast`                                                                                                                                               |

- A joint holds when both pipes go in 1 inch and have no sharp edge. A pipe that is not in all the way sprays. A sharp edge cuts the rubber ring, and the joint drips: 60 psi falls to 45. The order of work follows the [Copper Development Association](https://archive.copper.org/applications/plumbing/cth/push-connect/cth_12push_install.php): cut straight, take off the edge, mark the depth, push to the stop. The 1 inch is ours. Real fittings give their own depth.
- A drain clears from 1/4 to 1/2 inch on each foot. The International Code Council calls [1/4 inch the most common slope](https://iccsafe.org/building-safety-journal/bsj-technical/plumbing-code-essentials-installation/). A steeper drain carries scraps too. That the water runs away from them is a common belief, and [an expert on plumbing codes calls it a myth](https://www.pmmag.com/articles/87363-it-s-the-solids-that-run-away-br-julius-ballanco). `too-fast` says that the pipe falls more than it needs to, and its limit of 1/2 inch is our own choice. The drain is drawn four times as steep as it is.

## The lathe

| Work    | How                                                                                                                                                                                                                           | What a step can check                                                                                                             |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Measure | `measure` a `gauge-part` or a `round-bar` with the `tape-measure` (pin only), `caliper` or `micrometer`                                                                                                                       | `diameter` in inches, to 1/16, 0.001 or 0.0001. Give it with `values`, such as 0.6247. Unless set, the pin is 0.625 and the bar 1 |
| Turn    | `place` the `round-bar` in the `lathe`. `set` `guard` to `down`, `spindle-speed` (100 to 2000 turns a minute) and `depth` on the `turning-tool` (0.001 to 0.05 inch). `switch-on` the `lathe`, then `use` the tool on the bar | `diameter`, which gets smaller by twice the depth, and `finish`: `smooth`, `torn` or `burned`                                     |

- The finish is smooth from 70 to 130 feet a minute at the surface of the bar. That is around the 100 feet a minute that [Oregon's manufacturing course](https://openoregon.pressbooks.pub/manufacturingprocesses45/?p=211) gives for mild steel. A bar of 1 inch wants about 380 turns a minute. The limits are our own choice. The lathe starts too fast, so the right speed is the learner's own work.
- Real bars also bend and warm up, and tools wear. None of that is here.
- Say the target as a range, such as 0.948 to 0.952. A bar that is too thin stays too thin, so give it a `quantity` with a spare.

## Heating and cooling

The room is at 80 °F. The cooling runs when the `cut-off` is on and `cool-to` on the `thermostat` (65 to 85 °F) is below 80. Faults come from `values`: `"dirty-coil": 1` or `"low-charge": 1` on the `condenser`, and `"blocked-filter": 1` on the `air-handler`. Without them it runs as it should.

| While it runs  | `low-side`, psi | `high-side`, psi | `air-out`, °F |
| -------------- | --------------- | ---------------- | ------------- |
| As it should   | 120             | 340              | 60            |
| Dirty coil     | 135             | 460              | 66            |
| Blocked filter | 95              | 300              | 52            |
| Low charge     | 85              | 260              | 70            |

- `measure` the `condenser` with the `gauge-set` for the pressures, and the `air-handler` with the `air-thermometer` for `air-in` and `air-out`. At rest both pressures are 230.
- `use` the `coil-brush` on the `condenser` with the power off, and `place` a new `air-filter` in the `air-handler`. The learner can't fix a low charge. In the US that takes a certificate (40 CFR 82.161), so the right step is to report it.
- The `cut-off` stops only the outdoor unit. The fan indoors goes on, and the air comes out as warm as it went in.
- The learner sees dust on the fins and a gray filter. Nothing shows a low charge but the measurements.
- The numbers stand for one machine on one hot day, and are not for real work. The way they change is what technicians look for: [low pressure on both sides when the charge is low](https://www.achrnews.com/articles/141744-tips-for-troubleshooting-air-conditioning-systems-part-2), and [a larger drop in temperature when too little air moves](https://www1.eere.energy.gov/buildings/publications/pdfs/building_america/measure_guide_air_cond_diagnostics.pdf). Nobody who works in the trade has checked them yet.

## Locking out a machine

The `conveyor-motor`, the `water-pump` and the `heat-pump` each have a disconnect switch, and a cover that opens. One `personal-lock` works on all of them.

| Work            | How                                                       | What a step can check                                                                                                                                                                                                                                                                            |
| --------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Stop            | `switch-off` the machine                                  | `on`                                                                                                                                                                                                                                                                                             |
| Cut the power   | `set` `disconnect` to `off`. The machine must stand still | `disconnect`                                                                                                                                                                                                                                                                                     |
| Lock and tag    | `place` the `personal-lock` on the machine                | `locked`. The switch stays off until the lock is picked up                                                                                                                                                                                                                                       |
| Try to start    | `switch-on` the machine                                   | `tried`. The button goes back to stop, so don't check `on` in this step. It counts only while a lock is on, so a press before the lock shows nothing, and `tried` goes back to false when the lock comes off. While the overload relay is tripped the try shows nothing, and `tried` stays false |
| Prove the meter | `measure` the `proving-unit` with the `multimeter`        | `voltage`, always 240                                                                                                                                                                                                                                                                            |
| Prove it dead   | `measure` the machine with the `multimeter`               | `voltage-ab`, `voltage-bc` and `voltage-ca` on the motor and the pump, `voltage` on the heat pump, and `voltage-to-ground` on all three                                                                                                                                                          |
| Open and close  | `set` `cover` to `open` or `closed`                       | `cover`                                                                                                                                                                                                                                                                                          |
| Change a part   | `place` the new part on the machine                       | `done`                                                                                                                                                                                                                                                                                           |

- **`safe-to-work`** is true once the switch is off and locked, the wires were found dead after that, and nothing is stored inside: no water under pressure in the pump, and no charge in the capacitor of the heat pump.
- The machine refuses what is out of order, and says why. What could hurt someone counts as unsafe. The cover opens only with the lock on and `safety-glasses` worn. The glasses stay on while it is open. Parts can be touched only after the test. The lock comes off only when the cover is closed.
- A test counts only while the lock is on. Once the lock comes off, it has to be done again.
- With a `proving-unit` among the materials, the test counts only after that same meter showed a voltage, there or on a live machine, since the power was last switched on. The message then asks to try the meter once more afterwards. Without a proving unit, the meter is trusted.
- `"values": { "running": 1 }` starts a machine that runs. A motor with a fault that keeps it from running is found standing.
- The order follows [29 CFR 1910.147, appendix A](https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.147AppA), which ends with the try of the start button. The test with a meter comes from [29 CFR 1910.333(b)(2)](https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.333), for work on electric parts.
- Some things are simpler than in life, and a lesson has to say so. The test sockets are in the door, and a loop of wire for the clamp meter is outside the case, so nobody works near live wires. Nobody has to be told before the machine stops, or checked to be clear before it starts again. One lock stands for all energy, although on a real pump the valves are locked too.

## A conveyor motor

A motor for 480 V, three phases, 7.6 A at full load. Faults come from `values`, and a new part ends each.

| Fault          | What the learner finds                                                                                | What ends it                                             |
| -------------- | ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| None           | 6.4 A, bearing 130 °F, conveyor at 100 feet a minute                                                  |                                                          |
| `worn-belt`    | Squeals, conveyor at 60 feet a minute                                                                 | `drive-belt`, with `tension` at `slack` while it goes on |
| `bad-bearing`  | 7.6 A, bearing 210 °F, growls                                                                         | `motor-bearing`                                          |
| `blown-fuse`   | Hums and trips. 480 V from C to A, and 0 V on the other two pairs, before the start button is pressed | `motor-fuse`                                             |
| `worn-contact` | Turns only while the start button is held                                                             | `contactor`                                              |
| `loose-wires`  | The same, with two loose wires in the open panel                                                      | `set` `hold` to `across-start`                           |

- `hold` is where the holding contact is wired: `across-start`, `across-stop` or `loose`. Only `across-start` keeps the motor running.
- `tension` is `slack`, `right` or `too-tight`. A slack belt slips, and one that is too tight heats the bearing.
- `overload` is the setting of the overload relay, 5 to 12 A. It can be changed only inside the open panel. It should be near the 7.6 A of the plate. The model lets a learner set it far too high, and does not object, so a lab should check it. `values` can give another one at the start. The relay trips at once when the current is higher, though a real one takes from seconds to minutes. `relay` is `tripped` or `ready`, and the motor starts only when it is `ready`.
- `measure` with the `clamp-meter` gives `current`, and with the `infrared-thermometer` `bearing`. `speed` and `belt-speed` can be checked too.
- A motor that already runs often goes on when one phase is lost, and burns out ([Nidec](https://acim.nidec.com/motors/usmotors/TechDocs/ProFacts/5Cases-Run-1Phase)). This one is always found standing. Nobody who works in the trade has checked the numbers yet.

## A water pump

| Setting           | What it does                                                                                                 |
| ----------------- | ------------------------------------------------------------------------------------------------------------ |
| `suction-valve`   | `open` or `closed`. Closed while it runs, no water comes in and the seal runs dry                            |
| `discharge-valve` | 0 to 100 percent open. At 0, the pump gives 50 psi and no flow, and gets hot                                 |
| `drain`           | `open` or `closed`. With both valves closed, it empties the pump, which then stays empty until a valve opens |

| Fault       | What the learner finds                                                                      | What ends it    |
| ----------- | ------------------------------------------------------------------------------------------- | --------------- |
| None        | `flow` 59 gallons a minute, `suction-pressure` 0 psi, `discharge-pressure` 31 psi, `leak` 0 |                 |
| `worn-seal` | `leak` of 90 drops a minute                                                                 | `pump-seal`     |
| `clogged`   | 51 gallons a minute, -10 psi before the pump, and a crackle like marbles                    | `pump-strainer` |

- All results are on the machine, so a step can `inspect` it. `current` and `bearing` need their meters.
- The crackle is cavitation. The [Department of Energy's sourcebook on pumps](https://www.energy.gov/sites/prod/files/2014/05/f16/pump.pdf) describes the sound, and says to replace a mechanical seal that leaks more than its maker allows. The numbers are ours, and nobody who works in the trade has checked them yet.
- At rest both dials show 2 psi, from the water in the tank. A check valve holds back the water above.

## A heat pump

Both coils stand in one cabinet, behind a window, so that the way of the refrigerant can be seen. While it runs, hot pipes are red and cold ones blue. `mode` is `cool` or `heat`, and `outdoor` 0 to 110 °F. The room is at 75 °F in summer and at 70 °F in winter.

| At 95 °F outdoors, cooling | `low-side`, psi | `high-side`, psi | `air-out`, °F |
| -------------------------- | --------------- | ---------------- | ------------- |
| As it should               | 118             | 365              | 54            |
| `dirty-filter`             | 97              | 365              | 44            |
| `weak-capacitor`           | 118             | 508              | 58            |
| `low-charge`               | 88              | 317              | 64            |

- `measure` with the `gauge-set` gives the pressures, with the `air-thermometer` `air-in` and `air-out`, and with the `clamp-meter` `current`. The machine shows `heat-moved` in thousands of Btu an hour, `power` in kW and `cop`.
- After the power is off, the capacitor still holds 340 V. With the door open, `measure` with the `multimeter` gives `capacitor-voltage`. `use` the `bleed-resistor`, then measure again. It then also gives `capacitance`, 5 µF for a good one and 2 µF for a weak one.
- `air-filter` ends `dirty-filter`, and `run-capacitor` ends `weak-capacitor`. The learner can't fix `low-charge`. In the US that takes a certificate (40 CFR 82.161), so the right step is to report it.
- The pressures follow the [table for R-410A](https://hudsontech.com/pdfs/pt-charts/R-410A-Pressure-Temperature-Chart.pdf), which most machines in use have. New ones use other refrigerants with other pressures. The temperatures at the coils, and what each fault does to them, are ours. The model leaves out frost and defrosting, superheat, and moist air. Nobody who works in the trade has checked it yet.
- This machine differs from the `condenser` and `air-handler` of the climate bench, so don't mix their numbers in one lab.

## A wall frame

The `wall-frame` is a model at a fifth of the real size. Its numbers are those of a real wall, 4 feet high. Its panels start at the middle of the first stud, as if the wall went on to the left. At the end of a real wall, the panel starts at the outer edge of the stud.

| Work           | How                                                                                                                         | What a step can check                                                                                                                                                                |
| -------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Lay out        | `set` `spacing`, 12 to 24 inches from the middle of one stud to the next                                                    | `spacing`, and `panel-fits`, true at 16 and 24, where the edge of a 4-foot panel has a stud behind it. This model has only four studs, so at 12 inches the panel would reach past it |
| Fill           | `place` four `stud`                                                                                                         | `placed`                                                                                                                                                                             |
| Make it square | `set` `lean` of the top, -2 to 2 inches, less than 0 to the left. `measure` with the `tape-measure` or the `framing-square` | `diagonal-1` and `diagonal-2`, which are the same in a square frame, and `angle`                                                                                                     |
| Fasten         | `use` the `drill` on the frame. Doing it again takes the screws out                                                         | `fastened`. The settings can't change while the screws are in                                                                                                                        |

It starts with the wrong spacing and a lean. The lean is drawn twice as large as it is.

## The building site

Everything that people get wrong starts wrong. The ladder and the scaffold are drawn smaller than life, and their numbers are the real ones. `inspect` tells what is good and what is wrong with each.

| Equipment          | Settings, with the start in bold                                                                                                                                                               | Results                                                                                                                                                                                    |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `extension-ladder` | `foot-out` 1 to 8 ft in steps of 0.5 (**2**), `above-edge` 0 to 5 ft in steps of 0.5 (**1**), the length of rail above the roof edge, `locks` **`open`** or `locked`, `tied` **`no`** or `yes` | `working-length` in feet, 16 unless `values` say so. `pitch` is `working-length` divided by `foot-out`. `steady` is true at a pitch from 3.5 to 4.5 with the locks closed and no bent rung |
| `do-not-use-tag`   | `place` it on a ladder                                                                                                                                                                         | `tagged` on the ladder. Nobody can set anything on it then, until the tag is picked up                                                                                                     |
| `scaffold`         | `top-rail` 30 to 48 in (**32**) above the platform, `planks` **`gaps`** or `full`, `wheels` **`free`** or `locked`                                                                             | `ready`, true with a rail from 38 to 45 in, no gaps and locked wheels                                                                                                                      |
| `data-sheet`       | `section` 1 to 16 (**1**). The learner sees the name of each section                                                                                                                           | The learner reads the text of the open section                                                                                                                                             |
| `spray-bottle`     | `label` **`none`**, `name-only` or `name-and-dangers`                                                                                                                                          |                                                                                                                                                                                            |
| `crate`            | `values`: `weight` in pounds, 40 unless set                                                                                                                                                    | `measure` it with the `floor-scale` for `weight`                                                                                                                                           |
| `hand-truck`       | Holds one `crate`. `strapped` **`no`** or `yes`                                                                                                                                                |                                                                                                                                                                                            |
| `site-path`        | `cleared` **`no`** or `yes`. `place` a `crate` or the `hand-truck` on it with `to`, and it goes to the end of the path                                                                         | `arrived`, for what is there now: `nothing`, `safe`, or `slid-off` when a load on the truck had no strap                                                                                   |

- `values` of `"bent-rung": 1` give a ladder that must not be used. Only `inspect` and the picture tell, not the name and not a message. There is room for two ladders at the house and no more. The first one in the list is seen from its side, which shows how it leans.
- `steady` leaves out `above-edge` and `tied`, so check those in steps of their own.
- Site Bond 40 is a made-up glue, and the thing says so. Its 16 sections stand in `src/env/equipment/building.ts`.
- The learner can pick up any crate, also to put it on the truck. Only the way along the path is refused by hand when it is heavier than 50 lb. At the end of the path it can come off the truck, and the truck can go back for the next one.
- An empty truck loses its strap, so strap it after loading.

Where the limits come from:

| Limit                                                                                                                                                     | Source                                                                                                                                                                                                                                                                                                                                                                        |
| --------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The foot stands a quarter of the working length out, and the rails go 3 ft above the edge. A ladder with a bent or broken part gets a tag and is not used | [29 CFR 1926.1053](https://www.osha.gov/laws-regs/regulations/standardnumber/1926/1926.1053) (b)(5)(i), (b)(1) and (b)(16). The rule says about a quarter. That 3.5 to 4.5 counts is our choice                                                                                                                                                                               |
| Top rail from 38 to 45 in, no gap wider than 1 in between planks, hard hats                                                                               | [29 CFR 1926.451](https://www.osha.gov/laws-regs/regulations/standardnumber/1926/1926.451) (g)(4)(ii), (b)(1)(i) and (h)(1), and [29 CFR 1926.100](https://www.osha.gov/laws-regs/regulations/standardnumber/1926/1926.100) (a) for hard hats wherever things can fall. The rule on scaffolds has exceptions for a higher rail and a wider gap, which the workshop leaves out |
| Locked wheels                                                                                                                                             | [29 CFR 1926.452](https://www.osha.gov/laws-regs/regulations/standardnumber/1926/1926.452) (w)(2)                                                                                                                                                                                                                                                                             |
| Name and dangers on a bottle, and the sections of a data sheet                                                                                            | [29 CFR 1910.1200](https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.1200) (f)(6) and appendix D. A bottle that one person fills and uses up at once needs no label (f)(8), which the workshop leaves out                                                                                                                                                   |
| 50 lb by hand                                                                                                                                             | NIOSH starts at 51 lb for the best way to lift, and takes off for each thing that makes it harder: [Applications manual for the lifting equation](https://stacks.cdc.gov/view/cdc/110725). There is no legal limit                                                                                                                                                            |

That the locks have to be closed, and that a load needs a strap, follows from how these things work. The model leaves out soft or sloping ground, wind, power lines, the overlap of the two parts of the ladder, and how to climb. Nobody who works on building sites has checked it yet.

## The metal shop

The `metal-plate` is mild steel, 4 by 3 inches and 1/4 inch thick. `mark-x` (0.5 to 3.5 in) and `mark-y` (0.5 to 2.5 in), in steps of 1/16 inch, choose the place that is worked on. For a second hole, set another place. Going back to an earlier place finds what is there.

| Work                 | How                                                                                                                                                                                          | What a step can check on the plate                                                                                                                                                    |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Lay out              | `use` the `scriber` on the plate, then the `center-punch`                                                                                                                                    | `marked` and `punched`, both for the place it is set to now                                                                                                                           |
| Drill                | `place` the plate on the `drill-press`. `set` `held` to `in-vise`, `guard` to `down`, `bit` and `speed` (300 to 3500 turns a minute). `switch-on`, then `set` `lever` to `down`              | `holes`, a number. `hole-1-x`, `hole-1-y` and `hole-1-size` in inches, and the same for each next hole in the order of the marks. `burrs`, and `finish`: `smooth`, `torn` or `burned` |
| Cut a thread         | Take the plate off. `set` `turn-back` on the `hand-tap` to `yes`, then `use` it on the plate                                                                                                 | `tapped`, the number of holes with a thread                                                                                                                                           |
| Take off sharp edges | `use` the `metal-file` on the plate, or hold the plate and `use` it on the `bench-grinder` (`target` is the grinder, `with` is the plate)                                                    | `burrs` and `sharp-edges` are false. The grinder reaches only the outer edges                                                                                                         |
| Mill                 | `place` the plate on the `mill`. `set` `clamped` to `yes`, `speed` (200 to 3000), `feed` (1 to 30 in/min) and `depth` (0.01 to 0.2 in). `switch-on`, then `set` `table` to `past-the-cutter` | `thickness` in inches, also with the `caliper`, and `finish`: `smooth`, `torn`, `burned` or `wavy`                                                                                    |

- `bit` is `quarter-inch` at the start, `for-thread` (0.201 in) or `small` (1/8 in). A 1/4-20 tap needs `for-thread`. In a wider hole it does not cut, and in a narrower one it is refused.
- Without a dent, the bit slides 1/16 inch toward the middle, and `hole-1-x` shows it.
- A bad hole or a cut too many cannot be undone. The learner can `set` `piece` to `new-one` at any time and start again with a new plate, so say so in the lab. It goes back to `this-one` by itself.
- `finish` is that of the last cut. `face` is that of the last pass of the mill.
- To drill again, `set` `lever` to `up` first. Bring the `table` back to `at-the-start` before the next pass.
- The drill press and the mill need speeds that suit the width of the tool. A bit of 0.201 inch runs well at about 1400 to 2400 turns a minute, one of 1/4 inch at 1100 to 1900, and the cutter of the mill (1/2 inch, four edges) at 600 to 900. The mill also wants 0.001 to 0.003 inch for each edge, which is 4 to 9 in/min at 800 turns, and no more than 1/8 inch deep.
- On the `bench-grinder`, `rest-gap` starts at 1/4 inch and `tongue-gap` at 1/2 inch, and it does not start before they are 1/8 and 1/4 inch or less. `safe-gaps` shows both at once.
- `values` of `thickness` give the plate another thickness.

Where the numbers come from:

- Speed: about 100 feet a minute at the edge of the tool for mild steel, as on the [lathe](#the-lathe). The range of 70 to 130 is our own choice. Drilling slowly is less harmful in life than it is here. The feed of the mill, 0.002 inch for each edge of a 1/2 inch cutter, follows [Penn Engineering's guide](https://medesign.seas.upenn.edu/index.php/Guides/FeedsAndSpeeds). Its limits and the depth are ours.
- Tap: the 0.201 inch bit (number 7) is in [this table of tap drills](https://littlemachineshop.com/reference/tapdrill.php). Turning forward and back half a turn follows [Oregon's manufacturing course](https://openoregon.pressbooks.pub/manufacturingprocesses45/chapter/unit-5-tapping/).
- Grinder: [29 CFR 1910.215](https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.215) (a)(4) and (b)(9).
- The model leaves out oil, heat in the work, worn tools, the ring test of the wheel, and holding the plate while it is tapped.

## Cutting steel

Both torches cut a strip of steel 1/4 inch thick that lies ready. `"stainless": 1` or `"aluminum": 1` in `values` give another metal. Gas does not cut those two, and plasma cuts all three.

| `gas-cutting-set`                  | Values, with the start in bold                                                         |
| ---------------------------------- | -------------------------------------------------------------------------------------- |
| `cylinders`                        | **`loose`**, `chained`                                                                 |
| `oxygen-valve`, `fuel-valve`       | **`closed`**, `open`                                                                   |
| `oxygen-pressure`, `fuel-pressure` | 0 to 60 psi (**10**) and 0 to 20 psi (**8**). More than 15 psi of acetylene is refused |
| `joints`                           | **`as-found`**, `tightened`                                                            |
| `flame`                            | **`off`**, `sooty`, `neutral`, `sharp`                                                 |
| `cutting-lever`                    | **`released`**, `pressed`                                                              |

1. `set` the cylinders to `chained`, open both valves and set the pressures. The spray needs gas in both hoses.
2. `use` the `leak-spray`. `leak` turns from `untested` to `none` or `found`. With `"loose-joint": 1` in `values` one joint leaks: close both valves, `set` `joints` to `tightened`, open them and spray again.
3. `use` the `spark-lighter`, which needs `cutting-goggles`, `welding-gloves` and `welding-jacket`. The flame is `sooty` then. `set` it to `neutral`.
4. `set` `cutting-lever` to `pressed`. `cut-quality` is `clean` with a neutral flame, 25 to 40 psi of oxygen and 3 to 5 psi of acetylene. Otherwise it is `ragged`, `wide` or, when it does not cut at all, `no-cut`, and the message says why.
5. `set` `flame` to `off` and close both valves. Closing a valve while the torch burns puts it out too.

The valves cannot be opened while the arc of a `plasma-cutter` burns. The room refuses it as unsafe, because the arc would light the acetylene, and because clothes burn very fast in air with too much oxygen. It says so in the words of `cut-and-choose-metals`, which the owner signed. It does not refuse to start the arc beside an open cylinder: a lab that has both has to say so in a hazard.

The `plasma-cutter` needs `welding-helmet`, `welding-gloves` and `welding-jacket`. `set` `amperage` (10 to 60 A, **20**), `travel-speed` (10 to 120 in/min, **100**) and `air-pressure` (40 to 120 psi, **50**), `switch-on`, then `set` `trigger` to `pressed`. `cut-quality` is `clean` at 40 to 50 A, 40 to 70 in/min and 80 to 100 psi. Otherwise it is `not-through`, `slag`, `wide` or `ragged`.

`cut-quality` starts as `untried`. The lab goes on after a bad cut: release the lever or the trigger, change one thing and cut again.

Where the numbers come from:

- Acetylene up to 15 psi: [29 CFR 1910.253](https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.253) (a)(2). Chains, no matches, and testing hoses and torches before use: [29 CFR 1926.350](https://www.osha.gov/laws-regs/regulations/standardnumber/1926/1926.350) (a)(7), (g)(3), (f)(3) and (g)(2). Goggles of shade 3 or 4 are the least for this kind of cut, by [29 CFR 1910.252](https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.252) (b)(2). Ours are shade 5.
- 30 psi of oxygen and 3 psi of acetylene for 1/4 inch steel, the look of the flames, the soapy water and what a wrong pressure does: [Fundamentals of gas cutting and welding](https://www.cedengineering.com/userfiles/D06-002%20-%20Fundamentals%20of%20Gas%20Cutting%20and%20Welding%20-%20US.pdf). How far the pressures can be off is our own choice. Every tip has its own table.
- Plasma: [Hypertherm's cut charts for 45 A](https://xnet.hypertherm.com/Xnet/library/download/?file=HYP189352) give 48 in/min for the best cut in 1/4 inch steel and 72 for a fast one. Its [manual](https://stvcnc.com/wp-content/uploads/2021/02/Powermax45XP_Manual_R.pdf) asks for 80 to 100 psi of air. The limits of the current are ours. The sparks tell the speed, by [Miller](https://www.millerwelds.com/resources/article-library/8-plasma-cutting-tips-to-improve-results): they slant back by 15 to 20 degrees when it is right, fall straight down when it is too slow, and spray back when it is too fast.
- The model leaves out heating the edge, which the message tells, the speed of a gas cut, bleeding the hoses, the clamp of the plasma cutter, the smoke, and clearing away what can burn. A course has to say those. Nobody who does this work has checked it yet.

## The house frame

The `drawing-set` has the sizes, and the learner builds what it says. Its `values` and those of the frame are separate. Give the frame only what its row lists, the same as on the drawing. Any other name, such as `run`, `pitch` or `spacing` on the frame, sets where that setting starts, and then the learner finds it done.

| Equipment     | Settings, with the start in bold                                                                                                                           | Values it takes                                                                                                                             | Results                                                                                                                                                                                                                                            |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `drawing-set` | `sheet` **`floor-plan`**, `section`, `stair-detail`, `roof-detail`                                                                                         | `length` 16 and `width` 12 ft, `depth` 4 in, `spacing` 16 in, `total-rise` 105 in, `run` 10 in, `span` 12 ft, `pitch` 6, `joist-span` 12 ft | The learner reads the sizes on the open sheet, in the picture and as text                                                                                                                                                                          |
| `stair-frame` | `risers` 3 to 20 (**12**), `rise` 4 to 10 in in steps of 1/16 (**8**), `run` 8 to 14 in in steps of 1/4 (**9**)                                            | `total-rise`                                                                                                                                | `last-step`, how many inches higher the last step up is than the others. `even`, true up to 3/8 in either way. `within-limits`, true when the steps are `even`, none is higher than 7 3/4 in and the `run` is 10 in or more. `total-run` in inches |
| `roof-frame`  | `pitch` 2 to 12 in on 12 (**3**), `rafter` 36 to 240 in in steps of 1/8 (**72**)                                                                           | `span`                                                                                                                                      | `fits`, true within 1/8 in. `ridge-height` above the walls, in inches                                                                                                                                                                              |
| `floor-frame` | `spacing` 12 to 24 in in steps of 0.8 (**24**). `opening`, the hole for the stairs: **`open`**, `loose-board` or `marked-cover`. `place` the `joist` in it |                                                                                                                                             | `panel-fits`, true with all joists in and one under the end of a 96 in panel: at 12, 16, 19.2 or 24 in. `flat`, true when the crown of the joist is up                                                                                             |
| `joist`       | `crown` **`down`** or `up`                                                                                                                                 |                                                                                                                                             |                                                                                                                                                                                                                                                    |

- `measure` with the `tape-measure`: the `stair-frame` gives `total-rise`, and the `roof-frame` gives `span`.
- The number of steps counts the steps up, with the last one onto the upper floor. So there is one board to step on less, and `total-run` is `risers` less one, times `run`.
- The last step takes up what is left of the height. In sixteenths, 14 steps can be off by 7/16 in at worst, so choose a `total-rise` that works out, and check it.
- The length of a rafter goes from the middle of the ridge to the outside of the wall. A rafter that is only as long as half of the span is the usual mistake, and for a `span` of 12 ft that is how it starts. For another one, `values` of `rafter` set the start. The longest rafter, 240 in, is enough for a `span` of 28 ft at any slope.
- The trial of the roof stands close to the ground, so that nobody has to climb.
- `panel-fits` and `flat` need the `joist`, so list it with the `floor-frame`.
- The first distance between joists starts at the outer edge of the frame, and the others go from middle to middle. That is why every mark after the first is a full `spacing` further on, and the panel ends on the middle of a joist.

## The slab, the window and the trench

The first two are in the bay `slab-and-window`, and the trench has a bay of its own, `trench-site`.

| Equipment           | Settings, with the start in bold                                                                                                                                                                                                                     | Values it takes                                                                                                                                                     | Results                                                                                                                                                                                                            |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `slab-form`         | `ground` **`loose`** or `packed`, `depth` 2 to 8 in in steps of 1/2 (**2**), `bars-up` 0 to 6 in in steps of 1/2 (**0**), `order` 0 to 12 cubic yards in steps of 1/4 (**0**), `pour` **`not-yet`** or `poured`, `curing` **`bare`** or `damp-sheet` | `length` 16 and `width` 12, in feet                                                                                                                                 | `filled`: `nothing` until it is poured, then `short`, `right` or `too-much`. `bars`: `too-low`, `right` or `too-high`. `ready`, true with packed ground and the bars in a good place                               |
| `window-unit`       | `shim-left` and `shim-right` 0 to 8 sixteenths of an inch (**0**), `lean` 0 to 8 sixteenths (**0**), a push on the top to the right, `tape` **`none`**, `bottom-up` or `top-down`, `caulk` **`none`**, `sides-and-top` or `all-around`               | In sixteenths: `low-left` 3, how much lower the left end of the opening is, and `skew` 4, how far the top is off to the left. In inches: `width` 36 and `height` 48 | `out-of-level`, how much one side is higher, `diagonal-1`, `diagonal-2` and their `difference`, all in inches. `level` and `square`, true or false. `dry`, true with tape `bottom-up` and caulk at `sides-and-top` |
| `trench`            | `barrier` **`open`** or `closed`                                                                                                                                                                                                                     | `depth` 6 and `soil` 1, how far the soil lies from the edge, in feet. 1 for what is there: `box`, `ladder`, `water`                                                 | `inspect` tells all of these. Nothing offers to go in                                                                                                                                                              |
| `waterproof-gloves` | `wear` them                                                                                                                                                                                                                                          |                                                                                                                                                                     |                                                                                                                                                                                                                    |

- `filled` is `right` from 4 in 100 more than the form holds, up to the first quarter yard past 10 in 100 more. For 16 by 12 ft at 4 in that is 2.5 or 2.75 cubic yards. An order that only just fills the form is `short`. The learner sees it only after the pour.
- The room refuses the pour without `waterproof-gloves` and `safety-glasses`. They hang beside the form and at the gear wall, also when the lab does not list them. After the pour, only `curing` can be changed. With `pour` back at `not-yet` the learner starts again.
- The bars are `right` from the middle of the slab up to 1 1/2 in below its top. At 4 in that is 2 or 2.5 in, at 3 in only 1.5 in, and at less there is no right place.
- The slider for the order ends at 12 cubic yards, so choose a form that holds no more than 11.
- No message says whether the window is level or square until someone measures. `measure` it with the `spirit-level`, which tells the higher side, and with the `tape-measure`, which gives both diagonals. Check `out-of-level` or `difference` for 0 in a `measure` step, because such a step needs a number.
- The window is level when `shim-left` less `shim-right` is `low-left`, and square when `lean` is `skew`. `low-left` can be less than 0, when the right end is lower. `skew` goes from 0 to 8.
- `square` is true when both diagonals are the same on a tape with sixteenths. In a tall and narrow window, 1/16 in of `lean` too much does not show.
- While there is tape around the window, nothing else on it can be changed.
- There is room for two trenches, side by side. A lab that asks for more gets the others on the bench.
- The picture shows the thickness of the slab and the errors of the window larger than they are.

Where the limits come from:

| Limit                                                                                                                                | Source                                                                                                                                                                                                                                                                   |
| ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Steps no higher than 7 3/4 in and no more than 3/8 in apart in height, in houses                                                     | The residential code, in [South Carolina's rules](https://www.law.cornell.edu/regulations/south-carolina/R-8-1210). States and towns can have others                                                                                                                     |
| Steps at least 10 in deep, in houses                                                                                                 | The same code, [section R311.7.5.2](https://www.jaspector.com/codes/irc-2021/ch03-building-planning/stairway-tread-riser-handrail-details/). Workplaces and public buildings have other limits                                                                           |
| Length of a rafter                                                                                                                   | A right triangle with half of the span and the rise. [JLC](https://www.jlconline.com/training-the-trades/framing-square-basics-rafter-layout_o) shows the same with a framing square, measured from the inside of the walls                                              |
| Joists 12, 16, 19.2 or 24 in apart                                                                                                   | [JLC's field guide](https://www.jlconline.com/how-to/framing/dimensional-lumber-floors/dimensional-lumber-floors-field-guide)                                                                                                                                            |
| A cover over a hole that is strong, screwed down and marked                                                                          | [29 CFR 1926.502](https://www.osha.gov/laws-regs/regulations/standardnumber/1926/1926.502) (i)                                                                                                                                                                           |
| Panels that end on the middle of a joist, all crowns the same way                                                                    | [Fine Homebuilding](https://www.finehomebuilding.com/project-guides/framing/installing-floor-joists)                                                                                                                                                                     |
| 4 to 10 in 100 more concrete than the drawing gives                                                                                  | [NRMCA, Ordering ready mixed concrete](https://www.nrmca.org/wp-content/uploads/2021/01/31pr.pdf)                                                                                                                                                                        |
| Bars not below the middle, 1 1/2 in or more of concrete above them, on supports                                                      | [How to reinforce a slab on ground](https://www.forconstructionpros.com/concrete/equipment-products/rebar-accessories-equipment/article/10116892/how-to-reinforce-concrete-slab-on-ground-to-control-cracking), for bars that hold small cracks together                 |
| Trench: held back from 5 ft of depth, a ladder from 4 ft, soil 2 ft or more from the edge, and nobody in it while water stands there | [29 CFR 1926.652](https://www.osha.gov/laws-regs/regulations/standardnumber/1926/1926.652) (a)(1) and [29 CFR 1926.651](https://www.osha.gov/laws-regs/regulations/standardnumber/1926/1926.651) (c)(2), (j)(2) and (h). The room gives no verdict, so the course has to |
| Waterproof gloves and glasses for wet concrete                                                                                       | [CPWR, wet concrete](https://stacks.cdc.gov/view/cdc/157126) and [Portland Cement Association](https://www.cement.org/basics/concretebasics_working.asp)                                                                                                                 |
| Tape at the bottom first, then the sides, then the top. Caulk at the top and the sides, and none across the sill                     | [Building America Solution Center](https://basc.pnnl.gov/resource-guides/fully-flashed-window-and-door-openings)                                                                                                                                                         |

The model leaves out the thickness of the ridge, the notch where a rafter sits on the wall, the overhang of the roof, the boards on the steps, headroom and handrails, nails, how far a joist can reach (the drawing gives `joist-span` for the course to use), the caps on bars that stand up, the pan under the window, how long concrete takes to get hard, and what to do before anyone digs. The course has to say what matters of these. Nobody who builds houses has checked it yet.

## Under the car

Give the `car-wheel` a `pressure` in `values`, in psi. The learner reads it from the `tire-gauge` and can compare it with the job card, and a step can check `pressure`. Without it, the gauge shows no number.

| Equipment     | Settings, with the start in bold                                                                                                           | Values it takes                                                                     | Results                                                                                                      |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `code-reader` | `use` it on the `car`, in the `automotive-bay`. `clear` **`no`** or `yes`                                                                  | On the `car`: `code`, 301 unless set. 0 is a car without a fault                    | `code`, a number. The learner sees P0301 and what it means                                                   |
| `sensor-plug` | In the `automotive-bay`. `state` **`loose`** or `plugged-in`, only with the ignition off                                                   |                                                                                     | `inspect` tells whether it hangs loose                                                                       |
| `brake-disc`  | `measure` it with the `micrometer`, or `place` it on the `front-axle`. `verdict` **`none`**, `keep` or `replace`                           | `thickness` 23.4 and `limit` 23, in millimeters                                     | `thickness`. The limit stands on the edge, and `inspect` tells it                                            |
| `front-axle`  | `rock` **`not-yet`**, `top-and-bottom` or `side-to-side`. `verdict` **`none`**, `nothing`, `ball-joint`, `tie-rod-end` or `shock-absorber` | `worn`: 0 nothing, 1 the ball joint, 2 the end of the tie rod, 3 the shock absorber | `play`: `untested`, `none` or `some`, for the place that is rocked now. `disc`: `none`, `good` or `too-thin` |

- With `clear` the code goes away for good only when the `sensor-plug` is `plugged-in`, and only for code 118. Every other code comes back. After each reading, `clear` is `no` again.
- Codes with a meaning: 118, 128, 171, 300 to 308, 420, 455 and 500. For others the screen says that the book of the car has it.
- A worn ball joint shows only at the top and the bottom, and a worn tie rod only at the sides. `inspect` tells about oil on the shock absorber. No message names the `verdict` or says whether it is right.
- A car gives one code. A lab about finding a fault can use the `multimeter` and others for the test that has to follow.
- Both sizes are rounded to hundredths of a millimeter, and a disc of exactly the limit is `good`. No message compares it with the limit, not even when the disc is on the hub.

## The conduit bench

| Equipment        | Settings, with the start in bold                                                                                                                                                                                                                                                                | Results                                                                                                                                                               |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `conduit`        | `mark-1` 0 to 108 in (**0**) and `mark-2` 0 to 114 in (**0**), in steps of 1/4, from the left end. `roll` before the second bend: **`none`**, `nearly-half` or `half`. `size` **`half-inch`**, `three-quarter-inch` or `one-inch`. `wires` 0 to 40 (**0**). `piece` **`this-one`** or `new-one` | `bends` 0 to 2, `angle-1` and `angle-2` in degrees, `offset` in inches, `parallel`, `flat`. `matches` is true within 1/4 in of the value `needed-offset`. `wires-fit` |
| `conduit-bender` | `angle` **`ten`**, `twenty-two` (22 1/2), `thirty`, `forty-five` or `sixty`. `use` it on the conduit once for each mark                                                                                                                                                                         |                                                                                                                                                                       |
| `code-pages`     | `page` 1 to 6 (**1**): contents, bends and supports, wires in a conduit, space in a box, grounding, long runs                                                                                                                                                                                   | The learner reads the open page                                                                                                                                       |

- `offset` is the distance between the marks times the sine of the angle. At 30 degrees that is half of it. Electricians divide by 6, 2.6, 2, 1.4 and 1.2 instead, which is as good for all but long offsets at 10 degrees. It is 0 until both bends are made with the same angle and `roll` at `half`.
- `measure` the conduit with the `tape-measure` for the `offset`, in sixteenths.
- A bend cannot be undone. `set` `piece` to `new-one` for a new conduit. The marks stay where they were. `piece` goes back to `this-one` at once, so no step can ask for `new-one`. Ask for `bends` 0 instead.
- `wires-fit` is true when there are wires and no more than the code allows. No message says so, because the answer is on page 3. `gauge` in `values` of the conduit can be 14, 12 (the usual one) or 10.
- The pages are written for this workshop. Their text is in `src/env/equipment/repair.ts`.

Where the limits come from:

| Limit                                                                           | Source                                                                                                                                                                                                                                                    |
| ------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Where to rock a wheel, and what a wet shock absorber means                      | [How to check a front end](https://www.yourmechanic.com/article/how-to-check-a-front-end-assembly)                                                                                                                                                        |
| A least thickness on the disc, measured with a micrometer at six places or more | [Tire Review](https://www.tirereview.com/brake-rotors-measure-cut/). 23.4 and 23 are made up                                                                                                                                                              |
| How a code is built                                                             | [Haynes](https://us.haynes.com/blogs/tips-tutorials/what-are-diagnostic-trouble-codes)                                                                                                                                                                    |
| Marks for an offset, and half a turn before the second bend                     | [Hand bending conduit](https://www.mikeholt.com/documents/freestuff/Hand_bending_conduit_and_tubing_by_Bill_Bamford.pdf)                                                                                                                                  |
| Wires in a steel tube, with the thin cover called THHN                          | [Conduit fill table](https://www.elliottelectric.com/StaticPages/ElectricalReferences/ElectricalTables/Conduit_Fill_Table.html)                                                                                                                           |
| Space for each wire in a box                                                    | [EC&M](https://www.ecmweb.com/code-basics/nec-requirements-sizing-outlet-boxes), and for ground wires, which changed in 2020, [EC&M](https://www.ecmweb.com/national-electrical-code/quizzes/article/21130725/code-quiz-box-volume-calculations-and-egcs) |
| 360 degrees of bends, supports at 3 and 10 feet                                 | [A study guide for electricians](https://open-exam-prep.com/study-guides/wa-electrician/wiring-methods-raceways-boxes/raceways-conduit-fill)                                                                                                              |

The model leaves out how a car is lifted and made safe, the wheel that comes off first, the wheel bearing (a worn one gives play too), how a spring is squeezed to take it out, how tight each nut has to be, the length that a conduit loses in a bend, the curve of the bend itself, how much less current each wire may carry when there are more than three, and pulling the wires. A mechanic and an electrician have not checked it yet.

## The bathroom corner

| Equipment          | Settings, with the start in bold                                                                                                                                                                                        | Results                                                                                                                                            |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `plumbing-drawing` | `sheet` **`floor-plan`**, `riser` or `sink-detail`. `values`: `drain-height` 18, `supply-height` 21 and `slope` 0.25, in inches                                                                                         | The learner reads the sizes, on the sheet and in words                                                                                             |
| `plastic-pipe`     | `cut-end` **`rough`** or `smooth`. `use` the `pipe-primer` and then the `pipe-cement` on it, with safety glasses on. `turn` **`none`** or `quarter-turn`. `held` **`no`** or `yes`. `piece` **`this-one`** or `new-one` | `joint`: `none` until the cement is on, then `weak`, and `sound` when nothing was left out                                                         |
| `wash-basin`       | `trap` **`none`**, `flat` or `right`. `slip-nuts` **`loose`** or `hand-tight`. `stopper` **`open`** or `closed`. `supply` **`off`** or `on`                                                                             | `leak`: `untested`, `pours`, `drips` or `none`. `drains`: `untested`, `onto-the-floor`, `smells` or `well`. `water` is true while the sink is full |
| `toilet`           | `ring` **`old`** or `new`. `bolts` **`one-side`** or `evenly`                                                                                                                                                           | `rocks`. `leak`                                                                                                                                    |

- To test the sink, close the stopper, open the supply valves and open the stopper again. A thin stream alone shows no leak, and the message says so.
- The trap and its nuts can be changed only while the sink is empty and the supply valves are closed. After a change, `leak` and `drains` are `untested` again.
- A new `trap` always comes with loose nuts. With `trap` `none`, the water runs onto the floor at once.
- `turn` and `held` wait for the cement, and `held` comes last, because the cement sets then. `cut-end` comes before the primer: work on the end takes the primer off again.
- A new `ring` means lifting the toilet, so `bolts` is `one-side` again.
- `piece` goes back to `this-one` at once, so no step can ask for `new-one`. Ask for `joint` `none` instead.
- A `set` step can ask only for a setting. To ask for a result such as `leak` or `joint`, use an `inspect` step after it.

## The utility room

| Equipment        | Settings, with the start in bold                                                                                                                                                                                                                                                                                | Results                                                                                                                     |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `water-heater`   | `power` **`on`** or `off`. `temperature` 100 to 150 °F (**150**) and `relief-pipe` **`capped`** or `open-end`, both only with the power off                                                                                                                                                                     | `safe`: 120 °F or less, and an open end                                                                                     |
| `furnace`        | `power` **`on`** or `off`. `call-for-heat` **`off`** or `on`. `watch` 1 to 6 (**1**): the call, the fan in the vent, the igniter, gas and flame, the flame sensor, the big fan. `door` **`closed`** or `open`, only with the power off. `values`: `fault` 0 none, 1 vent blocked, 2 sensor dirty, 3 filter full | `runs`. `stops-at`: 2, 5 or 6 for the three faults. It is 0 when nothing stops it, and also as long as nobody asks for heat |
| `furnace-filter` | `state` **`full`** or `new`, only with the door of the furnace open                                                                                                                                                                                                                                             | A new filter puts fault 3 right                                                                                             |
| `service-card`   | `who` **`nobody`**, `myself` or `licensed-person`                                                                                                                                                                                                                                                               |                                                                                                                             |
| `co-alarm`       | `test` **`not-yet`** or `pressed`. `values`: `level` 0, in ppm                                                                                                                                                                                                                                                  | `alarm`: `sounding` from 70 ppm on, or `silent`. `level`                                                                    |
| `front-door`     | `place` **`inside`** or `outside`                                                                                                                                                                                                                                                                               | `outside`                                                                                                                   |
| `duct`           | `seam` **`open`**, `cloth-tape`, `foil-tape` or `sealant`. `hangers` **`none`** or `spaced`                                                                                                                                                                                                                     | `air-lost` in percent: 25, 15, 3 and 3                                                                                      |

- `inspect` says what a person would see and hear at the step that is watched. No message names the fault or says who may repair it. The gas side never opens.
- For fault 1, a close look at the furnace tells about a nest in the end of the vent.
- While the alarm sounds, everything waits until the learner is `outside`. Looking and walking stay possible. Then helpers come, `level` falls to 0, and the `power` of the furnace is `off`. The learner sets `place` to `inside` to go on, and nothing else works before that. A blocked vent stays blocked.
- The filter shows itself only with the door open.
- One furnace for each lab. A second one shares the filter of the first.
- Pressing the test button does not change `alarm`.
- Nobody opens the relief valve by hand, because the water behind it is hot. There is no setting for it.
- For `air-filter`, which belongs to the indoor unit of the air conditioner, see the climate bench. The filter of the furnace is a thing of its own.

Where the limits come from:

| Limit                                                                              | Source                                                                                                                                                                                                                 |
| ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Smooth end, primer, cement while it is wet, a quarter turn, 30 seconds, fresh air  | [Oatey, solvent cement joints](https://www.oatey.com/faqs-blog-videos-case-studies/blog/how-complete-perfect-solvent-cement-joint)                                                                                     |
| Why a trap needs a vent, and how it is sucked empty                                | [Journal of Light Construction](https://www.jlconline.com/how-to/plumbing/s-traps-vs-p-traps_o)                                                                                                                        |
| A new wax ring each time, and bolts in turn                                        | [Oatey, wax rings](https://oatey.com/faqs-blog-videos-case-studies/blog/how-replace-toilet-wax-ring)                                                                                                                   |
| 120 °F, and how soon water burns                                                   | [CPSC, tap water scalds](https://www.cpsc.gov/s3fs-public/5098-Tap-Water-Scalds.pdf)                                                                                                                                   |
| No cap on the relief pipe, and its end close to the floor                          | [International Code Council](https://www.iccsafe.org/building-safety-journal/bsj-technical/codenotes-water-heater-safety-in-the-i-codes/)                                                                              |
| What a relief valve does                                                           | [Washington State Department of Health](https://doh.wa.gov/sites/default/files/2025-08/water_heater.pdf)                                                                                                               |
| The six steps, and where each fault stops them                                     | [Sequence of operation](https://www.technicalhotandcoldparts.com/content/Sequence-of-Operation-on-a-Gas-Furnace.pdf) and [PICKHVAC](https://www.pickhvac.com/gas-furnace-sequence-operations-step-step-safety-timing/) |
| 70 ppm, and what to do when the alarm sounds                                       | [CPSC, carbon monoxide](https://www.cpsc.gov/Safety-Education/Safety-Education-Centers/Carbon-Monoxide-Information-Center/Carbon-Monoxide-Questions-and-Answers)                                                       |
| 20 to 30 percent of the air lost, and metal tape or sealant in place of cloth tape | [ENERGY STAR](https://www.energystar.gov/saveathome/heating-cooling/duct-sealing). 15 and 3 percent are made up                                                                                                        |
| 18 and 21 inches                                                                   | Usual heights, made up for the lab. A course gives its own                                                                                                                                                             |

The model leaves out how long cement cures before water may run, the gloves for it, closing the valve and emptying the tank before a toilet is lifted, shims under it, the germs that can grow in a tank that is only lukewarm, the heights that a state asks for, the retries and waiting times of a furnace, that a real alarm waits longer the less gas there is, and everything about gas pipes. A plumber and a heating technician have not checked it yet.

## The warehouse

A lab that runs here has `"bay": "warehouse-corner"`. Everything is drawn at about two thirds of its size, and the numbers are the real ones. There is no forklift, because nobody without training may drive one. The study model `forklift` shows how one works.

| Equipment                                | What a learner does, with the start in bold                                                                                                                                            | Results                                                                                                          |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `pallet`                                 | `place` a `carton` on it, up to four. `wrapped` **`no`** or `yes`                                                                                                                      | `weight` in pounds, with 40 for the pallet, and `cartons`                                                        |
| `pallet-jack`                            | `use` it on the `pallet` to push its forks below. `forks` **`down`** or `up`. `place` it, with the pallet, on `rack-bottom`, `walkway` or at `loading-dock`                            |                                                                                                                  |
| `carton`                                 | `place` it on the pallet, on a level of the rack or on the walkway. `values`: `weight` in pounds, 25 unless set. Its label tells the weight                                            | `weight`                                                                                                         |
| `rack-bottom`, `rack-middle`, `rack-top` | Hold cartons: two, three and three. A pallet fits only into `rack-bottom`. `values`: `limit` in pounds for the load sign, 400 unless set                                               | `load`, `over-limit`, and `arrived`                                                                              |
| `pallet-rack`                            | `place` the `barrier` at it. `values` of `"bent-post": 1` bend a front post                                                                                                            | `most-weight`, which is `bottom`, `middle`, `top`, `even` or `nowhere`, `over-limit` for any level, `closed-off` |
| `walkway`                                | `cleared` **`no`** or `yes`. What is placed on it goes to the packing area at its end, with room for two                                                                               | `arrived`                                                                                                        |
| `loading-dock`                           | `blocks` **`away`** or `set`, `door` **`open`** or `closed`. Holds the `dock-plate`, the `barrier` and one pallet. `values` of `"no-trailer": 1` leave the place behind the door empty | `ready` for loading, `closed-off` by the door or the barrier, `can-leave`, `arrived`                             |
| `barrier`, `dock-plate`                  | `place` them                                                                                                                                                                           |                                                                                                                  |

- `arrived` tells about a pallet: `nothing`, `still-raised` while the forks are up, or `safe`. On the walkway, a carton counts too.
- A pallet moves only like this: push the forks below it, raise them, bring the jack to its place, let the forks down, and pick up the jack again. The pallet stays there. A jack that is put back with its forks down leaves the pallet where it was.
- The room refuses what cannot go well, and says why: raising a pallet with loose cartons, a carton over 50 lb that is carried to the rack, the trailer or the packing area, a way that is blocked, a trailer without blocks or without the plate, and every load at a bent post or behind the barrier. It allows too much weight on a level and heavy things at the top, because judging that is the task. The note then says so.
- A lab has room for one pallet and one jack. Give it more cartons instead.
- The bent post is told by the picture and by `inspect`, and by the refusal when a learner loads the rack anyway.
- Taking the dock apart goes in one order: the plate, the door, the blocks. Give each of them a step.
- Check `blocks` and `door` in steps of their own, and `ready` or `can-leave` with `given` or `inspect`.

Where the rules come from:

| Rule                                                                                            | Source                                                                                                                                                                             |
| ----------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Blocks at the wheels before anyone goes into the trailer, a plate that cannot slip over the gap | [29 CFR 1910.26](https://www.law.cornell.edu/cfr/text/29/1910.26) and [Loading docks](https://www.osha.gov/etools/powered-industrial-trucks/workplace/loading-docks), OSHA         |
| An open door without a trailer is closed or blocked, and the edge is marked                     | [Warehousing](https://www.osha.gov/warehousing/hazards-solutions), OSHA                                                                                                            |
| Heavy things low, a clear way                                                                   | [Warehousing](https://www.osha.gov/warehousing/hazards-solutions), OSHA, and [29 CFR 1910.176](https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.176) (a) to (c) |
| A load sign on each level, and nobody near a damaged rack                                       | [Pallet racking guide](https://www.safework.nsw.gov.au/resource-library/pallet-racking-guide), SafeWork NSW                                                                        |
| 50 lb by hand                                                                                   | As at [the building site](#the-building-site)                                                                                                                                      |

The order at the end, with the blocks last, is the one the course `lift-load-and-store` teaches. The model leaves out ramps, wet floors, a dock hook that holds the trailer, how to stack a pallet and how to stand while lifting. Nobody who works in a warehouse has checked it yet.

## Starting and gears

Faults come from `values`: `charge` in percent (100 unless set) and `"corroded": 1` on the `car-battery`, and `"worn": 1` on the `starter`.

| With the `ignition-key` on | `voltage` of the `car-battery` | `voltage` at the `starter` | `crank` on the key |
| -------------------------- | ------------------------------ | -------------------------- | ------------------ |
| No fault                   | 10.8                           | 10.5                       | `fast`             |
| `charge` of 50             | 8.4                            | 8.1                        | `slow`             |
| `charge` of 25             | 6.2                            | 5.9                        | `click`            |
| `corroded`                 | 12.2                           | 6.7                        | `click`            |
| `worn`                     | 9                              | 8.7                        | `slow`             |

- `measure` both with the `multimeter`. With the key off, a full battery shows 12.6 V, one at 75 % 12.4 V, and one at 25 % 12 V.
- Give a lab one battery and one starter. With a second battery, the first one feeds the starter.
- `starts` on the key is true when the engine turns fast.
- `use` the `wire-brush` on the battery for `corroded`, and the `battery-charger` for `charge`. Both need the key off. A worn starter can't be fixed here, so ask the learner to name it.
- The way to find the fault follows [AA1Car on voltage drop](https://www.aa1car.com/library/voltage_drop_testing.htm): the starter should be within 1 V of the battery while the engine turns. The other numbers are ours.
- The `gear-set` has `driver` (8 to 40 teeth), `driven` (8 to 60), `between` (`none` or `one`) and `turns` of the crank. Results are `driven-turns` and `same-way`.

## Safety rules

The shop refuses an unsafe action, says why, and says what to do instead. Nothing happens to the learner, and a lab can see that it was tried.

| Equipment                                                         | Rule                                                                                                                                                                                                                                    |
| ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `welder`, `welding-gun`                                           | Needs `welding-helmet`, `welding-gloves` and `welding-jacket`                                                                                                                                                                           |
| `band-saw`                                                        | Needs `safety-glasses` and `ear-defenders`. Any gloves (`work-gloves` or `welding-gloves`) must be off                                                                                                                                  |
| `wire-brush`, `hand-saw`, `hammer`, `lug-wrench`, `torque-wrench` | Needs `safety-glasses`                                                                                                                                                                                                                  |
| `hand-saw` on a `pine-board`                                      | The board must be in the `vise`. Trying to saw a loose one counts against the safety score                                                                                                                                              |
| `hammer` on a `pine-board`                                        | A board must be in the `vise`, this one or the one it is nailed to. A blow on a loose one is refused, and does not count against the safety score                                                                                       |
| `pipe-cutter`, `turning-tool`, `battery-charger`                  | Needs `safety-glasses`                                                                                                                                                                                                                  |
| `lathe`                                                           | Needs `safety-glasses`, and gloves must be off. The guard must be down to start it, and stays down while it runs. The bar can only be touched or measured when it stands still                                                          |
| `drill`                                                           | Needs `safety-glasses`, and gloves must be off                                                                                                                                                                                          |
| `gauge-set`                                                       | Needs `safety-glasses` and `work-gloves`                                                                                                                                                                                                |
| `test-rig`, `condenser`, `car-battery`                            | Work on them only with the `water-valve`, the `cut-off` or the `ignition-key` off. Measuring is allowed at any time                                                                                                                     |
| `conveyor-motor`, `water-pump`, `heat-pump`                       | Needs `safety-glasses` to start or open. Inside only when locked out and proven dead. See [Locking out a machine](#locking-out-a-machine)                                                                                               |
| `extension-ladder`, `scaffold`                                    | Needs a `hard-hat` to set anything, and to hang a tag on the ladder. It hangs in the bay itself, not at the gear wall                                                                                                                   |
| `site-path`                                                       | Nothing can be brought along it before it is `cleared`. A crate heavier than 50 lb goes on the `hand-truck`                                                                                                                             |
| `center-punch`, `hand-tap`, `bench-grinder`                       | Needs `safety-glasses`. For the grinder, gloves must be off, and both gaps must be narrow enough                                                                                                                                        |
| `drill-press`, `mill`                                             | Needs `safety-glasses`, and gloves must be off. They don't start with a loose plate on them, and the drill press not with its guard up. The plate, the bit and the clamps can only be changed when they stand still and the lever is up |
| `gas-cutting-set`                                                 | No flame with loose cylinders, untested joints or a leak. Joints are tightened only with both valves closed. The goggles, gloves and jacket stay on while it burns                                                                      |
| `plasma-cutter`                                                   | Needs `welding-helmet`, `welding-gloves` and `welding-jacket`                                                                                                                                                                           |
| `practice-board`                                                  | Work on it, or on anything connected to it, only with the `breaker` off. Measuring is allowed at any time                                                                                                                               |

Gear cannot come off while a tool that needs it is in hand or running. Switching off always works. The gear wall also has a `first-aid-kit`.

The rules follow the US workplace rules in 29 CFR 1910: 133 (eyes and face), 138 (hands), 95 (hearing), 147 (lockout), 252 (welding), 212, 213 and 215 (machine guards, woodworking machines and grinders), 253 (gas for cutting) and 333 (work on circuits). Those of the building site are listed [there](#the-building-site), and those of the warehouse [there](#the-warehouse). The workshop is practice. It does not replace training with a qualified person.

## Adding equipment

1. Describe it in `src/env/rooms/workshop-room.ts`, in `src/env/equipment/trades.ts` for the later trades, in `src/env/equipment/building.ts`, `metal.ts` or `warehouse.ts` for the building site, the metal shop and the warehouse, or in `src/env/rigs/service.ts` for the machines that are locked out: name, what a person would see, what it works with, and its safety rules.
2. Draw it in `src/env/rooms/workshop-tools.ts`, or in `workshop-trades.ts`, `workshop-building.ts`, `workshop-metal.ts`, `workshop-warehouse.ts` or `workshop-service.ts` beside it. A fixture is drawn in its bay in `src/env/rooms/workshop.ts`.
3. Add its id to this page. A test checks that all three agree.
