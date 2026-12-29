# The engineering test hall

A long hall with a bay for each kind of rig, so that a learner sees all engineering disciplines side by side. Ask for it with `"room": "test-hall"`, in a course or in the `place` of one lab. See [Rooms that a course names](rooms.md).

| `bay`         | Has                                                                                                |
| ------------- | -------------------------------------------------------------------------------------------------- |
| `entrance`    | `safety-goggles`, `first-aid-kit` and the `data-logger`. The room starts here when no bay is named |
| `materials`   | `load-frame`, `beam-rig` and `column-rig`, with a `test-sample` and a `test-beam`                  |
| `structures`  | `truss-rig` and `soil-box`, with a `drain-rod`                                                     |
| `fluids`      | `flow-bench` and `dye-tube`                                                                        |
| `wind`        | `wind-tunnel`, with a `wing-section` and a `test-body`                                             |
| `machines`    | `rotor-rig` and `heat-exchanger`                                                                   |
| `drives`      | `motor-brake` and `transformer`                                                                    |
| `control`     | `tank-rig` and `microcontroller`, with a `rule-card` and a `program-line`                          |
| `electronics` | `logic-board`, `ac-bench` and `amplifier-board`, with chips, a `transistor` and an `op-amp`        |

**One tool reads every rig.** `measure` a rig with the `data-logger`, and all numbers in the column "Readings" below go into the notebook. The learner carries it from bay to bay. In a lab that names materials, add it to them. A rig also shows its numbers on its own screen and in flat view. The logic board and the microcontroller have no numbers to read, so use `inspect` steps there. Only the truss keeps its forces back until it is read, so that a learner can work them out first.

The settings of a rig are for `set` steps. A result that is not there yet, such as the flow of a pump that is off, is `none`. A study model can stand in this room as in any other.

## Materials

**Pulling a sample.** `place` a `test-sample` on the `load-frame`. The learner sets `stretch`, a step from 0 to 23, and each step is a strain:

| `stretch`   | 0 to 6                                  | 7   | 8   | 9   | 10 to 23                                             |
| ----------- | --------------------------------------- | --- | --- | --- | ---------------------------------------------------- |
| Strain in % | 0, 0.02, 0.04, 0.06, 0.08, 0.1 and 0.12 | 0.2 | 0.3 | 0.5 | 1, 2, 3, 5, 7, 10, 12, 15, 18, 20, 22, 25, 28 and 30 |

Each step shows the test from its start up to that strain, so a learner can go back. The bar is 10 mm thick and measured over 50 mm. Stress is force by the first area.

`values` of the sample: `sample`, which is 1 unless set.

| `sample` | Material         | Stiffness | Yields at | Highest stress  | Breaks at a strain of |
| -------- | ---------------- | --------- | --------- | --------------- | --------------------- |
| 1        | Structural steel | 200 GPa   | 250 MPa   | 400 MPa at 20 % | 28 %                  |
| 2        | Aluminum alloy   | 69 GPa    | 276 MPa   | 310 MPa at 10 % | 15 %                  |
| 3        | Gray cast iron   | 100 GPa   | does not  | 214 MPa         | 0.5 %                 |
| 4        | Nylon            | 2.9 GPa   | 78 MPa    | 82 MPa at 12 %  | 30 %                  |

Readings: `force` in kN, `extension` in mm, `stress` in MPa, `strain` in %, `strength`, which is the highest stress so far, and `permanent`, the strain in % that would stay without the load. A check can also read `broken`. A sample that has broken stretches no further. Stretching or loading anything in this bay further needs the goggles.

**Loading a beam.** `place` a `test-beam` on the `beam-rig`. The learner sets the beam's `shape` (`bar` or `i-beam`), its `depth` from 40 to 400 mm and its `width` from 40 to 200 mm, and on the rig the `span` from 1 to 6 m and the `load` in the middle from 0 to 100 kN. `values` of the beam: `material`, which is 1 for steel, 2 for aluminum and 3 for spruce wood, with a strength of 250, 276 and 40 MPa. The flanges of an I-beam are 0.1 and its web 0.06 of its height.

