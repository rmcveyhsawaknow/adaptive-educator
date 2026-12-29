# Art direction and 3D assets

One look for every environment, and the limits that keep it running on phones and school laptops. It covers issue #30 and applies to #34 through #39 and every lab.

The short version: **a well-made wooden model of a real place.** Shapes are simple with softened edges, colors are flat and warm, and every tool is the right size and works the way the real one does.

![Study nook](reference/images/nook.jpg)

|                                                |                                                              |
| ---------------------------------------------- | ------------------------------------------------------------ |
| ![Classroom](reference/images/classroom.jpg)   | ![Science lab](reference/images/sciencelab.jpg)              |
| ![Welding booth](reference/images/welding.jpg) | ![Woodshop](reference/images/woodshop.jpg)                   |
| ![Museum](reference/images/museum.jpg)         | ![Tape measure, the sample model](reference/images/tape.jpg) |

These are live three.js scenes, not paintings. To open one, run `npm run dev` and go to `/docs/design/reference/?scene=nook`. The code is in [`reference/scenes.ts`](reference/scenes.ts), and teams can copy from it. On a phone the same scenes look like this:

|                                                           |                                                                 |                                                         |
| --------------------------------------------------------- | --------------------------------------------------------------- | ------------------------------------------------------- |
| ![Study nook on a phone](reference/images/phone-nook.jpg) | ![Welding booth on a phone](reference/images/phone-welding.jpg) | ![Museum on a phone](reference/images/phone-museum.jpg) |

## Principles

1. **Simple shape, true proportions.** Remove detail, never accuracy. A tape measure has real sixteenth-inch marks because learners read them.
2. **The thing to learn is the brightest thing.** Light and color lead to the work. The rest of the room stays calm.
3. **Tools have weight and wear a job.** Show where the hand goes and which part moves. Nothing is a toy version of itself.
4. **Every place respects its learner.** The same rooms serve a six-year-old and an adult. Avoid mascots, faces on objects and cartoon props.
5. **Safety is part of the scene.** Gear, extinguishers, eyewash and floor lines are present and in the right spot, because noticing them is a skill.

## Building with the kit

Import from `src/env/look`.

| Part                              | Use                                                                                               |
| --------------------------------- | ------------------------------------------------------------------------------------------------- |
| `COLOR`, `SAFETY`, `SKIN`, `HAIR` | Every color. Do not write a hex value in a scene unless it is a shade of one of these             |
| `SIZE`                            | Real heights in meters for desks, benches, doors and people                                       |
| `Kit`                             | Builds objects from boxes, cylinders, tubes and outlines, and joins them into one mesh per finish |
| `contactShadows`                  | Soft dark patches under everything that stands on something                                       |
| `lightRoom`                       | Lights a room with one of four moods: day, evening, workshop, gallery                             |

Use one `Kit` for everything in a room that never moves, and a separate one for each object the learner can move. That is why the reference rooms need only 4 to 8 draw calls.

## Color

![Palette](reference/images/palette.svg)

- **Each kind of place owns a wall color**, so learners know where they are at a glance: spruce for the study nook, sky and plaster for the classroom, brick for the woodshop, slate for welding and electrical, mint for the science lab, aubergine for the museum.
- **Woods, metals and fabrics are shared** by every place. Coral, brass and teal are the accents. Use one of them as the main accent in a view.
- **Safety colors carry one meaning.** Yellow marks a physical hazard. Red marks an emergency stop or fire equipment. Both follow the US workplace rule, 29 CFR 1910.144. Green marks first aid, eyewash and exits. Never use them as decoration, and always add a shape or a word.
- Do not turn on tone mapping. The colors are chosen to be shown as written.

## Light

- One soft light from all around, one key light, and at most two lamps. `lightRoom` refuses a third.
- Lamps go where the learner should look: the desk, the bench, the exhibit.
- Real shadows run only on the high quality tier. Contact shadows are always there, so nothing floats on a phone.
- The welding arc is a small steady light. It never flickers or flashes. Flashing light can cause seizures.

## Shape and scale

- One unit is one meter. Check new objects against `SIZE`.
- Flat facets, 10 to 16 sides on round things, and a small cut on box edges. `Kit` does this.
- Finishes: `matte` for almost everything, `metal` for bare metal, `glow` for lamps, screens and windows, `glass` for glass.
- Enlarge small parts by at most half again if a thumb must hit them, and only when size is not what is being taught.

## People

Classmates are simulated, simple and calm: a rounded head, two dots for eyes, no expression to read. Mix skin, hair, head coverings, body sizes and mobility aids in every group. They work quietly. They never look at, react to or judge the learner. No figure is modeled on a real person. Historical figures appear as artifacts, statues or names, not as characters.

