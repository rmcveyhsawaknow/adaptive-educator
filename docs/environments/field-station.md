# The field station

A place outdoors for field studies. Ask for it with `"room": "field-station"`, in a course or in the `place` of one lab. See [Rooms that a course names](rooms.md).

| `bay`         | Has                                                                                                                                                                                         |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `shelter`     | A roof with a bench. The safety gear hangs here: `rubber-boots`, `hard-hat`, `safety-goggles`, `sun-hat`. Also `first-aid-kit` and `field-radio`. The room starts here when no bay is named |
| `meadow`      | `meadow-plot`, `beetle-traps`                                                                                                                                                               |
| `stream-bank` | `stream`. Working in it needs the rubber boots                                                                                                                                              |
| `field-edge`  | `soil-plot`, `total-station`                                                                                                                                                                |
| `outcrop`     | `rock-face`. Tools for it need the hard hat, and the acid the goggles as well                                                                                                               |

The tools below lie in their bay when a lab names no materials.

## Counting plants

The plot is 20 meters long, from a hedge to a ditch, and 10 meters wide, with a path along the near side. Every learner finds the same plants. The numbers are made up to show clear patterns: buttercup and rush grow toward the wet end, clover and yarrow toward the hedge, and plantain on the trodden path.

| Equipment        |                                                                                                                        |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `meadow-plot`    | `values`: `meadow`, which is 1 for a lawn that is often mown, 2 for an old meadow with many kinds, and 3 for a wet one |
| `quadrat`        | A frame of 1 square meter. Place it on the plot. The learner sets `along`, 0 to 19, and `across`, 0 to 9               |
| `random-numbers` | `use` it on the quadrat to put the frame at a random place. `values` of the quadrat: `seed` for other places           |
| `transect-tape`  | Place it on the plot for a line from the hedge to the ditch. The learner sets `across`                                 |
| `field-notebook` | `measure` the quadrat with it to count what is inside. It writes down each kind that is there                          |

After each count, a check on the `meadow-plot` can read:

| Property                                                                                                                      |                                                                                                               |
| ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `samples`                                                                                                                     | How many different places were counted                                                                        |
| `random-samples`                                                                                                              | How many of them came from the random numbers                                                                 |
| `tape-samples`                                                                                                                | How many of them lie on the line of the tape                                                                  |
| `mean-dandelion`, `mean-clover`, `mean-daisy`, `mean-plantain`, `mean-buttercup`, `mean-yarrow`, `mean-knapweed`, `mean-rush` | The mean number in a square meter over all places counted. The plot has 200 square meters                     |
| `plants`, `found`                                                                                                             | All plants counted, and how many kinds were found                                                             |
| `simpson`                                                                                                                     | Simpson's index of diversity, 1 − Σ(n/N)²: the chance that two plants picked at random are of different kinds |

A reading has the name of the plant as its property, such as `clover`.

## Marking beetles

`beetle-traps` are for mark and recapture. The learner sets `night`, from 0 to 2. After the first night all beetles in the traps get a dot of paint and go free. `values`: `beetles`, how many live there, from 40 to 1000 and 120 unless set, and `seed` for another catch. Checks can read `first`, `second` and `marked-again`. The estimate is `first` × `second` ÷ `marked-again`, and it is off by chance, as in real life. The number that live there is not told.

## A stream

A drain pipe ends in the `stream`. The learner sets `place`: `above-the-drain`, `at-the-drain` or `below-the-drain`. `values`: `cause`, which is what the drain brings: 0 for nothing, 1 for sewage, which is also what it is when not set, 2 for water from fields and 3 for water from an old mine.