Readings: `moment` in kN·m, `stress` in MPa, `deflection` in mm, `factor`, which is strength by stress, and `mass` in kg. A check can also read `holds`. The gauges are set to zero with the beam in place, so its own weight is left out. A beam that gives way has no `deflection`. The sag is drawn five times larger than it is.

**Buckling a column.** The `column-rig` pushes on a rod. The learner sets `length` from 200 to 2,000 mm, `ends` (`both-ends-turn`, `one-end-clamped` or `both-ends-clamped`) and `load` from 0 to 20,000 N. `values`: `material` as for beams and `diameter` from 5 to 30 mm, 10 unless set. Reading: `sideways` in mm. A check can also read `buckled` and `crushed`. The rod buckles at Euler's load, with 1, 0.7 or 0.5 of its length counted, and a short one is crushed first. The limit is not told.

## Structures

**A truss.** The learner sets `truss` (`triangle`, `roof-truss` or `bridge-truss`), `height` from 20 to 80 cm, the loaded `joint` and the `load` from 0 to 500 N. The supports A and B are 120 cm apart.

| `truss`        | Joints between A and B                                                            | Rods                                     |
| -------------- | --------------------------------------------------------------------------------- | ---------------------------------------- |
| `triangle`     | C at the top in the middle                                                        | `ab`, `ac`, `bc`                         |
| `roof-truss`   | C at the top and D at the bottom, both in the middle                              | `ac`, `ad`, `bc`, `bd`, `cd`             |
| `bridge-truss` | C and E at the top at a quarter and three quarters, D at the bottom in the middle | `ac`, `ad`, `bd`, `be`, `cd`, `ce`, `de` |

Readings: the force in each rod in N under its two letters, positive when it is pulled and negative when it is pushed together, and `support-a` and `support-b`. They are `none` again when a setting changes. A joint that a truss does not have cannot be loaded. The weight of the rods is left out.

**A wall that holds back soil.** The learner sets on the `soil-box` the `base`, the width of the foot from 0.8 to 4 m, and the `top-load` on the soil from 0 to 30 kPa. `values`: `soil`, which is 1 for sand and 2 for silty soil, `height` of the wall, 3 m unless set, and `blocked-drain`, 1 for a drain that lets no water out. `use` the `drain-rod` on the box to clear it.

Readings: `push` in kN, `overturning` and `sliding`, which are the safety against each, `bearing`, the pressure below the front edge in kPa, and `water` behind the wall in m. A check can also read `stands`, `moves` (`none`, `tips`, `slides`, or `sinks` when the ground gives way), `drains` and `allowed`, the pressure that the ground may carry. The wall moves when a safety falls below 1 or the ground carries three times what is allowed. A design should keep the safety at 1.5 or more, which is for the course to say and cite. The push follows Rankine's rule. With water, the soil is lighter and the water adds its own push and lift. A cut through the wall, its foot 0.4 m and its upright part 0.3 m thick, shows on the front of the box.

## Water and air

**The flow bench.** Switch on the `flow-bench`. The learner sets `pump` (`small`, `medium`, `large`), `speed` from 1,000 to 3,000 rpm, `valve` from 0 to 100 % and `pipe` (`25-mm`, `32-mm`, `40-mm`, `50-mm`). `values`: `lift`, how high the water goes, 0 to 50 m and 3 unless set, `length` of the pipe, 1 to 500 m and 20 unless set, `suction`, how high the pump stands above the water, -5 to 10 m and 1 unless set, and `meter-error` in percent for a flow meter that reads wrong, 0 unless set.

| `pump`   | Head at 3,000 rpm with the valve shut | Flow with nothing in the way |
| -------- | ------------------------------------- | ---------------------------- |
| `small`  | 12 m                                  | 1.5 L/s                      |
| `medium` | 22 m                                  | 4 L/s                        |
| `large`  | 40 m                                  | 10 L/s                       |