## Study models

A **study model** is the main subject of a course, standing in its room: an engine, a heart, a flower. It is the one thing that looks real. The owner chose this on 2026-12-28. Rooms, furniture, tools and classmates keep the look described above, so the realistic thing is also the thing to learn. How models work is in [study models](../environments/study-models.md).

|                                                                         |                                                                              |                                                                       |
| ----------------------------------------------------------------------- | ---------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| ![Complete](../environments/reference/study-model/images/complete.jpg)  | ![Transparent](../environments/reference/study-model/images/transparent.jpg) | ![Cut open](../environments/reference/study-model/images/cutaway.jpg) |
| Complete                                                                | Transparent                                                                  | Cut open                                                              |
| ![A picked part](../environments/reference/study-model/images/pick.jpg) | ![A step](../environments/reference/study-model/images/step.jpg)             | ![On a phone](../environments/reference/study-model/images/phone.jpg) |
| A picked part                                                           | A step of the process                                                        | On a phone                                                            |

### Views

| View        | What it looks like                                                                                      |
| ----------- | ------------------------------------------------------------------------------------------------------- |
| Complete    | Every part is solid, as the real thing looks from outside                                               |
| Transparent | The shell is clear like glass, at about 14%, and never hides what is behind them                        |
| Cut open    | A flat cut takes away one side of the shell. Inside parts stay whole. The cut faces have one flat color |

- The cut face of a **machine** is `COLOR.coral`, as cutaway engines in museums are painted. No part of a machine is painted coral or close to it, or it looks cut. The cut face of a **living thing** is the plain color of the tissue inside. It never shows blood.
- A picked part stays solid and bright, and all others go pale. In a step, the parts that the step is not about go pale, except the shell, which stays as the learner set it. Parts beside the shell, such as a pipe, look the same in every view.
- A change of view takes under a second. With reduced motion it is there at once. Nothing flashes. A spark or a flame swells and fades slowly, at most once in two seconds.
- Color is never the only signal. Every view, step and part also has its name in the page, and a picked part has its label.

### Words

- Names stand beside the model with a thin line to the part. On a canvas narrower than 480 px only the picked part, or the parts of the open step, are named.
- Everything longer than a name is in the panel: what a part does, the text of a step, what the model simplifies, and the sources.

### Surfaces and light

- Study models may use physical materials with fine grain and baked shading. They are lit by the lamps of the room and by an environment light that is made on the device.
- The environment light is set on the materials of the model only. The rule against tone mapping stays, because it would change the colors of the room.
- On the low tier a model has flat materials like the room, with the same parts, views and steps.
- Clear coats, as on paint and glaze, are for the medium and high tiers. Real shadows and light that passes through tissue are for the high tier.

### Limits

| One study model | Low    | Medium   | High     |
| --------------- | ------ | -------- | -------- |
| Download        | 150 KB | 1,500 KB | 6,000 KB |
| Triangles       | 10,000 | 60,000   | 250,000  |
| Draw calls      | 40     | 60       | 60       |

The limits count the model itself. The faces of a cut are drawn on top of that and add up to one draw call for each mesh of the shell.

Each part has materials of its own, because it fades by itself. That is why a study model may use more draw calls than a tool. A lab or lesson shows one study model at a time. The room around it stays within the limits for a scene. These are starting values that have not been measured on a phone.

### Bodies and people

- Classmates do not change. A realistic human appears only as a study model. It is an invented adult, never a real person, and wears close-fitting sportswear.
- Bodies are calm and healthy. No wounds, no blood outside its vessels, and no faces in pain.

| Grade band           | What is shown                                                       |
| -------------------- | ------------------------------------------------------------------- |
| K to 2               | The outside of the body, and single organs that are closed or clear |
| 3 to 5               | The same, with bones and organs cut open                            |
| 6 and up, and adults | Also muscles, and layers of the whole body                          |

Reproductive anatomy is not part of a whole-body model. A course whose standards ask for it needs the owner's decision first.

## Signs and words

- Words to be read belong in the page, not in the scene, so they can be resized, read aloud and translated.
- Signs in a scene use a shape and a color first, with three words at most.
- Exhibit labels and boards in a scene are props. The real text opens in the panel.

## Camera

- The camera stands at a fixed station at about eye height, looking slightly down at the work.
- Keep the subject in the middle two thirds of the width. On a tall phone screen the view keeps the same width of room, and the panel covers the lower part.
- Moves between stations take under a second. With reduced motion on, cut instead of moving.

## Limits

