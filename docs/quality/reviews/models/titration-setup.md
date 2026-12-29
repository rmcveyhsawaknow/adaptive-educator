# Review of the study model Titration set-up

- Verdict: passed
- Fingerprint: e02aa9d46543b8c9
- Reviewed: 2026-12-28
- Reviewer: a second agent that did not make the model, for the course issue #591

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source. That the silver wire leads to the cable is the reviewer's own knowledge. eDAQ names the wire and the liquid around it
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked. 0.100 mol/L gives 0.1 mmol in each mL and 5 mmol in 50 mL. The level ends at the middle mark, 25 mL
- [x] Every quote is on its page, word for word. Through a reader that answers partly from stored copies, so the raw pages were not seen
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. Compared with written descriptions and by measuring the positions, not with a drawing side by side
- [x] Each part moves the right way, and in the right order. From the numbers and still pictures, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. Turned round only on low and high, at rest, complete and cut open

## Compared with

All were compared as text, not with a drawing side by side.

| Picture or drawing                                                                                                                                       | What was compared                                                                                                                 |
| -------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| [Carleton University, Acid-Base Titration](https://carleton.ca/chemistry/wp-content/uploads/sites/138/Acid-Base-Titration.pdf)                           | Beaker on a magnetic stirrer, stirring bar clear of the electrode, stopcock, one drop at a time, color, 0.100 M base              |
| [eDAQ, The pH Electrode and Potentiometric Titrations](https://www.edaq.com/w/images/6/6e/EXP011_The_pH_Electrode_and_Potentiometric_Titrations_PDF.pdf) | 50 mL burette in a clamp on a stand, beaker on the stirrer, electrode in the liquid and off the bar, what is inside the electrode |
| [MIT 5.310, Potentiometric Titration](https://web.mit.edu/5.310/www/Titration_F05.pdf)                                                                   | Place of the electrode and the bar, and no air in the tip of the burette                                                          |
| [USGS, Measurement of pH](https://pubs.usgs.gov/tm/09/a6.4/tm9a6.4.pdf)                                                                                  | Bulb, inner solution, second electrode, meter, buffers                                                                            |

## Found and fixed

All fixes were checked in the text, by measuring again and in new pictures on all tiers.

| Place                 | What was wrong                                                                                                                                                                                       | Level     | Fixed in                                                                                                                                                       |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| pH meter              | It floats: its back edge is 2.7 mm and its front edge 6.5 mm above the table. It leans back 9° with nothing behind it                                                                                | Fix first | #591. It stands upright on the table, at the height of the stand                                                                                               |
| Step Close to the end | The text says that the cloud fades more and more slowly. In the model every cloud takes the same time, and it shrinks instead of fading. The reader found nothing on fading in the two named sources | Fix first | #591. New text, and a line in `simplifies`                                                                                                                     |
| Burette, neck and tip | They are empty, also while drops fall. In a real burette they are full, and air in the tip is a mistake. Not in `simplifies`                                                                         | Fix first | #591. Both hold base                                                                                                                                           |
| Silver wire           | USGS describes silver wire in the reference electrode. The reader found nothing there on this wire passing the voltage to the meter                                                                  | Fix first | #591. New text, with eDAQ as its source                                                                                                                        |
| Electrode             | The liquid inside, around the silver wire, is missing. `simplifies` names only the liquid of the second part                                                                                         | Fix first | #591. A line in `simplifies`                                                                                                                                   |
| Speed of the drops    | It is the same from start to end, but the text says that only now the base goes in drop by drop. Not in `simplifies`                                                                                 | Fix first | #591. A line in `simplifies`                                                                                                                                   |
| Sample, step Ready    | "Clear" is used for "colorless". The pink sample is clear too                                                                                                                                        | Can wait  | #591. "Has no color"                                                                                                                                           |
| Base, complete view   | Its blue turns pale gray-blue once the level sinks, because the glass is then drawn over it                                                                                                          | Can wait  | #591 in part. The color is deeper, so it stays blue and the level is easy to see. It still gets paler, because the shared player sets the draw order. Accepted |
| Cut                   | "The front half of the glass" also takes in the glass electrode, which stays whole                                                                                                                   | Can wait  | #591                                                                                                                                                           |
| Tap                   | The plug sits on the thin tube without a housing. Not in `simplifies`                                                                                                                                | Can wait  | #591. A line in `simplifies`                                                                                                                                   |
| Tap, near the end     | It is fully open for 0.4 s in which the level stands still                                                                                                                                           | Can wait  | #591. It starts to close when the last base has run                                                                                                            |

## Not checked

- No person who works with titrations has looked at it.
- It was not compared with a photo or a drawing side by side. The reader gave only the caption of the MIT figure.
- The raw pages of the sources could not be opened. A reader gave short passages, for three of the pages from stored copies or in part.
- The motion, close-ups, labels, keyboard and a screen reader were not tried.
- These come from the reviewer's own knowledge: the length of a real burette, the housing of the tap, that a real stirring bar turns much faster, and how long a pink cloud lasts.

## Later changes