Between those two, the head falls with the square of the flow. Readings: `flow` in L/s, `fill-time`, the seconds for 50 L, `venturi`, the pressure difference in kPa, `head` in m, `power` in W, and `suction-head` and `suction-needed` in m. So the flow can be found three ways. The throat of the venturi is half as wide as the pipe, and its flow coefficient is 0.98. A check can also read `velocity` in m/s, `reynolds`, `efficiency` in % and `cavitates`. A pump on a high `suction` starts to rattle and carries no more than its suction head allows.

**Dye in a tube.** On the `dye-tube` the learner sets `speed` from 2 to 50 cm/s and `temperature` from 10 to 60 °C. The tube is 2 cm wide. A check can read `pattern`: `smooth` below a Reynolds number of 2,300, `rough` from 4,000 on, and `changing` between. `reynolds` can be checked too. Readings: `speed` and `temperature`.

**The wind tunnel.** `place` a `wing-section` or a `test-body` in the `wind-tunnel` and set its `speed` from 0 to 40 m/s. The learner sets the `angle` of the wing, from -4 to 20 degrees, or the `shape` of the body: `ball`, `disc`, `cube` or `teardrop`. Readings: `lift` and `drag` in N, and `pressure` of the moving air in Pa. A check can also read `stalled`. The wing has an area of 0.06 m² and stalls above 14 degrees. The bodies are 10 cm across. Their drag coefficients are 0.47, 1.17, 1.05 and 0.05.

## Machines and drives

**Balancing a rotor.** Switch on the `rotor-rig`. The learner sets `speed` from 600 to 3,000 rpm, and with the rotor off the `mass` of one weight from 0 to 30 g and its `angle` in steps of 15 degrees. `values`: the hidden heavy spot, `heavy` from 0 to 30 g, 12 unless set, and `heavy-at` in degrees, 120 unless set, and the `critical` speed from 300 rpm, 1,500 unless set. Readings: `vibration` in mm/s and `high-spot` in degrees. The high spot lags behind the heavy spot, by a quarter turn at the critical speed. A perfect balance needs the mass of `heavy` across from it, so choose a `heavy-at` that is a multiple of 15. Reaching for the weight while the rotor turns is refused as unsafe. The rotor needs the goggles.

**A heat exchanger.** The learner sets `tubes` from 10 to 60, `length` from 0.5 to 3 m, `hot-flow` and `cold-flow` from 0.2 to 2 kg/s, and `direction` (`against-the-hot-water` or `along-with-the-hot-water`). `values`: `hot-in` from 30 to 95 °C, 80 unless set, and `cold-in` from 1 to 29 °C, 15 unless set. Readings: `hot-out` and `cold-out` in °C, `heat` in kW and `area` in m².

**A motor on a brake.** Switch on the `motor-brake`. The learner sets `torque` from 0 to 30 N·m and `frequency` from 20 to 60 Hz. The motor has 4 poles and 1.5 kW, which is about 8 N·m at 1,740 rpm. Readings: `speed` in rpm, `current` in A, `power-in` in W and `power-factor`. A check can also read `power-out`, `efficiency` and `stalled`. Above 25 N·m at 60 Hz it stalls, at 30 Hz already above 18.5 N·m. Then its overload switch opens until the motor is switched off. The goggles are needed.

**A transformer.** The learner sets `voltage` from 0 to 120 V, the `turns` of the second winding from 50 to 600, only with the voltage at 0, and the `load` from 50 to 500 Ω. The first winding has 200 turns. Readings: `output-voltage`, `output-current` and `input-current`. It loses up to a tenth of the voltage at the highest load, and less otherwise.

## Control

The `tank-rig` runs a trial of 400 seconds when it is switched on. The level starts at 20 cm, and at 200 s a second tap opens. The learner sets the target, `setpoint`, and with `controlled-by` who runs the pump:

