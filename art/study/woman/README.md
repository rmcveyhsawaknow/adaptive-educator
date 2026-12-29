# The woman's body, from the scan to the parts

These Python scripts cut the bones, the rib cartilage and the outline of the body out of the CT scan of the Visible Human Female. You need them only to change her stored shapes. To change words, colors or the three tiers, edit `content/models/woman-body-and-bones.json` or `art/study/woman-body-and-bones.ts` and run `npm run assets woman-body-and-bones`.

What is hers and what is ours is in [the report](../../../docs/environments/human-body.md#how-she-was-made).

## Run them

1. Get the scan. It is the folder `radiological/normalCT` of the female data set at <https://data.lhncbc.nlm.nih.gov/public/Visible-Human/>: 1,734 files, from `c_vf1001.fre.Z` to `c_vf2734.fre.Z`, about 0.5 GB. Read [the terms](https://www.nlm.nih.gov/databases/download/terms_and_conditions.html) first. Put the files into a new, empty folder outside this repository, in a folder `slices`, named `1001.Z` to `2734.Z`.
2. Install the Python packages, best in a virtual environment: `numpy==2.6.0`, `scipy==1.18.1`, `scikit-image==0.26.0`, `fast-simplification==0.2.0`. The computer needs about 14 GB of memory and 12 GB of disk.
3. Run all steps, about 6 minutes on four cores. A number after the folder starts at that step.

   ```sh
   python art/study/woman/make.py /path/to/folder
   npx tsx art/study/woman-body-source.ts /path/to/folder/woman-parts.bin.gz
   npm run assets woman-body-and-bones
   ```

| Step | What it does                                                                                                        |
| ---- | ------------------------------------------------------------------------------------------------------------------- |
| 1    | Reads the slices of the CT scan into one block of numbers.                                                          |
| 2    | Brings all slices to pixels of one size. The scan was made with several.                                            |
| 3    | Joins the two halves of the scan. The table moved between them.                                                     |
| 4    | Finds the pieces of dense bone that do not touch each other. They get numbers from the largest to the smallest.     |
| 5    | Gives every point of bone to one of 15 kinds of bones. It grows from the numbered pieces of dense bone.             |
| 6    | Turns the bones into closed shapes, and joins ribs and breastbone with cartilage.                                   |
| 7    | Completes the left elbow, whose outer side lies outside the scan, with the bones of the man, fitted to hers.        |
| 8    | Turns arms, hands, feet and jaw as in a woman who stands. The right arm down to the wrist is the left one mirrored. |
| 9    | Makes an invented face that fits her skull, from the invented face of the man.                                      |
| 10   | Makes the outline of the body and of the sportswear, plainer and slimmer than she was.                              |
| 11   | Joins body, hands and head, adds hair, and leaves out the skin below the clothes.                                   |
| 12   | Writes all parts for woman-body-source.ts, in the layout of the file of the man. The skin is still much too fine.   |

Do not commit the files in that folder. They hold her real skin, without clothes. `woman-body.bin.gz` holds no skin below the clothes, except for a strip along their edges.

The numbers in the scripts, such as which piece of bone belongs to which part, were found by looking at this one scan. They do not work for another one. The steps read a step's output from the folder, so after a change run that step and all after it.