| Equipment        |                                                                                                                                                                                       |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sample-bottle`  | `use` it on the stream to fill it at that place. It keeps the water. `from` is the place. Fresh water wipes the old results                                                           |
| `water-test-kit` | `measure` the bottle with it. The learner sets `test`: `ph`, `oxygen`, `nitrate`, `phosphate`, `ammonium`, `conductivity` or `turbidity`. The result has the same name, on the bottle |
| `kick-net`       | `use` it on the stream to catch animals for a minute. `mayflies`, `shrimps` and `worms` are on the stream, until the learner goes to another place                                    |

|                        | above | sewage, at and below | fields, at and below | mine, at and below |
| ---------------------- | ----- | -------------------- | -------------------- | ------------------ |
| pH                     | 7.6   | 7.3, 7.2             | 7.6, 7.9             | 3.9, 4.8           |
| Dissolved oxygen, mg/L | 9.8   | 6.1, 3.4             | 9.2, 8.1             | 8.9, 8.4           |
| Nitrate, mg/L          | 1.5   | 2.1, 4.6             | 14.5, 11.2           | 1.4, 1.4           |
| Phosphate, mg/L        | 0.04  | 1.40, 1.10           | 0.62, 0.45           | 0.03, 0.03         |
| Ammonium, mg/L         | 0.05  | 4.20, 2.60           | 0.30, 0.15           | 0.10, 0.08         |
| Conductivity, µS/cm    | 320   | 640, 560             | 480, 440             | 1650, 1120         |
| Cloudiness, NTU        | 4     | 38, 24               | 26, 15               | 31, 22             |
| Mayfly larvae          | 34    | 0, 0                 | 9, 7                 | 0, 0               |
| Shrimps                | 21    | 2, 1                 | 24, 30               | 0, 0               |
| Sludge worms           | 1     | 96, 140              | 6, 9                 | 0, 2               |

The numbers are typical ones that fit each other, and not from a real stream. Do not cite them as data.

## Soil

`measure` the `soil-plot` with the `soil-auger`. The learner sets the `depth` on the auger, 10 to 120 cm. `values` of the plot: `soil`, which is 1 for old grassland, 2 for a pine wood on sand and 3 for a wet field beside a river.

Checks on the plot can read `horizon` (`a`, `b` or `c`), `depth` of the last sample, `reached`, and `sand`, `silt`, `clay`, `moisture` and `organic` in percent, and `ph`. The texture can be named with the USDA texture triangle.

| `soil` | Horizons, down to | Sand and clay in A, B and C       |
| ------ | ----------------- | --------------------------------- |
| 1      | 30, 80 and 120 cm | 40 and 20, 35 and 30, 45 and 18 % |
| 2      | 10, 60 and 120 cm | 82 and 5, 90 and 4, 94 and 2 %    |
| 3      | 20, 70 and 120 cm | 15 and 42, 10 and 55, 12 and 52 % |

## A rock face

The learner sets the `layer` of the `rock-face`, 1 to 4, from the lowest one up. `values`: `face`, which is 1 for four layers that slope gently, and 2 for three steep layers and a basalt dike, number 4, that cuts through them all and is the youngest.

| Equipment            | Gives                                                                              |
| -------------------- | ---------------------------------------------------------------------------------- |
| `hand-lens`          | What the rock looks like, and `grain` in millimeters, unless it is too fine to see |
| `compass-clinometer` | `strike` and `dip` in degrees                                                      |
| `long-tape`          | `thickness` in meters                                                              |
| `acid-dropper`       | `use` it. `fizzes` is true for limestone                                           |

All of these but the last are for `measure`. The results belong to the layer that is set, and are `none` again on another one. The name of a rock is never told.

|          | 1                   | 2                | 3                | 4                |
| -------- | ------------------- | ---------------- | ---------------- | ---------------- |
| `face` 1 | Conglomerate, 0.9 m | Sandstone, 1.4 m | Shale, 0.6 m     | Limestone, 1.1 m |
| `face` 2 | Limestone, 1.5 m    | Shale, 0.8 m     | Sandstone, 1.2 m | Basalt, 0.7 m    |

## A survey

The `total-station` stands level and set to north. Give each corner a `survey-peg` with `values` `east`, `north` and `up` in meters, seen from the instrument. One that is left out is 0. `measure` a peg with the `prism-pole`. It gives `bearing` in degrees from north, `distance` along the level in meters, and `height`, which is negative for lower ground.

## What it leaves out

- Weather, seasons and time of day. The plants are the same on every visit.
- Mistakes of an instrument. Real readings differ a little each time.
- A real stream or rock face has hazards of its own. The rules here, boots, a hard hat, goggles and telling someone where you go, are only the first ones.

No field biologist, geologist or surveyor has checked these models yet.