- `settings`: a controller with `gain` in percent for each centimeter, `integral` and `derivative`. A setting of 0 turns that part off.
- `microcontroller`: the program of the [microcontroller](#a-microcontroller) beside the tank.
- `rules`: a small program of up to 6 cards. `place` a `rule-card` on the rig. The learner sets its `when` (`below` or `above`), `level` in cm and `pump` in percent. The controller reads all cards from top to bottom, again and again. The last one that fits counts, and when none fits the pump stays as it is.

Readings: `overshoot`, `offset` (below the target is negative) and `swing` over the last 40 of the first 200 seconds, `settling-time` in s until the level stays within 2 cm, `dip` after the second tap opens, and `starts` of the pump. A check can also read `overflows`, `highest` in cm, and how the trial ends: `pump-at-end` in percent and `lamp-at-end`, true when the alarm lamp is lit. Those three are `"none"` before a trial.

| `gain`, `integral`, `derivative` | What happens with a target of 60 cm       |
| -------------------------------- | ----------------------------------------- |
| 5, 0, 0                          | It stays 7.7 cm below                     |
| 3, 0.5, 0                        | It goes 9.5 cm past and keeps on swinging |
| 5, 0.1, 10                       | It settles in 63 s without going past     |

### A microcontroller

The `microcontroller` reads the pins of the tank and sets its outputs. `place` up to 8 `program-line`s on it, set `controlled-by` on the tank to `microcontroller`, and switch on the trial. A line says: if a pin reads below or above a number, set an output to a value. The lines run from top to bottom, again and again, and an output keeps its value until a line sets it. The learner sets on each line:

| Setting   | Values                                                                                                                                                                        |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pin`     | `level`, which is A0 and reads 205 for an empty tank and 1,023 for a full one. `float-switch`, D2, reads 1 from 95 cm on. `stop-button`, D4, reads 1 once it has been pressed |
| `when`    | `below` or `above`                                                                                                                                                            |
| `reading` | 0 to 1,023. To ask whether a switch is on, use `above` and 0                                                                                                                  |
| `output`  | `pump`, D9, or `lamp`, D10                                                                                                                                                    |
| `value`   | 0 to 255. 255 is full power for the pump, and anything above 0 lights the lamp                                                                                                |

The level comes as 4 to 20 mA through 250 Ω, so as 1 to 5 V. For a level in cm, the pin reads 205 + 8.18 for each cm. With a broken wire it reads 0, which no level gives. So a program can tell a broken wire from an empty tank, and stop the pump.

`values` of the `tank-rig` make things go wrong, at a time in seconds from 1 to 400: `wire-breaks-at` and `stop-at`, when someone presses the stop button. A wire that breaks fools the controller with settings and the rule cards as well. The page does not tell when it happens, only what follows.

## Electronics

**Logic on a board.** `connect` chips to the `logic-board`. They take its places 1 to 8 in this order, and a chip gets its number from its place. Bring as many of each as the learner may use:

| `equipment`      | Its output                                       |
| ---------------- | ------------------------------------------------ |
| `chip-and`       | 1 when both inputs are 1                         |
| `chip-or`        | 1 when at least one input is 1                   |
| `chip-not`       | 1 when its input is 0                            |
| `chip-nand`      | 0 only when both inputs are 1                    |
| `chip-nor`       | 1 only when both inputs are 0                    |
| `chip-xor`       | 1 when its inputs differ                         |
| `chip-flip-flop` | takes the value of its input on each clock pulse |

The learner sets where each input comes from, `in-1` and on most chips `in-2`: 0 for nothing, 1 to 4 for the switches A to D, and 5 to 12 for the chips 1 to 8. On the board they set `x` and `y`, the number of the chip that lights each lamp, the switches `switch-a` to `switch-d` to 0 or 1, and `pulses`, how many clock pulses have come since the start. `values` of the board: `inputs`, how many switches it has, 1 to 4 and 2 unless set.

A check can read `x-lit` and `y-lit`, and:

- `x-table` and `y-table`, the truth table as a text with a digit for each row, for a lamp that no flip-flop has a say in. With two switches the rows are 00, 01, 10 and 11, with A first. A half adder has `"0110"` for the sum and `"0001"` for the carry, a full adder with A, B and C `"01101001"` and `"00010111"`.
- `x-steps` and `y-steps`, for a lamp that a flip-flop has a say in: the lamp at the start and after each of 7 pulses, all with the switches as they are now. A flip-flop that gets its own output through a NOT chip has `"01010101"`.
- `chips`, how many are on the board. Ask for few to make a design better.

`x-lit` and `y-lit` are true or false for a joined lamp, and `"none"` while it is not joined or flickers.

The board remembers. A flip-flop takes the switches as they were at its pulse, so a learner can load a shift register bit by bit, and two NOR chips in a ring hold a bit. With fewer `pulses` than before, everything starts again from 0. In a table, the digit is `?` where the lamp flickers or depends on what came before, so a latch of two NOR chips has `"?010"` or `"?100"`. The page tells the truth table, so ask the learner to write theirs down first.

**Alternating current.** On the `ac-bench` a source feeds a resistor, a coil and a capacitor, one after the other. The learner sets `volts` from 0 to 24, `hertz` from 10 to 2,000 in steps of 10, `resistor` from 10 to 1,000 Ω, `coil` from 0 to 200 mH and `capacitor` from 0 to 50 µF. At 0 a coil or a capacitor is taken out. `values`: `coil-resistance`, the resistance of the wire in the coil, 8 Ω unless set. The page only says that there is some, so a measured current differs a little from the predicted one, and the learner can find out why. Readings: `current` in mA, `phase` in degrees, above zero when the current lags behind the voltage, `power` in W, `resistor-voltage`, `coil-voltage` and `capacitor-voltage` in V. All are effective values.

**An amplifier.** `connect` a `transistor` or an `op-amp` to the `amplifier-board`. The board has a supply of 12 V. The learner sets the `signal`, 0 to 1,000 mV from the middle to its top, and the `frequency`, a power of ten from 2 for 100 Hz to 6 for 1 MHz.

- On the transistor: `bias`, 0 to 50 µA into the base, and `load`, 0.5 to 10 kΩ to the supply. `values`: `beta`, the current gain, 150 unless set. The gain is the current through it by 25.9 mV, times the load, and turns the signal upside down. The output can go from 0.2 to 12 V.
- On the op-amp: `feedback`, 0 to 100 kΩ, and `ground`, 1 to 10 kΩ. The gain is 1 + `feedback` by `ground`, and falls when gain times frequency comes near 1 MHz. The output can go from -10.5 to 10.5 V.

Readings: `output` in V from the top to the bottom of the wave, `gain`, and `resting-voltage`. A check can also read `clips`, true when the tips are cut off, and `"none"` when no signal comes through. The `gain` is measured, so it falls once the tips are cut off, and it is above zero for the transistor too, though its output is upside down.

## What it leaves out

- The numbers are typical ones for each material and machine, worked out with textbook rules, and not from a real sample. Do not cite them as data.
- Every sample of a kind is the same. Real ones differ, so real tests are repeated.
- Beams break only by bending. Real ones can also buckle sideways or be crushed at the supports.
- The controller sees the level a few seconds late, but without noise.
- The `frequency` changes nothing on the transistor, whose gain falls as well in a real circuit. The op-amp has no limit on how fast its output can climb, and does not fall behind the signal.
- The transistor bends a large signal a little even before its tips are cut off, and its gain changes with heat. Here it does neither.
- Chips switch at once, so nothing is lost on the way. In real ones each step takes some nanoseconds.
- A real microcontroller program also has set-up, timing and a watchdog.
- A real test hall has more rules: guards, a trained operator, and nobody near a sample under load.

No engineer has checked these models yet.
