# A realistic human body

Report for issue [#493](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/493), 29 December 2026.

**Recommendation: build the body from BodyParts3D.** It has bones, muscles and skin that belong to one body, under a license that this project allows. Four muscles that it lacks are shapes of our own ([#1136](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1136)). A working sample, the study model `human-body`, is in this repository. Its full copy is 2.4 MB and stays inside every limit. Human Lab, which set the level of realism, has no muscles or bones of its own that can be taken over with a known license.

![The five views of the sample: complete, transparent, cut open, muscles and bones](reference/study-model/images/human-body.jpg)

To see it, run `npm run dev` and open `/docs/environments/reference/study-model/?model=human-body&detail=high`. No course uses it yet.

## Options, best first

|     | Option                                                                                                         | License, read at the source                                                                    | What it has                                                                              | Verdict                                                                                    |
| --- | -------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| 1   | [BodyParts3D](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/) 4.0, Database Center for Life Science, Japan | [CC BY 4.0](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html) since 27 February 2025 | One man: bones, most muscles, skin, organs, vessels and nerves, one file for each        | **Use it.** The sample is made of it                                                       |
| 2   | Shapes of our own, made with `art/study/solid.ts`                                                              | Ours                                                                                           | Whatever we make. The heart and the eye were made this way                               | Use it for what option 1 lacks. Too much work for about 200 bones and 150 pairs of muscles |
| 3   | [MHR](https://github.com/facebookresearch/MHR), the body in Human Lab                                          | Apache 2.0                                                                                     | A skin that can take many shapes and poses, with 127 joints. No bones, muscles or organs | Keep it for later, if a body has to walk. Our muscles would not fit its skin without work  |
| 4   | [Human Reference Atlas](https://humanatlas.io/), organs of a woman and a man                                   | CC BY 4.0, read [file by file](#licenses-read-at-the-source) for 38 of them                    | Good organs. Bones and muscles only in part                                              | Not needed for [the woman's bones](#a-second-body-of-a-woman). A source for her organs                                  |
| 5   | [NIH 3D](https://3d.nih.gov/), "Human Skeleton" 3DPX-016838                                                    | CC BY by its page                                                                              | Bones only                                                                               | Not used. The page does not say what the shapes were made from                             |
| 6   | [Open Anatomy](https://www.openanatomy.org/)                                                                   | No clear license found on its pages                                                            | Atlases of single regions                                                                | Not used                                                                                   |
| 7   | [Z-Anatomy](https://www.z-anatomy.com/) and [Open3DModel](https://anatomytool.org/open3dmodel)                 | CC BY-SA 4.0. Z-Anatomy also has parts that may not be sold                                    | The most complete of all, built on BodyParts3D                                           | **Not allowed.** Share-alike does not go with our [license rules](../licensing.md)         |

Older copies of BodyParts3D still say "CC BY-SA 2.1 Japan". The page of the archive, the readme in the download and the license link in the files all name CC BY 4.0. Take the files only from the archive, never from another collection that has changed them.

## What Human Lab is made of

[Human Lab](https://github.com/ndr3svt/humanLab) loads about 35 MB. Its code is under Apache 2.0.

| Part of Human Lab                             | Where it comes from                                                                                  | For this app                                                                                               |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Skin mesh, joints and the math of body shapes | Meta's MHR, Apache 2.0, made from about 7,000 scans of people                                        | Option 3 above                                                                                             |
| Muscles and skeleton                          | Its readme names no source for shapes of muscles or bones, and MHR has none                          | Nothing can be taken                                                                                       |
| Skin shading                                  | Its own                                                                                              | The idea is used already. `finish.ts` lets light through the edge of skin and muscle, without textures     |
| Motion clips                                  | The motion capture database of Carnegie Mellon University. Free to use, but the data may not be sold | Not used. A few motions of our own are lighter, and can be made to show one muscle at work                 |
| Body editor, hair simulation                  | Its own                                                                                              | Left out. They do not teach the subject                                                                    |
| Camera tracking and a face from a photo       | MediaPipe and its own                                                                                | **Left out for privacy.** Rule P7 of [the privacy rules](../privacy.md): the app never asks for the camera |

## The sample

`content/models/human-body.json` has 40 parts: skin, sportswear, hair, eyes, 23 groups of muscles and 13 groups of bones. The views Muscles and Bones take off what lies above.

1. `art/study/human-body-source.ts` reads the archive (137 MB, about 2,200 files), sorts the pieces by name and makes them lighter. It writes `human-body.bin.gz`, 1.3 MB, which is in the repository. It runs only when that choice changes.
2. `art/study/human-body.ts` makes the three tiers from that file, as for every other model.

| Tier                        | Download | Triangles | Draw calls | Script time per frame | Drawing without a graphics card |
| --------------------------- | -------- | --------- | ---------- | --------------------- | ------------------------------- |
| Low                         | 110 KB   | 9,841     | 40         | 0.1 ms                | 40 to 50 ms                     |
| Medium                      | 570 KB   | 56,821    | 40         | 0.2 ms                | 180 to 210 ms                   |
| High                        | 2,410 KB | 245,088   | 40         | 0.2 ms                | 400 to 440 ms                   |
| Heart, high, for comparison | 2,885 KB | 214,821   | 21         | 0.1 to 0.3 ms         | 440 to 640 ms                   |

Cut open, four more draw calls fill the cut faces. The times are from this project's build container at 900 by 900 pixels, for the model alone in its transparent and cut open views. The first view measured is left out because the machine was still warming up. The container has no graphics card, so the last column says only that the body costs about as much as the heart does. **The frame rate on a real phone or laptop is not known yet.**

The target was 6 MB on the high tier. The body needs less than half, so the limit on triangles is what decides, not the download. Bones and muscles take about 177,000 of the 245,000.

### What was changed

- **The face is invented.** The archive was drawn from scans of one man. Both halves of the face are averaged here and the middle is smoothed. The ears and the rest of the head keep their form.
- **He is always dressed.** The top and the shorts are a part of the model. The skin below them is cut away in the stored file, so no view and no download has it.
- **The skin stands off by 4.5 to 8 millimeters**, on the head by 3, or a muscle or bone right below it would show through on a slow device.
- **The low tier is coarse.** It leaves out some teeth and the smallest muscles, and its ribs and skull have few faces. It is good enough to see where things lie, not to study their form.

### Muscles of our own

`art/study/human-body-muscles.ts` shapes four muscles for each side over the bones and muscles beside them, so each one starts and ends at the bone where it belongs.

| Muscle                                    | From                                                                                        | To                                                  | Part of the model    |
| ----------------------------------------- | ------------------------------------------------------------------------------------------- | --------------------------------------------------- | -------------------- |
| Broad back muscle (latissimus dorsi)      | The spine from the seventh chest vertebra down, and the rear of the upper rim of the pelvis | The front of the upper arm bone, through the armpit | `broad-back-muscles` |
| Straight belly muscle (rectus abdominis)  | The front of the pelvis                                                                     | The cartilage of ribs 5 to 7                        | `belly-muscles`      |
| Chewing muscle on the cheek (masseter)    | The arch of the cheekbone                                                                   | The corner of the jaw                               | `chewing-muscles`    |
| Chewing muscle on the temple (temporalis) | The side of the skull                                                                       | The jaw, below the arch of the cheekbone            | `chewing-muscles`    |

The ends lie within about a centimeter of the bone. The outline between them and the thickness are our own judgment, and nobody who teaches anatomy has checked them. They fit below the skin. The wide belly muscle at the side is cut where the straight one begins. To stay at 40 parts, the ribs now include the breastbone, and the collarbones and shoulder blades are one part.

### What is missing

**Not in the archive:** the two sheets below the side belly muscle (internal oblique and transversus abdominis), two muscles beside the lower spine (quadratus lumborum and multifidus), the muscles of the face, the two deep muscles of chewing, the short extensor of the toes, the tailbone, the ear bones, and the cartilage of ribs 8 to 10.

**In the archive, but left out:**

- Small and deep: the thin sheet at the front of the neck (platysma), the muscles right in front of and behind the upper spine, the short ones from one vertebra to the next, the bone in the throat with its muscles, and the muscles of the eyes
- The muscles that close the bottom of the pelvis, and everything that has to do with reproduction

The two belly sheets stay out on purpose. The muscles above them hide them completely, so they would cost triangles in every view and be seen in none.

The model tells the learner in plain words what it lacks.

No nurse, doctor or anatomy teacher has looked at it.

## What is shown to whom

This follows [the art direction](../design/art-direction.md#bodies-and-people).

| Grade band           | Model             | What it shows                                                                     |
| -------------------- | ----------------- | --------------------------------------------------------------------------------- |
| K to 2               | None yet          | See below                                                                         |
| 3 to 5               | `body-and-bones`  | The dressed body and its bones, in shorter and plainer words. No muscles anywhere |
| 3 and up             | `woman-body-and-bones` | A woman, dressed, and her bones. No muscles and no organs |
| 6 and up, and adults | `human-body`      | All five views                                                                    |
| 6 and up, and adults | `body-and-organs` | The dressed body, its bones and its organs. No muscles but the diaphragm          |
| 6 and up, and adults | `bending-arm`     | One arm, with its skin, muscles and bones                                         |

A model has one set of views and texts for everyone, so a course for grades 3 to 5 must use `body-and-bones` or `woman-body-and-bones`. None of the five models has had its review ([#1141](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1141)), so a course that uses one cannot be published yet.

**`body-and-bones`** ([#1137](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1137)) is made by `art/study/body-and-bones.ts` from the same `human-body.bin.gz`. Without the muscles there is room for finer bones on slow devices, and three more parts can be told apart: the breastbone with its cartilage, the collarbones and the shoulder blades. It has 19 parts and draw calls.

| Tier   | Download | Triangles |
| ------ | -------- | --------- |
| Low    | 107 KB   | 9,932     |
| Medium | 589 KB   | 58,030    |
| High   | 1,551 KB | 154,436   |

**No model for K to 2, on purpose.** Every study model has the views Transparent and Cut open. A dressed body alone would be empty in both, and a body with bones would show more than the art direction allows at this age. No course for K to 2 has the body as its subject either. When one is written, its model needs parts that a child can name, such as head, elbow and knee, and the app needs a way to offer the complete view only.

## A muscle pair at work

![The arm hanging and bent, complete, cut open, with its muscles and with the muscle pair alone](reference/study-model/images/bending-arm.jpg)

The model `bending-arm` ([#1138](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1138)) is one arm that bends at the elbow and straightens again in five steps. It is for grade 6 and up, like `human-body`.

**Why a model of its own.** In `human-body` the light copy has 159 triangles and the full copy about 4,900 left below the limit, and each bending muscle is stored several times. The arm would also be small there, and a change undoes the review of the whole body. One arm fills the picture and has room for finer muscles.

- `art/study/bending-arm-source.ts` takes the left arm from the same archive and cuts it off from the trunk along a plane. It writes `bending-arm.bin.gz`, 0.5 MB.
- **The hinge** is the line that fits the round lower end of the upper arm bone best. The bones of the forearm and the hand turn around it by 100 degrees, as one piece.
- **Soft parts near the elbow** turn by a share that depends only on their direction from the hinge. The order of these directions never changes. Above the elbow the turn fades out, and the shoulder keeps still.
- **Biceps, brachialis and triceps** slide along a line that bends with the elbow. Their tendons keep their length and stay on the bones. The rest gets shorter or longer: at the full bend, the red part of the biceps has 73% of its length and that of the triceps 112%. The thickness follows, so that each muscle keeps about the same amount of flesh. At the full bend the thick biceps goes up to 6 millimeters into the upper arm bone, out of sight.
- **The skin** is pushed out by up to 1.2 centimeters over the thick biceps. The skin is stored in two halves, one that turns with the forearm and one that does not. They meet on a line where the skin makes half of the turn, so no gap opens between them. A test takes the shapes and the motion of all three tiers and checks at seven moments that no muscle or bone comes through the skin.

These numbers come from the shapes, not from measurements in a real arm, and nobody who teaches anatomy has checked them.

| Tier   | Download | Triangles | Draw calls |
| ------ | -------- | --------- | ---------- |
| Low    | 146 KB   | 9,711     | 17         |
| Medium | 1,028 KB | 57,167    | 17         |
| High   | 1,874 KB | 110,543   | 17         |

## The organs

`body-and-organs` ([#1139](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1139)) shows where the organs lie. It has 36 parts: the four of the outside, seven of bones, and 25 organs and vessels.

![The body from the front: transparent, organs, and deep organs](reference/study-model/images/body-and-organs.jpg)

| Tier   | Download | Triangles | Draw calls |
| ------ | -------- | --------- | ---------- |
| Low    | 108 KB   | 9,971     | 36         |
| Medium | 590 KB   | 58,582    | 36         |
| High   | 2,176 KB | 220,076   | 36         |

**It is a model of its own.** `human-body` already has the 40 parts and draw calls that a study model may have, and its muscles take most of its triangles.

1. `art/study/human-organs-source.ts` reads the archive, sorts the pieces by name (`human-organs-parts.ts`) and writes `human-organs.bin.gz`, 0.9 MB. The skin and the bones come from `human-body.bin.gz`.
2. `art/study/body-and-organs.ts` makes the three tiers.

- **The lungs are our own.** The archive has the airways and vessels in the lungs, but not their outer shape. The script fills the room that the ribs, the muscles between them, the diaphragm, the heart, the spine and the large vessels leave, for a ball of 12 millimeters that rolls through it. Then it cuts the lungs into three lobes on the right and two on the left. The place of the cuts is a textbook average. Airways that would stick out of these lungs are cut off.
- **The liver** is made one shape. In the archive it is in segments, some of them twice.
- **The low tier** has the large brain, the skull, the small bowel and the spine as one smooth shape each. Their folds, bones, loops and vertebrae would fall apart with so few triangles.
- **Left out:** the reproductive organs, as the art direction says, the urethra and the muscle that closes the bowel. Also the mouth, the throat, the thyroid gland, the spinal cord, the vessels of the heart itself, and all small vessels.

No nurse, doctor or anatomy teacher has looked at it.

## A second body, of a woman

Report for issue [#1140](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1140), 29 December 2026. All other bodies are one man, because BodyParts3D has nobody else.

The owner chose the first way, and she is built: the study model `woman-body-and-bones` ([#1259](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1259)).

![The woman from the front: complete, transparent, cut open and bones](reference/study-model/images/woman-body-and-bones.jpg)

To see her, run `npm run dev` and open `/docs/environments/reference/study-model/?model=woman-body-and-bones&detail=high`. No course uses her yet.

| Tier   | Download | Triangles | Draw calls |
| ------ | -------- | --------- | ---------- |
| Low | 102 KB | 9,916 | 19 |
| Medium | 603 KB | 59,929 | 19 |
| High | 1,828 KB | 181,582 | 19 |

### How she was made

The scan alone was enough. It shows more than the report below expected: her whole arms and hands, except for the outer side of both elbows. The files of the University of Denver and the Human Reference Atlas were not needed. The scripts and how to run them are in [`art/study/woman/`](../../art/study/woman/README.md).

| Part | Where it comes from |
| --- | --- |
| Bones, rib cartilage | Her scan, 1 millimeter fine. 16 gaps between a rib and its cartilage are bridged by us, because the scan is too pale there |
| Elbows | The outer side lies outside the scan. The left one is completed with the bones of the man's model, stretched to fit hers |
| Right arm | Her left one mirrored, down to the wrist. The hand is her own right hand |
| Teeth | The lower ones are hers. She had no upper teeth left, so they are the man's, a little smaller |
| Pose | She lay on her back, with her hands on her belly and her mouth a little open. Arms, feet and jaw are turned in their joints, and the thighs spread by 2 degrees. Her hips lay a little askew, so the lower legs are moved by up to 2.5 millimeters to bring both feet to the floor |
| Outline of trunk, legs and feet | Her scan, made smoother, up to 13% narrower at the waist, and rounder at the back, which was flat from lying. She was heavy for her height, and the [art direction](../design/art-direction.md) wants an invented adult |
| Outside of arms and hands | Ours, laid around her bones |
| Face | Invented. It starts from the invented face of the man, changed and fitted to her skull. It is not what she looked like |
| Hair, sportswear, colors | Ours. The skin below the clothes is not stored anywhere in this repository, except for a strip of up to 4 centimeters along the edges |

**What to check with someone who knows anatomy** ([#1141](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1141)): the joined ribs and cartilage, the elbows, the stance of the feet, and the way the jaw closes.

**Left out:** muscles, because no source has all of hers. Organs, because this scan does not tell them apart well enough. They would have to come from the Human Reference Atlas, whose files are free to use and belong to the same woman. Reproductive organs stay out of every body model until the owner decides otherwise.

The rest of this section is the report from before she was built.

**Recommendation: build her from the Visible Human Female**, the scans of one woman that the US National Library of Medicine gives to everyone. Three sources with licenses that we allow describe this same woman, so their pieces should fit each other. Two organs of the atlas are not hers: the brain comes from the Allen brain atlas, resized to fit, and the large bowel was shaped by hand along the way that hers takes.

### Ways to a dressed woman's body with bones, best first

|     | Way | What it gives | What speaks against it |
| --- | --- | --- | --- |
| 1 | **The Visible Human Female, put together.** Organs, skin, knees and breastbone from the Human Reference Atlas. Pelvis, tailbone, legs and feet from the University of Denver. Skull, ribs, spine and arms made by us from the CT scan of the library | Real shapes of a real woman, and our own script for what is missing | About as much work as the first body. The shapes from the scan need cleaning. **There are muscles for the hips and legs only**, so she could match `body-and-bones` and `body-and-organs`, but not `human-body`. It was not known then whether the scan has the whole arms and hands. She was 59 years old and heavy for her height, so the outside should come out plainer than the scan, and the face has to be invented, as on the man, because the [art direction](../design/art-direction.md) wants an invented adult and never a real person |
| 2 | **Change the shapes that we have.** Narrower shoulders, a wider pelvis with a wider angle in front, less height | Everything fits at once, with all muscles. No new license | A man's bones, bent. The pelvis, which differs most, would be our invention. It must not be shown as a woman's skeleton before someone who teaches anatomy has agreed |
| 3 | **MHR for the outside**, with bones of way 1 or 2 inside | A smooth body in many shapes, under Apache 2.0 | It has no bones, so they would have to be fitted to its joints by hand. Its page does not say in so many words that the license also covers the shape files |

Ways that are not open: the whole-body scans of the [Virtual Skeleton Database](https://zenodo.org/records/8270365) and the [bones made from them](https://zenodo.org/records/8302449) are for noncommercial use and share-alike, and so is the [female pelvis on NIH 3D](https://3d.nih.gov/entries/14841/2).

How much the pelvis differs: in [CT scans of 50 women and 50 men in Malaysia](https://pmc.ncbi.nlm.nih.gov/articles/PMC7118257), the angle below the front of the pelvis was about 87 degrees on average in the women and 69 in the men. Both groups overlap, so a model should say "often wider", never "always".

### Licenses, read at the source

| Source | What was read | License |
| --- | --- | --- |
| [Human Reference Atlas, list of the library](https://hubmapconsortium.github.io/ccf/pages/ccf-3d-reference-library.html) | One sentence for all its 3D objects | CC BY 4.0 |
| The same models on NIH 3D, one page each | 25 of the woman and 13 of the man, listed below | CC BY on every page |
| [Bones and muscles of the legs, University of Denver](https://digitalcommons.du.edu/visiblehuman/1) | The page of the woman's files, and [the article](https://pmc.ncbi.nlm.nih.gov/articles/PMC9849470) | CC BY 4.0. Pelvis, tailbone, legs and feet, and 76 muscles |
| [The scans, National Library of Medicine](https://www.nlm.nih.gov/research/visible/getting_data.html) | [The terms](https://www.nlm.nih.gov/databases/download/terms_and_conditions.html) that replaced the license agreement in July 2019 | No registration and no fee. The app has to say "Courtesy of the U.S. National Library of Medicine", must not suggest that the library supports it, and has to say that it may not have the newest data unless it keeps up with it. The terms also ask users to free the library from liability |

The pages on NIH 3D that were read:

- **Woman:** [skin](https://3d.nih.gov/entries/3DPX-020986/2), [brain](https://3d.nih.gov/entries/3DPX-020959), [blood vessels](https://3d.nih.gov/entries/3DPX-020961), eyes ([left](https://3d.nih.gov/entries/3DPX-020962), [right](https://3d.nih.gov/entries/3DPX-020963)), kidneys ([left](https://3d.nih.gov/entries/3DPX-020967), [right](https://3d.nih.gov/entries/3DPX-020968)), the hollow parts of the kidneys ([left](https://3d.nih.gov/entries/3DPX-021621), [right](https://3d.nih.gov/entries/3DPX-021622)), [right ureter](https://3d.nih.gov/entries/3DPX-020994), knees ([left](https://3d.nih.gov/entries/3DPX-020969), [right](https://3d.nih.gov/entries/3DPX-020970)), [large bowel](https://3d.nih.gov/entries/3DPX-020971), [small bowel](https://3d.nih.gov/entries/3DPX-020987), [larynx](https://3d.nih.gov/entries/3DPX-020972), [windpipe](https://3d.nih.gov/entries/3DPX-020991), [lungs](https://3d.nih.gov/entries/3DPX-020974), [pancreas](https://3d.nih.gov/entries/3DPX-020983), [spinal cord](https://3d.nih.gov/entries/3DPX-020988), [thymus](https://3d.nih.gov/entries/3DPX-020990), [mouth](https://3d.nih.gov/entries/3DPX-022826), and the two parts of the breastbone ([top](https://3d.nih.gov/entries/3DPX-021619), [body](https://3d.nih.gov/entries/3DPX-021620)). The two [mammary](https://3d.nih.gov/entries/3DPX-020977) [glands](https://3d.nih.gov/entries/3DPX-020978) were read too, but stay out, like all that has to do with reproduction.
- **Man:** [body](https://3d.nih.gov/entries/3DPX-021022), [skin](https://3d.nih.gov/entries/3DPX-021016), [blood vessels](https://3d.nih.gov/entries/20997), [lungs](https://3d.nih.gov/entries/3DPX-021008), [pancreas](https://3d.nih.gov/entries/3DPX-021013), [spinal cord](https://3d.nih.gov/entries/3DPX-021018), [left kidney](https://3d.nih.gov/entries/3DPX-021001), ureters ([left](https://3d.nih.gov/entries/3DPX-021023), [right](https://3d.nih.gov/entries/3DPX-021024)), [bladder](https://3d.nih.gov/entries/3DPX-021025) and the hollow parts of the kidneys ([left](https://3d.nih.gov/entries/3DPX-021623), [right](https://3d.nih.gov/entries/3DPX-021624)). The [prostate](https://3d.nih.gov/entries/3DPX-021015) was read too, and stays out.

**Not read:** the pages of the woman's heart, liver, spleen, bladder and pelvis. They were not found, or did not open. For them only the sentence in the library's list is known, and its newer pages, on `purl.humanatlas.io`, did not open either. Old pages of version 1.2 say "All Rights Reserved" at the bottom, against the list. So take the files from NIH 3D, where each page names its license, and read the page of every file before it is used.

None of these atlas or Denver files was downloaded, so nothing is known about how good their shapes are.

### Skin color

A model of a person, or of an arm, has `"person": true` in its file. In 3D, a button in the picture then goes through five colors of skin, from light to dark brown. The four besides the model's own are those of the simulated classmates (`SKIN` in `palette.ts`).

- The choice goes for every such model until the page is closed. It is **not stored**, because it could tell something about the learner ([P3](../privacy.md)).
- It is no action of the lab. No task can ask for it, and nothing in the app reacts to it.
- **The 2D mode shows the model's own color only.** Its pictures are drawn in advance, and five sets of them would be five times the download.
- The skin of `arm-under-cuff`, `back-under-load` and `gloved-hand` stays as it is, because a change in a model's file undoes its review. Add the line when one of them is changed anyway.

## Next steps

1. [#1141](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1141): review the models, with someone who teaches or works with anatomy

The choice of one fixed person, dressed, without camera or editor, was made in the plan. A body that shows reproductive organs still needs the owner's decision.
