# The research lab

The lab for courses after grade 12, with instruments that give readings. Ask for it with `"room": "research-lab"`, in a course or in the `place` of one lab. See [Rooms that a course names](rooms.md). The [science lab](science-lab.md) stays the place for beakers, a hot plate, a balance, circuits, a microscope and simple models.

| `bay`       | Has                                                                                                                               |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `entrance`  | `safety-goggles`, `lab-gloves`, `laser-goggles`, `first-aid-kit` and the `data-logger`. The room starts here when no bay is named |
| `chemistry` | `titrator`, `calorimeter` and `half-cells`, with a `salt-jar` and a `metal-block`                                                 |
| `light`     | `spectrophotometer` and `optical-bench`, with a `cuvette` and a `light-source`                                                    |
| `photons`   | `photon-bench` and `key-bench`                                                                                                    |
| `motion`    | `air-track` and `oscilloscope`, with a `sensor`                                                                                   |
| `fields`    | `pendulum-timer` and `magnet-coil`                                                                                                |
| `dna`       | `thermal-cycler` and `gel-box`, with a `sample-tube` and a `dna-ladder`                                                           |
| `microbes`  | `incubator` and `gas-burner`, with a `wire-loop`, a `pipette`, a `culture-bottle` and a `culture-plate`                           |

**One tool reads every instrument.** `measure` with the `data-logger`, and all numbers in the "Readings" below go into the notebook. In a lab that names materials, add it to them. An instrument also shows its numbers on its own screen and in flat view. A reading that is not there, such as the time of a cart that stands still, is `none`.

**Each setting is a fresh run.** When the learner sets a time or a volume, the instrument shows how things stand at that point, from the start. So they can go back and look again.

**Name every sample.** The page describes how a sample looks and never says which one it is, as that is often the learner's work. A name such as "Lamp A" keeps the question open.

## Chemistry

**A titration.** On the `titrator` the learner sets `added`, 0 to 50 mL of base in steps of 0.05, and an `indicator`: `none`, `phenolphthalein`, `bromothymol-blue` or `methyl-orange`. Adding more needs the goggles. At the end of a strong acid one step takes the pH from 7 to 10, so ask for the first pink that shows, with a range for `added`.

| `values`             | Means                                                                                                | Unless set |
| -------------------- | ---------------------------------------------------------------------------------------------------- | ---------- |
| `acid`               | 1 for a strong acid (hydrochloric), 2 for acetic (pKa 4.76), 3 for phosphoric (2.15, 7.20 and 12.35) | 1          |
| `concentration`      | of the acid in mmol/L, 1 to 1,000                                                                    | 100        |
| `volume`             | of the acid in mL, 5 to 100                                                                          | 25         |
| `base-concentration` | of the sodium hydroxide in mmol/L, 10 to 1,000                                                       | 100        |

Readings: `added` and `ph`. A check can also read `color`: `clear`, `pale-pink`, `pink`, `yellow`, `green`, `blue`, `red` or `orange`. The text gives the volume of the acid and the strength of the base, and never the strength of the acid.

**Heat in a cup.** `place` a `salt-jar` or a `metal-block` in the `calorimeter`. It falls into the water after half a minute. The learner sets `grams` on the jar, 1 to 20, and on the calorimeter the `water`, 50 to 250 mL, and `minutes`, 0 to 10 in steps of 0.5. The water starts at 21 °C. Reading: `temperature` in °C. The jar needs goggles and gloves, and everything else here goggles.

| `values`                        | Means                                                                                                                                            |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `salt` of the `salt-jar`        | 1 ammonium nitrate (takes 25.7 kJ/mol), 2 calcium chloride (gives 81.3), 3 sodium hydroxide (gives 44.5), 4 table salt (takes 3.9). 1 unless set |
| `metal` of the `metal-block`    | 1 aluminum, 2 copper, 3 iron, 4 lead, with 0.897, 0.385, 0.449 and 0.129 J for each gram and degree. 1 unless set. It starts at 100 °C           |
| `mass` of the `metal-block`     | 20 to 500 g, 100 unless set                                                                                                                      |
| `cup-heat` of the `calorimeter` | what the cup itself takes, 0 to 200 J for each degree, 40 unless set                                                                             |