|                | One model | One scene, everything in view |
| -------------- | --------- | ----------------------------- |
| Download       | 150 KB    | 1,500 KB                      |
| Triangles      | 10,000    | 100,000                       |
| Draw calls     | 6         | 100                           |
| Texture size   | 1,024 px  |                               |
| Texture memory |           | 32 MB                         |

[Study models](#study-models) have limits of their own. The numbers live in `scripts/asset-budgets.json`. The download limit is about four seconds on a 3 Mbps connection. The drawing limits are starting values for a mid-range phone and have not been measured on one. See [performance budgets](../quality/performance.md).

For comparison, the reference rooms use at most 8,624 triangles and 8 draw calls, or 17,192 and 12 with shadows on.

`npm run check:assets` measures every shipped model, adds up the models each scene uses, and fails in CI when a limit is broken. Rooms built from code are measured by `browser/room-budgets.spec.ts`, which covers every room in the registry.

## Models

Build from code first. Use a model file only when the shape is hard to make with `Kit` or needs a texture.

1. Put the source at `art/models/<name>.glb`. If a script makes it, keep the script in `art/`.
2. Run `npm run assets`. It joins parts, drops detail too small to see, shortens vertex data, turns textures into WebP and writes `public/assets/models/<name>.glb`.
3. Add `art/manifest/<name>.json` with `author`, `license`, `source`, `changes` and the `scenes` that load it. `art/manifest.json` holds the entries of older models. Do not add to it, because every pull request with a model would conflict there. The check fails without one.
4. If someone else made it, add a row to [THIRD-PARTY-NOTICES.md](../../THIRD-PARTY-NOTICES.md) and follow the [licensing policy](../licensing.md).
5. Run `npm run check:assets`, and commit the source, the result and the entry.

Allowed licenses are CC0, public domain, CC BY, MIT and Apache 2.0. Load models with three.js `GLTFLoader`. No decoder is needed.

[Study models](#study-models) have a script in `art/study/` and files in `content/models/media/`. How to make one is in [study models](../environments/study-models.md#adding-a-model).

The tape measure is the sample. `art/tape-measure.ts` makes a 37 KB source, and the pipeline ships 26 KB.

## Checklist for a new environment

- [ ] Uses `COLOR`, `SIZE`, `Kit`, `contactShadows` and `lightRoom`
- [ ] The first thing you notice is the thing to learn from
- [ ] Safety equipment is present, in the right colors and place
- [ ] Reads well at 360 px wide with the panel open
- [ ] Nothing flashes, and nothing needs motion to be understood
- [ ] It is in `ROOMS`, so `browser/room-budgets.spec.ts` holds it to the scene budget

## Decisions

Each was made on the owner's standing instruction to proceed with the best choice. The first option is the one chosen.

### 1. Visual style

1. **Stylized low-poly with true proportions.** It downloads quickly, runs on old phones, can be built from code by many agents, and suits every age.
2. Realistic models and textures. These show wear and material better, but one tool can weigh more than a whole room here, and the free sources vary in style and license.
3. Flat cartoon. It is the lightest and most playful, but it talks down to adults and blurs details that trades work depends on.

### 2. Where objects come from

1. **Built from code, with model files as the exception.** There is nothing to download or credit, changes can be reviewed as text, and colors stay consistent.
2. CC0 model libraries. They save time on complex objects, and are allowed through the pipeline. Styles and scale vary, so each needs rework.
3. Commissioned models. They would have the best quality, but cost money and time.

### 3. Compression

1. **Shortened vertex data and WebP textures.** three.js reads both without extra code, so the security policy that protects learners stays as strict as it is. The sample ships at 26.6 KB.
2. Meshopt. It is smaller, at 21.8 KB for the sample, but its decoder needs WebAssembly, which the security policy blocks. Worth another look if models come to dominate downloads.
3. Draco with KTX2 textures. It gives the smallest shapes and saves graphics memory, but needs two WebAssembly decoders, which is more than most of our models weigh.

### 4. Shadows

1. **Painted contact shadows everywhere, real shadows on the high tier.** Objects sit on the floor on every device at the cost of one draw call.
2. Real shadows everywhere. They look better, but draw the scene twice, which phones pay for in frame rate.
3. Lighting baked into textures. It is the best-looking option for still rooms, but adds a download per room and breaks when objects move.

### 5. Study models

1. **A realistic study model in a low-poly room.** Chosen by the owner. The subject stands out, and phones keep their frame rate.
2. Everything realistic. Every room would need new models and a larger download.
3. Everything low-poly. It does not show living things or machines well enough to study them.

The smaller choices, such as cut faces, light and limits, are ranked on issue #480.

## Redrawing the pictures

```sh
node docs/design/reference/render.ts
```
