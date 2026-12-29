# Engineering: how the disciplines meet

Every engineering course after grade 12 works on the same machine, a **pumped-storage hydropower station** that we made up. The capstone ([#672](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/672)) puts it together. This page holds its numbers and says which course hands which number to which. Plan: epic [#565](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/565).

At night the station pumps water up to a small reservoir. In the evening the water comes down and makes electricity for a town.

## Rules for authors

1. Take every station number from this page. When a course needs a new one, add it here first.
2. The numbers come from [`tests/content/engineering-station.ts`](../../tests/content/engineering-station.ts). The choices are at the top of the file, and the rest is calculated from them. `tests/content/engineering-station.test.ts` fails when a calculated number here differs from the file.
3. The closing step "Meets the other disciplines" of a course says what it received, what it hands on, and who waits for it. The learner works out the number that is handed on.
4. Say that the station is made up. Its numbers are of a size that is plausible for a real station, but it is not a design to build from.
5. Round as this page does. A learner who works with the rounded numbers must land within 2%.

## The station

### What was chosen

| Choice                                           | Value                                                                                                                                             |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Water and gravity                                | 1,000 kg/m³, 9.81 m/s²                                                                                                                            |
| Town                                             | 25,000 homes, 2 kW each in the evening, for 6 hours (our assumption)                                                                              |
| Height between the two water levels (gross head) | 200 m on average                                                                                                                                  |
| Flow                                             | 30 m³/s when generating, 24 m³/s when pumping                                                                                                     |
| Upper reservoir                                  | 81,000 m² of water surface                                                                                                                        |
| Pipe                                             | Steel, 3.0 m inside, 800 m long, wall 32 mm, friction factor 0.010, fittings 0.6, a 45° bend at the powerhouse                                    |
| Pipe steel and the water in it                   | Yields at 350 MPa, stiffness 200 GPa, water 2.2 GPa                                                                                               |
| Machine                                          | One pump-turbine, 90% efficient both ways, 30 m below the lower water level                                                                       |
| Suction                                          | Air pressure 10 m of water, vapor 0.2 m, cavitation number 0.17 from the maker's model test                                                       |
| Runner seal                                      | 2.0 m across, gap 1.5 mm, flow coefficient 0.6, with 60% of the gross head across it. Each ring may be off by 0.25 mm on its radius               |
| Motor-generator                                  | 60 MVA, 20 poles at 60 Hz, 13.8 kV, 98% efficient both ways, power factor 0.9, current transformer 3000 to 5                                      |
| Transformer                                      | 13.8 kV to 138 kV, 99.5% efficient                                                                                                                |
| Rotor and shaft                                  | Rotor 110 t, balance grade G 6.3, shaft 0.60 m for at most 35 MPa, clearance in the guide bearing at most 0.30 mm in all, so 0.15 mm to each side |
| Turning energy                                   | 4 s of the 60 MVA rating                                                                                                                          |
| Overspeed limit                                  | 1.7 times the normal speed: the rotor has 80 MPa at normal speed, and may have two thirds of its 350 MPa yield point                              |
| A speed sensor says “too fast”                   | At 1.2 times the normal speed                                                                                                                     |
| The relay for the current trips                  | At 1.5 times the current in normal work                                                                                                           |
| Gates                                            | Close in 10 s                                                                                                                                     |
| Cooling water                                    | Warms by 10 K, 4,186 J for each kg and K                                                                                                          |
| Dam                                              | Earth, 30 m high, 27 m of water, crest 8 m wide and 300 m long, slopes 3 to 1 upstream and 2.5 to 1 downstream                                    |
| Soil in the dam                                  | 20 kN/m³, friction angle 32°, clay core 10 m wide that lets water through at 1 × 10⁻⁷ m/s                                                         |
| Seepage alarm                                    | At 2 times the normal flow                                                                                                                        |
| Storm                                            | 100 mm/h on 25 hectares (250,000 m²), 90% runs off                                                                                                |
| Spillway                                         | 10 m long, coefficient 1.7                                                                                                                        |
| Crane                                            | Span 14 m, two girders, rotor in the middle, 25% extra for movement                                                                               |
| Wind and wire                                    | 40 m/s, air 1.225 kg/m³, wire 28 mm, 300 m between towers, drag coefficient 1                                                                     |
| Leveling                                         | 1.6 km one way, 12 mm allowed for the square root of 1 km                                                                                         |
| Sensors                                          | Pressure 0 to 400 m as 4 to 20 mA across 250 Ω, read with 12 bits over 0 to 5 V. Speed wheel with 60 teeth                                        |

### What follows

| Name                               | Number                                                                         | From                                                       |
| ---------------------------------- | ------------------------------------------------------------------------------ | ---------------------------------------------------------- |
| Speed of the water in the pipe     | 4.24 m/s                                                                       | 30 m³/s through a 3.0 m pipe                               |
| Head lost in the pipe              | 3.0 m generating, 1.9 m pumping                                                | friction and fittings                                      |
| Head at the machine                | 197 m generating, 202 m pumping                                                | gross head less or plus the loss                           |
| Power in the water                 | 58.0 MW generating, 47.5 MW pumping                                            | density × gravity × flow × head                            |
| Power on the shaft                 | 52.2 MW generating, 52.8 MW pumping                                            | 90%                                                        |
| Power at the generator             | 51.1 MW out, 53.9 MW in                                                        | 98%                                                        |
| Power at the grid                  | 50.9 MW out, 54.2 MW in                                                        | 99.5%                                                      |
| Water stored                       | 648,000 m³, 8.0 m of level                                                     | 30 m³/s for 6 h                                            |
| Time to refill                     | 7.5 h                                                                          | 24 m³/s                                                    |
| Energy                             | 305 MWh out, 406 MWh in                                                        | power × time                                               |
| Round trip                         | 75%                                                                            | out ÷ in                                                   |
| Turning speed                      | 360 rpm, 6.0 turns a second                                                    | 20 poles at 60 Hz                                          |
| Torque on the shaft                | 1.40 MN·m                                                                      | 52.8 MW at 360 rpm                                         |
| Shear stress in the shaft          | 33 MPa                                                                         | 0.60 m shaft                                               |
| Specific speed of the pump         | 33                                                                             | rpm, m³/s and m                                            |
| Pressure wave in the pipe          | 1,041 m/s, there and back in 1.54 s                                            | steel pipe, 32 mm wall                                     |
| Extra head when the gates close    | 69 m in 10 s, 450 m if sudden                                                  | see "Closing the gates"                                    |
| Highest head at the machine        | 303 m, which is 2.97 MPa                                                       | 230 m, 4 m for a full reservoir, and 69 m                  |
| Stress in the pipe wall            | 139 MPa, 2.5 below yield                                                       | highest pressure                                           |
| Suction head                       | 39.8 m there, 34.3 m needed                                                    | 30 m below the lower water level                           |
| Water starting time                | 1.76 s                                                                         | length, speed and head                                     |
| Machine starting time              | 9.2 s                                                                          | inertia 338,000 kg·m² at 52.2 MW                           |
| Overspeed when the grid is lost    | 1.44 to 1.65 times, about 520 to 590 rpm                                       | gates close in 10 s, without and with the extra head       |
| Leak past the runner seals         | 0.27 m³/s                                                                      | 1.5 mm gap on a 2.0 m seal                                 |
| Out-of-balance force               | 26 kN, 6 times a second                                                        | balance grade G 6.3                                        |
| Current                            | 2,377 A generating and 2,506 A pumping at 13.8 kV, 237 A to the grid at 138 kV | power factor 0.9                                           |
| Relay current                      | 3.96 A generating, 4.18 A pumping                                              | current transformer 3000 to 5                              |
| Speed for “too fast”               | 432 rpm                                                                        | 1.2 times 360 rpm                                          |
| Relay trips at                     | 6.3 A                                                                          | 1.5 times 4.18 A                                           |
| Heat to carry away                 | 1.08 MW, 25.8 kg/s of water warmed by 10 K                                     | 2% of the motor's power                                    |
| Water against 1 m of dam           | 3.58 MN, acting 9.0 m above the base                                           | 27 m of water                                              |
| Weight of 1 m of dam               | 54.3 MN on a base of 173 m                                                     | section × 20 kN/m³                                         |
| Uplift under 1 m of dam            | 22.9 MN                                                                        | pressure falls evenly to zero                              |
| Safety against sliding             | 5.5                                                                            | friction ÷ push                                            |
| Safety of the dry downstream slope | 1.56                                                                           | friction ÷ slope                                           |
| Seepage through the dam            | 1.1 L/s, alarm at 2.2 L/s                                                      | clay core                                                  |
| Storm flow                         | 6.25 m³/s, 0.51 m over a 10 m spillway                                         | 100 mm/h on 25 hectares, 90% runs off                      |
| Freeboard                          | 3.0 m                                                                          | 30 m dam, 27 m of water                                    |
| Push of the pipe bend              | 16.2 MN                                                                        | 45° bend at the highest pressure, and the water that turns |
| Moment in each crane girder        | 2.36 MN·m                                                                      | 110 t rotor, 14 m span, 25% extra for movement             |
| Wind on one wire                   | 980 Pa, 8.2 kN for each 300 m                                                  | 40 m/s on a 28 mm wire                                     |
| Level closing error allowed        | 15 mm                                                                          | 12 mm × √1.6 km                                            |
| Pressure sensor                    | 13.2 mA at 230 m, 16.1 mA at 303 m                                             | 4 to 20 mA for 0 to 400 m                                  |
| Smallest step the controller sees  | 0.12 m                                                                         | 12 bits over 0 to 5 V, so that a broken wire reads 0       |
| Speed sensor                       | 360 pulses a second                                                            | 60 teeth                                                   |

### Closing the gates

This is where all five disciplines pull on one number.

- **Fluids** wants slow gates. Moving water that stops pushes on the pipe. Sudden closing would add 450 m of head. In 10 s it adds 69 m. This uses the simple rule 2Lv / (gT) for a gate that slows the water evenly. Tests on real valves gave higher pressures ([Kodura 2016](https://doi.org/10.1515/heem-2016-0003)), so it is a first estimate only.
- **Mechanical** wants the pipe wall to hold that pressure: 139 MPa in steel that yields at 350 MPa.
- **Electrical** wants fast gates. When the grid is lost, nothing holds the rotor back, and it speeds up until the gates are shut.
- **Civil** has to hold the pipe bend still at the highest pressure.
- **Computer** makes it happen: close on a lost grid or on overspeed, never faster than 10 s, even when one sensor fails.

## Who hands what to whom

One row for each number that goes from one course to another. A course finds what it receives under "To" and what it hands on under "From".

| From                                 | To                                   | What                                                                                                                              |
| ------------------------------------ | ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| #645 Think like an engineer          | Every course                         | 50 MW for 6 h, refill in under 8 h, at least 70% back                                                                             |
| #651 Design a machine                | #646 Drawings, tolerances and models | Shaft of 0.60 m                                                                                                                   |
| #646 Drawings, tolerances and models | #649 Machines in motion              | Clearance of 0.30 mm in the guide bearing, so the rotor may not swing further                                                     |
| #658 Pipes, pumps and turbines       | #647 Statics                         | Highest pressure, 2.97 MPa                                                                                                        |
| #647 Statics                         | #661 Ground and foundations          | Push of the pipe bend, 16.2 MN                                                                                                    |
| #651 Design a machine                | #648 Strength of materials           | Torque of 1.40 MN·m on a shaft of 0.60 m                                                                                          |
| #658 Pipes, pumps and turbines       | #648 Strength of materials           | Highest pressure, 2.97 MPa                                                                                                        |
| #648 Strength of materials           | #651 Design a machine                | Shear stress of 33 MPa: the shaft holds                                                                                           |
| #648 Strength of materials           | #658 Pipes, pumps and turbines       | Pipe wall of 32 mm, which sets the speed of the pressure wave                                                                     |
| #655 Motors, generators and power    | #649 Machines in motion              | Rotor of 110 t                                                                                                                    |
| #649 Machines in motion              | #660 Structures that stand           | 26 kN, 6 times a second. The floor must not swing at that rate                                                                    |
| #649 Machines in motion              | #666 Embedded systems                | Speed wheel, 360 pulses a second                                                                                                  |
| #655 Motors, generators and power    | #650 Heat and power                  | Heat of 1.08 MW                                                                                                                   |
| #650 Heat and power                  | #658 Pipes, pumps and turbines       | Cooling water, 25.8 kg/s to be pumped                                                                                             |
| #658 Pipes, pumps and turbines       | #651 Design a machine                | Shaft power of 52.8 MW when pumping                                                                                               |
| #655 Motors, generators and power    | #651 Design a machine                | 360 rpm                                                                                                                           |
| #651 Design a machine                | #665 From gates to a computer        | Overspeed limit of 1.7 times                                                                                                      |
| #658 Pipes, pumps and turbines       | #652 Design it so it can be made     | Head of 197 m that pushes water past the seals                                                                                    |
| #652 Design it so it can be made     | #658 Pipes, pumps and turbines       | Seal gap of 1.5 mm, a leak of 0.27 m³/s. A seal worn to 3 mm leaks twice as much                                                  |
| #655 Motors, generators and power    | #653 Circuit analysis                | 53.9 MW into the motor at power factor 0.9                                                                                        |
| #653 Circuit analysis                | #655 Motors, generators and power    | Current of 2,506 A for the windings                                                                                               |
| #653 Circuit analysis                | #665 From gates to a computer        | Relay current of 4.18 A in normal work, so the trip must sit above it                                                             |
| #658 Pipes, pumps and turbines       | #654 Electronics                     | Pressure from 0 to 400 m, as 4 to 20 mA                                                                                           |
| #654 Electronics                     | #666 Embedded systems                | 1 to 5 V across 250 Ω                                                                                                             |
| #658 Pipes, pumps and turbines       | #655 Motors, generators and power    | Shaft power of 52.2 MW when generating                                                                                            |
| #655 Motors, generators and power    | #658 Pipes, pumps and turbines       | 20 poles, so 360 rpm                                                                                                              |
| #655 Motors, generators and power    | #660 Structures that stand           | Rotor of 110 t that the crane must lift out                                                                                       |
| #655 Motors, generators and power    | #656 Signals and control             | Machine starting time, 9.2 s                                                                                                      |
| #657 Fluids at rest and in motion    | #656 Signals and control             | Water starting time, 1.76 s                                                                                                       |
| #656 Signals and control             | #666 Embedded systems                | Settings of the speed controller. We chose that the machine must start at least 5 times slower than the water, and here it is 5.2 |
| #657 Fluids at rest and in motion    | #658 Pipes, pumps and turbines       | Water speed of 4.24 m/s                                                                                                           |
| #657 Fluids at rest and in motion    | #661 Ground and foundations          | Pressure under 27 m of water                                                                                                      |
| #658 Pipes, pumps and turbines       | #666 Embedded systems                | Gates no faster than 10 s                                                                                                         |
| #659 Air, lift and drag              | #660 Structures that stand           | Wind of 8.2 kN on each wire span                                                                                                  |
| #660 Structures that stand           | #651 Design a machine                | A crane for the rotor: girders for 2.36 MN·m                                                                                      |
| #661 Ground and foundations          | #668 Networks and industrial control | Seepage of 1.1 L/s, alarm at 2.2 L/s                                                                                              |
| #663 Water and roads                 | #661 Ground and foundations          | 0.51 m of water over the spillway, inside the 3.0 m of freeboard                                                                  |
| #664 Survey and build                | #658 Pipes, pumps and turbines       | Gross head of 200 m, known to 15 mm                                                                                               |
| #665 From gates to a computer        | #666 Embedded systems                | The trip rule: grid lost, or red button, or two of three speed sensors too fast                                                   |
| #665 From gates to a computer        | #667 Software engineering            | The trip rule, to be tested                                                                                                       |
| #666 Embedded systems                | #668 Networks and industrial control | A controller that closes the gates in time                                                                                        |
| #667 Software engineering            | #669 Systems engineering             | Tests that show the trip works with one sensor broken                                                                             |
| #668 Networks and industrial control | #669 Systems engineering             | A control network that keeps the trip working when the network is down                                                            |
| #669 Systems engineering             | #672 Capstone                        | A list of interfaces with no gaps                                                                                                 |

Also received, without a course before them: the town's request (#645), the flow and the pipe (#657), the wind (#659), the storm (#663), and the site and its plan (#664). They are under "What was chosen".

#669 also receives one number from every course, and checks that no hand-over is missing. #672 receives everything.

**Three pairs need each other.** Say which comes first, so that no learner goes round in circles:

- #658 and #648: the highest pressure comes first and does not depend on the wall. The wall follows, and then the speed of the pressure wave.
- #651 and #648: the shaft is already chosen. #648 checks its stress.
- #655 with #658 and #653: the speed comes from the poles and the grid alone. The flow then gives the power, and the power gives the current.

## What the numbers leave out

- Friction is the same at both flows. In a real pipe it changes a little.
- The surge in the pipe uses the simple rule 2 × length × speed ÷ (gravity × time). Engineers simulate it.
- The overspeed takes the turbine's power as falling in a straight line while the gates close. The lower number ignores the extra head of the closing gates, and the higher one counts it the whole time. The truth lies between.
- The dam check treats it as one block, with uplift under the whole base and no help from drains. The slope check is for dry sand without a clay core. Real dams need many more checks: with water in the soil, in an earthquake, and here with a level that drops 8 m every evening.
- Real pump-turbines are not equally efficient in both directions. The 90% includes the leak past the seals.
- The lower reservoir is a large lake, so its level stays the same.

## Sources for the size of the numbers

Read on 2026-12-28.

- Real stations give back about 70% to 87% of the energy: Pacific Northwest National Laboratory, [Pumped storage hydropower methodology](https://www.pnnl.gov/sites/default/files/media/file/PSH_Methodology_0.pdf).
- Part efficiencies, 1 to 5 m/s in the pipe, and heads of 100 to 1,000 m: Oregon State University, [ESE 471, section 3](https://web.engr.oregonstate.edu/~webbky/ESE471_files/Section%203%20Pumped%20Hydro.pdf). The page gives them as typical values without its own source.

The rest are our own choices. A course that calls one of them usual or required cites its own source for that.