The cup loses 1.2 % of the difference each minute. So the highest reading is a little too low, and drawing the line back gives a better one. The learner needs `cup-heat`, or finds it with a known sample. The text about the jar and the block says what is in them, unlike elsewhere in this room.

**A cell.** On the `half-cells` the learner sets the metals `left` and `right`, each a number from the table, `left-strength` and `right-strength`, the power of ten of each solution in mol/L from -4 to 0, and the `bridge` (`away` or `over-the-beakers`). Reading: `voltage` in V, of the right strip against the left one. It follows the Nernst equation at 25 °C.

| `left`, `right`       | 1 copper | 2 zinc | 3 silver | 4 iron | 5 lead | 6 magnesium |
| --------------------- | -------- | ------ | -------- | ------ | ------ | ----------- |
| Standard potential, V | 0.34     | -0.76  | 0.80     | -0.44  | -0.13  | -2.37       |

## Light

**A spectrophotometer.** `place` a `cuvette` in it. The learner sets `wavelength`, 400 to 700 nm in steps of 5, and `zero` to `set`, which takes what is in the holder as nothing. Glass and water take a little light too, so a cuvette with water comes first. A new wavelength needs a new zero. Only one cuvette fits, so ask for the first one to be taken out. The page and the notebook say what the zero was set on. To set it once more at the same wavelength, choose `not-set` first. Readings: `absorbance` and `transmittance` in %.

| `dye` | Looks  | Takes the most light at | L/(mol·cm) there | Like                   |
| ----- | ------ | ----------------------- | ---------------- | ---------------------- |
| 1     | Purple | 525 nm                  | 2,350            | Potassium permanganate |
| 2     | Blue   | 630 nm                  | 130,000          | Food dye Blue 1        |
| 3     | Red    | 504 nm                  | 25,900           | Food dye Red 40        |
| 4     | Yellow | 427 nm                  | 27,300           | Food dye Yellow 5      |

`values` of the cuvette: `dye`, 1 unless set, and `concentration` in µmol/L, 0 to 5,000. Without it, the cuvette holds water. The cuvette is 1 cm wide. Above an absorbance of about 2, stray light bends the line, and nothing reads above 3.4. For a spread between samples, give repeats slightly different concentrations.

**Lines and stripes.** `place` a `light-source` on the `optical-bench`. The learner sets the `slide` (`grating-300`, `grating-600` or `two-slits`), the `distance` to the screen, 50 to 200 cm, the `order` of the lines to read, 1 to 3, and the `gap` between the two slits, 0.1 to 0.5 mm. The screen reaches 100 cm to each side.

| `source` | Is                     | Bright lines in nm                       |
| -------- | ---------------------- | ---------------------------------------- |
| 1        | Hydrogen               | 410.2, 434.0, 486.1, 656.3               |
| 2        | Helium                 | 447.1, 492.2, 501.6, 587.6, 667.8        |
| 3        | Mercury                | 404.7, 435.8, 546.1, 577.0, 579.1        |
| 4        | Sodium                 | 589.3, two lines that are seen as one    |
| 5        | Neon                   | 585.2, 614.3, 633.4, 640.2, 703.2        |
| 6        | A laser                | `wavelength` in `values`, 650 unless set |
| 7        | A lamp with a hot wire | All, from 400 to 700                     |

Readings with a grating: `line-1` to `line-5`, the places of the lines in the order of the table, in cm from the middle. For the white lamp they are the two ends of the band. Reading with two slits, only for the laser: `fringe` in mm, from one stripe to the next. The screen then shows its middle 6 cm enlarged, with a scale in mm. The page also tells the color of each line.

## Single photons

**An interferometer.** The `photon-bench` sends light of 800 nm to a splitter, along two paths with a mirror in each, and to a second splitter with a detector on each side. The light is invisible, so switching the source on needs the `laser-goggles` from the entrance. Start the lab at `entrance`, and add them to the materials. The learner sets:

| Property          | Values                                       | Unless set       | Does                                                                                |
| ----------------- | -------------------------------------------- | ---------------- | ----------------------------------------------------------------------------------- |
| `on`              | switch                                       | off              | The source                                                                          |
| `source`          | `single-photons`, `dim-laser`                | `single-photons` | Single photons never click at both detectors at once. Laser pulses sometimes do     |
| `rate`            | `ten`, `hundred`, `thousand`, `ten-thousand` | `thousand`       | Photons or pulses in the second that is counted                                     |
| `first-splitter`  | `in`, `out`                                  | `in`             | Out, all light takes the lower path                                                 |
| `second-splitter` | `in`, `out`                                  | `in`             | Out, the upper path ends at detector 1 and the lower one at detector 2              |
| `phase`           | 0 to 360° in steps of 15                     | 0                | A glass plate in the upper path                                                     |
| `trim`            | -400 to 400 nm in steps of 10                | 0                | Makes the upper path longer. 800 nm are one full turn of the phase, 10 nm are 4.5°  |
| `block`           | `none`, `upper`, `lower`                     | `none`           | A card in one path                                                                  |
| `half-wave`       | 0 to 90° in steps of 7.5                     | 0                | Turns the polarization of all photons by twice its angle. They start at 0°          |
| `marker`          | `in`, `out`                                  | `out`            | A half-wave plate at 45° in the upper path. It turns 0° into 90° and marks the path |
| `polarizer`       | `none`, `at-0`, `at-45`, `at-90`, `at-135`   | `none`           | One in front of each detector                                                       |

Readings: `detector-1`, `detector-2` and `both`, clicks in one second. In a perfect bench with both splitters in, all photons go to detector 1 at a phase of 0°, half to each at 90°, and all to detector 2 at 180°. Each `measure` counts a new second, so the numbers scatter as chance does. With 1,000 photons and half to each side, expect 450 to 550. A pulse of the dim laser has no photon in 37% of cases, and a detector clicks at most once for each pulse. So 1,000 pulses give about 632 clicks where 1,000 single photons give 1,000.

| `values`  | Means                                                                            | Unless set |
| --------- | -------------------------------------------------------------------------------- | ---------- |
| `drift`   | how many nm the upper path has become longer, -390 to 390 in steps of 10         | 0          |
| `overlap` | how well the two paths lie on each other, 50 to 100 %. Less gives weaker stripes | 100        |
| `seed`    | another number gives other chance results                                        | 1          |

**A bench that has drifted.** Give it a `drift`. The page never tells it. At a phase of 0° detector 2 then clicks, though it should stay dark. One count leaves two answers, since a path that is too long and one that is too short look the same. A second count at 90° tells which. The learner sets `trim` to the opposite of the drift. Check `trim` in the `set` step. A later `measure` or `inspect` step can also ask for `path-error` in its `given`. It is what is left in nm, and 0 is right. Ask for the counts at 0° with `rate` at `ten-thousand`: near the right place 10 nm move only about 15 of 10,000 photons, so accept a `path-error` from -20 to 20. Setting `phase` to 90° shows the same 10 nm as about 390 photons.

**Which way it went.** Put the `marker` in, and the counts no longer follow the phase, since each photon carries the mark of its path. Set the `polarizer` to `at-45`, and half of the photons pass and follow the phase again. At `at-135` they follow it the other way round. With the `half-wave` plate at 22.5° the polarization is at 45° in both paths, and the marker marks nothing.

**A key from photons.** The `key-bench` plays the method of Bennett and Brassard from 1984, known as BB84. The learner sets `photons`, 100 to 4,000, `sender-basis` and `receiver-basis` (`random`, `upright` or `diagonal`), `compare`, the percent of the kept bits that are compared, 10 to 90, and the `listener` (`none`, `random` or `upright`). Then they switch it `on`, and set the `decision` to `use-it` or `throw-it-away`. A new run or a new setting puts it back to `not-made-yet`. A key without any bits cannot be used. The notebook names a listener only when the learner set it. Readings: `kept`, `compared`, `errors`, `error-rate` in % and `key-length`.

| `values`   | Means                                                                                                           | Unless set          |
| ---------- | --------------------------------------------------------------------------------------------------------------- | ------------------- |
| `listener` | 0 nobody, 1 reads in a direction by chance, 2 always reads upright. The page then never tells that there is one | The learner sets it |
| `noise`    | percent of the bits that flip on the way, 0 to 25                                                               | 0                   |
| `seed`     | another number gives other chance results                                                                       | 1                   |

