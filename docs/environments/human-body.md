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
| 4   | [Human Reference Atlas](https://humanatlas.io/), organs of a woman and a man                                   | CC BY 4.0 by its lists. Not confirmed file by file                                             | Good organs. Bones and muscles only in part                                              | The best start for organs of a woman's body, once its files are checked                    |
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

| Grade band           | Model            | What it shows                                                                     |
| -------------------- | ---------------- | --------------------------------------------------------------------------------- |
| K to 2               | None yet         | See below                                                                         |
| 3 to 5               | `body-and-bones` | The dressed body and its bones, in shorter and plainer words. No muscles anywhere |
| 6 and up, and adults | `human-body`     | All five views                                                                    |

A model has one set of views and texts for everyone, so a course for grades 3 to 5 must use `body-and-bones`. Neither model has had its review ([#1141](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1141)), so a course that uses one cannot be published yet.

**`body-and-bones`** ([#1137](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1137)) is made by `art/study/body-and-bones.ts` from the same `human-body.bin.gz`. Without the muscles there is room for finer bones on slow devices, and three more parts can be told apart: the breastbone with its cartilage, the collarbones and the shoulder blades. It has 19 parts and draw calls.

| Tier   | Download | Triangles |
| ------ | -------- | --------- |
| Low    | 107 KB   | 9,932     |
| Medium | 589 KB   | 58,030    |
| High   | 1,551 KB | 154,436   |

**No model for K to 2, on purpose.** Every study model has the views Transparent and Cut open. A dressed body alone would be empty in both, and a body with bones would show more than the art direction allows at this age. No course for K to 2 has the body as its subject either. When one is written, its model needs parts that a child can name, such as head, elbow and knee, and the app needs a way to offer the complete view only.

## Next steps

1. [#1138](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1138): show a muscle pair at work
2. [#1139](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1139): organs as a layer, from the same source
3. [#1140](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1140): a second body, of a woman
4. [#1141](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1141): review both models, with someone who teaches or works with anatomy

The choice of one fixed person, dressed, without camera or editor, was made in the plan. A body that shows reproductive organs still needs the owner's decision.
