# Performance budgets

Learners use phones and low-cost school laptops, often on slow networks. These limits keep the app quick for them. CI fails when one is broken.

## Downloads

`npm run check:size` measures the production build. Limits are in `scripts/build-budgets.json`, in KB. Text files count at their gzip size, which is how GitHub Pages sends them.

| Budget      | Limit | Now      | What it covers                                                                                    |
| ----------- | ----- | -------- | ------------------------------------------------------------------------------------------------- |
| `firstLoad` | 100   | 6.4      | The page, scripts and styles needed before anything can be used. three.js may never be part of it |
| `part`      | 60    | 5.8      | What one download on demand adds, such as a route or most rooms, without three.js                 |
| `workshop`  | 120   | 107.7    | The workshop with all its bays, without three.js                                                  |
| `three`     | 160   | 127.1    | three.js, downloaded once, when the first 3D scene opens                                          |
| `math`      | 90    | 75.1     | KaTeX, downloaded once, when the first formula appears. Until then the formula shows as text      |
| `font`      | 80    | 75.5     | One font file. English uses two of about 20 KB. The larger ones load only for other alphabets     |
| `image`     | 200   | None yet | One picture                                                                                       |
| `audio`     | 500   | None yet | One recording                                                                                     |

A part that is loaded with `import()` is measured without the files that are there already: those that every part asking for it has. The models of the work table, for example, are counted without the table. So a chain of parts can add more than 60 KB in all, and each part has to stay small.

The workshop is larger than one part. Its later bays are four downloads of their own, and so are the rules of their equipment. All start together with the room. Opening it adds about 108 KB in all, so the whole workshop has a limit of its own. A room that asks for further parts as soon as it opens needs such a limit, too.

Models have their own limits in `scripts/asset-budgets.json`, checked by `npm run check:assets`. See [Limits](../design/art-direction.md#limits).

On a 3 Mbps connection, the first load at its limit plus two fonts takes about 0.4 seconds to download. A first 3D room at every limit, 1,720 KB, takes about 4.7 seconds. The words and buttons do not wait for it.

## Rooms

`browser/room-budgets.spec.ts` opens every room in the registry at the highest quality, and measures the most expensive station. **A new room is covered as soon as it is in `ROOMS`.** Limits are under `scene` in `scripts/asset-budgets.json`.

| Budget                               | Limit   | Study nook now |
| ------------------------------------ | ------- | -------------- |
| Draw calls                           | 100     | 19             |
| Triangles                            | 100,000 | 15,456         |
| Texture memory                       | 32 MB   | 6.9 MB         |
| Script time per frame                | 8 ms    | About 1 ms     |
| Script memory after opening the room | 80 MB   | 4 MB           |

Script time is the fastest of 24 rounds of five frames, counted four times to stand for a slow phone. Other work on the machine can only slow a round down, so the fastest one says most about the room. In these rounds the scripts make every draw call, but with no triangles in it: build machines have no graphics card and draw on the processor, and the same model measured 2.6 and 8.7 ms while the scripts waited for the drawing. How much there is to draw has limits of its own, the draw calls and triangles above. One test adds work to a room to show that a slow one still fails. The median of single frames was used before, and measured the same workshop at anything from 2.2 to 8.6 ms on GitHub.

A frame at 30 per second lasts 33 ms. Scripts get a quarter of it, and the rest is for the graphics processor, the browser and the lesson.

To see the numbers for each room, run `npx playwright test room-budgets`. For the feel of a slow device, open the room in Chrome, and set 4x slowdown in the Performance panel and Fast 4G in the Network panel.

## What is not measured

- **A real phone.** The tests run on a computer without a graphics processor, so they cannot say how many frames per second a phone reaches. The drawing limits are careful guesses until someone opens the pilot rooms on a mid-range phone and a school laptop. The engine lowers the quality by itself when frames are slow.
- **Themed variants** of a room, such as a museum wing. The test opens the plain room. `measure(id, variant)` in `browser/fixtures/rooms.ts` accepts one.

## Changing a limit

Try to make the work smaller first: load it later, share it, or draw it more simply. If a limit is wrong, change the number in its own pull request, and say what a learner on a slow connection gets in return.

## Why these limits

Each was made on the owner's standing instruction to proceed with the best choice. The first option is the one chosen.

1. **Plan for a slower network than usual advice, 3 Mbps.** Homes and schools share connections, and the art direction already uses this figure.
2. The [2026 web baseline](https://infrequently.org/2025/11/performance-inequality-gap-2026) of 9 Mbps, 100 ms delay and up to 0.62 MB of scripts in three seconds. It fits most adults with phones, but leaves out the learners who most need a free app.
3. No fixed limits, with a report on each pull request. It is flexible, but many agents add code at once, and small additions would go unnoticed.