When sender and receiver choose by chance, a listener who reads every photon brings the error rate to about 25 %. Above 11 % no key can be made safe in the way that [Shor and Preskill proved](https://arxiv.org/abs/quant-ph/0003004), so that is a good limit for the decision. Compare enough bits: with 20 compared bits, a rate of 25 % can show as 10 %. If sender, receiver and listener all use `upright`, nobody sees an error, which is why the directions have to be chosen by chance.

## Motion and signals

**The air track.** Switch on the `air-track`. The learner sets `mass-1` and `mass-2`, 0.1 to 0.6 kg, `push-1` and `push-2`, 0 to 10, and `bumpers`: `springs` or `clay`. A spring gives the same energy at the same push, so a heavier cart leaves more slowly. A push of 5 gives 0.5 m/s to a cart of 0.2 kg. The red cart goes to the right and the blue one to the left. Readings in ms, the time in which a flag of 10 cm passes a light gate: `before-1`, `before-2`, `after-1` and `after-2`. A check can also read `way-1` and `way-2` afterwards: `left`, `right` or `still`. A cart loses 1.5 % of its speed on each side, and springs give back 96 % of the speed at which the carts meet. So momentum is about 3 % smaller afterwards, which gives an error to talk about.

**The oscilloscope.** `connect` a `sensor` to it. The learner sets `volts` and `time`, each a step on a dial, for one square. The screen has 10 squares across and 8 up.

| Step    | 0      | 1      | 2      | 3     | 4     | 5     | 6     | 7     | 8     | 9      | 10     | 11     | 12       |
| ------- | ------ | ------ | ------ | ----- | ----- | ----- | ----- | ----- | ----- | ------ | ------ | ------ | -------- |
| `volts` | 0.01 V | 0.02 V | 0.05 V | 0.1 V | 0.2 V | 0.5 V | 1 V   | 2 V   | 5 V   |        |        |        |          |
| `time`  | 0.1 ms | 0.2 ms | 0.5 ms | 1 ms  | 2 ms  | 5 ms  | 10 ms | 20 ms | 50 ms | 100 ms | 200 ms | 500 ms | 1,000 ms |

`values` of the sensor: `signal`, which is 1 for a tone at a microphone, 2 for a voltage that switches on and off, 3 for a capacitor that empties and 4 for pulses of a light gate. `hertz`, 0.1 to 5,000, 440 unless set. `millivolts` from the lowest to the highest point, 1 to 40,000, 500 unless set. `fall` for the capacitor, the ms in which it falls to 37 %, 20 unless set.

Readings: `height` in V, and `period` or `fall-time` in ms. They are read to a tenth of a square, as people do, so the best setting fills the screen. What does not fit is `none`. A check can also read `volts-per-square` and `ms-per-square`. A swing through a light gate gives two pulses.

## A pendulum, and a magnet in a coil

**The pendulum.** On the `pendulum-timer` the learner sets `length` from 20 to 180 cm, `swings` from 1 to 20, there and back, and `attempt` from 1 to 20. Reading: `time` in s for all swings together. A hand presses the stopwatch, so each try is off by up to 0.3 s and by about 0.1 s on average. The error is the same size for 1 swing and for 20, so timing many swings is better. The same try always gives the same time, so a lab can be checked with a `range`. Gravity is 9.81 m/s².

**The magnet.** On the `magnet-coil` the learner sets `turns` from 50 to 500, `speed` from 0 to 2 m/s, and `first`, the end that goes in first: `north` or `south`. Readings: `peak-voltage` in V and `peak-gap`, the ms between the two peaks. A check can also read `first-peak`: `up` or `down`. The voltage is in step with the turns and with the speed, and changes its sign as the magnet leaves. The coil is thin, 3 cm wide and joined only to the meter, so nothing holds the magnet back.

## DNA

**Copying.** `place` one or more `sample-tube`s in the `thermal-cycler`, up to 5. The learner sets `hot`, 85 to 99 °C, `anneal`, 40 to 72 °C, `extend`, the seconds at 72 °C from 10 to 180, and `cycles`, 5 to 40, and switches it on. The whole run passes at once. Then they switch it off, which opens the lid. A second run goes on from what is in the tube.

- DNA opens fully from 94 °C. Below 90 °C nothing is copied, and above 97 °C the enzyme suffers.
- Primers hold up to 3 degrees below the `melting` point in `values`, and not at all 5 degrees above it. More than 12 degrees below it, a wrong piece is copied as well, 0.6 times as long.
- The enzyme needs a minute for each 1,000 base pairs. With too little time, a short piece is copied and a long one in the same tube is not.

`values` of the tube: `size` in base pairs, 50 to 3,000 and 500 unless set, `second-size` for a second piece, `melting`, 50 to 72 °C and 60 unless set, `template`, the copies at the start, 10,000 unless set, and `ready`, 1 for a tube with enough DNA for a gel. Reading on the tube: `nanograms`.

**Sorting.** `place` tubes and the `dna-ladder` in the `gel-box`. They go into lanes 1 to 5 in this order. The learner sets `percent` (1, 1.5 or 2), `volts` from 60 to 140, and `minutes` from 0 to 90. The wells can be reached only with `minutes` at 0. Readings in mm from the wells: `lane-1` to `lane-5` for the first band in each lane, `lane-1-second` to `lane-5-second` for another one, and `ladder-100`, `ladder-200`, `ladder-300`, `ladder-500`, `ladder-1000`, `ladder-1500` and `ladder-3000`. A band needs 5 ng to be seen, and runs off the end after 80 mm. At 100 V, a gel of 1 % and 60 minutes, the ladder is spread over 26 to 75 mm.

## Microbes

A plate shows what was done to it, a day later. The course decides which of these steps to ask for:

1. Switch on the `gas-burner` and `use` the `wire-loop` on it.
2. `use` the loop on the `culture-bottle`, and then on a `culture-plate`, to streak it.
3. Or set `dilution` on the `pipette`, 0 to 7 for 1 to 10 million, `use` it on the bottle and then on a plate, to spread 0.1 mL.
4. `place` the plates in the `incubator`, up to 6. Set `temperature`, 20 to 50 °C, and `hours`, 0 to 72.
5. `measure` a plate with the `data-logger` to count it.

Colonies can be seen after 16 hours at 37 °C, after about 44 hours at 25 °C, and never above 45 °C. The time runs from 0 for all plates that are inside. A plate that has been in the incubator with nothing on it stays shut, and cannot be used later. Readings on a plate: `colonies` and `other-colonies`. A check can also read `way` (`none`, `streaked` or `spread`), `grown` and `too-many`, which is true above 300 colonies. They cannot be counted then.

A loop that was not in the flame since it touched something else carries other germs along, into the bottle too. The page does not scold for this. Large yellow colonies on the plate tell it a day later, and a plate that nothing was put on helps to trace where they came from. `values`: `per-ml` of the bottle, the bacteria in each mL, 2 million unless set and 0 for a clean broth, and `contaminated`, 1 for a bottle or a plate that has other germs from the start. Counts differ a little from plate to plate, by up to the square root of the number, and are the same each time for the same id.

The burner needs the goggles, and the learner has to take off the gloves, because thin gloves melt near a flame. The other steps ask for no gloves. A course says when to wash hands, and which rules its own lab has.

## What it leaves out

- Constants are typical textbook values, and samples are made up. Do not cite them as data. Heats of solution, heat capacities and potentials are rounded values as in common tables, and the lines are the strong ones in the NIST Atomic Spectra Database.
- The titration leaves out how charges in the water act on each other, so a real pH differs by up to about 0.1.
- The dyes have one simple peak each. Real ones have a shoulder or two.
- Apart from the photon bench, instruments repeat exactly. Real ones scatter, so have learners give an uncertainty from the smallest step they can read.
- Bacteria are not named, and no plate is opened again after it has grown. Real work with bacteria follows the rules of its lab for safety and waste.
- PCR runs in one step here. Real work also has a hot start, controls and a clean room for mixing.
- The photon bench loses no photon in its mirrors and catches every one that arrives. Real detectors miss some and click at times without any light. Its drift stands still, while a real bench keeps drifting. The laser pulses all have the same strength, and a detector cannot tell one photon from several, as is true of most real ones.
- The key bench stops at the comparison. Real links also mend the last errors and shorten the key, so that a listener's part of it is worth nothing, and they check that the sender is who they say.

No chemist, physicist or biologist has checked these models yet.
