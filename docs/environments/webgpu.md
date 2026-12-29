# WebGPU or WebGL

Report for issue [#494](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/494), 29 December 2026.

**Recommendation: stay with the WebGL renderer, for rooms and study models.** three.js 0.187.0 has a second renderer that draws with WebGPU and falls back to WebGL 2. Today it would make the first download larger than its budget. It ignores the cut open view as our code asks for it, and it drew small faults on the heart. Nothing measured here was clearly faster. Look at it again when one of the [reasons below](#when-to-look-again) comes true.

![The heart, complete above and cut open below. From left to right: the WebGL renderer, WebGPU, and the new renderer falling back to WebGL 2. The last two have no grain, show pale specks of the valves through the muscle, and make no cut](reference/renderers/heart.jpg)

## Options, best first

|     | Option                                                   | three.js to download, compressed | Verdict                                                                                                                                                     |
| --- | -------------------------------------------------------- | -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Stay** with `WebGLRenderer`                            | 151 KB, as now                   | **Chosen.** Everything works, on every device that the app reaches now                                                                                      |
| 2   | Switch everything to `WebGPURenderer`, with its fallback | About 243 KB                     | One way to draw for all devices, but over the budget of 160 KB. The materials, the cut and the way back after a lost graphics card have to be written again |
| 3   | WebGPU for study models only                             | About 329 KB                     | Not advised. A study model stands inside a room and is drawn in one picture with it, so the room would need the second renderer too                         |

The 151 KB come from `npm run check:size` on the build of 29 December. That leaves 9 KB of the [budget](../quality/performance.md). Options 2 and 3 are estimates. The same 63 names that `src/env/` imports from three.js were bundled with Vite and compressed with gzip three times: with the present renderer, with the new one (92 KB more) and with both (178 KB more). The difference was added to what the app downloads now.

## What was measured

The page `/docs/environments/reference/renderers/` draws one study model with one renderer and shows the times. Run `npm run dev` and add `?with=webgl`, `?with=webgpu` or `?with=fallback`, and also `&model=`, `&detail=` and `&view=`. Load it twice, because the first visit prepares three.js.

The build container has no graphics card, so the processor does the drawing. Pictures are 640 by 640 pixels, in the complete view. Script and picture times are the middle of 20 pictures. Two runs are shown where they differ.

| Model        | What                         | WebGL renderer    | New renderer, WebGPU | New renderer, WebGL 2 |
| ------------ | ---------------------------- | ----------------- | -------------------- | --------------------- |
| Heart, high  | First picture                | 1,728 to 1,789 ms | 2,146 to 2,327 ms    | 1,627 to 1,655 ms     |
|              | Script time for each picture | 0.4 ms            | 1.0 ms               | 0.9 ms                |
|              | Whole picture                | 158 to 160 ms     | 499 to 514 ms        | 156 to 159 ms         |
| Engine, high | First picture                | 1,592 to 1,640 ms | 2,113 to 2,182 ms    | 1,560 to 1,623 ms     |
|              | Script time for each picture | 0.4 ms            | 1.1 to 1.2 ms        | 1.0 ms                |
|              | Whole picture                | 69 to 70 ms       | 305 to 312 ms        | 80 to 82 ms           |
| Heart, low   | First picture                | 162 to 180 ms     | 1,578 to 1,611 ms    | 1,320 to 1,409 ms     |
|              | Script time for each picture | 0.3 ms            | 0.8 ms               | 0.7 ms                |
|              | Whole picture                | 10 ms             | 60 to 65 ms          | 20 to 22 ms           |

What this can and cannot say:

- **Script time compares well**, because scripts run on the processor on every device. It was measured with one triangle for each draw call, so that no script waits for the drawing. The new renderer needs two to three times as long. The app's budget counts such times four times over, to stand for a slow phone. So the model alone would take up to 5 ms of the 8 ms, and the room comes on top.
- **The first picture on the low tier** takes seven to ten times as long on this machine. The new renderer builds its shaders from a larger set of parts, also for plain materials. The low tier is for the slowest devices, so this matters most. Loading three.js and starting the renderer are not in these numbers.
- **The time for a whole picture says nothing about a real graphics card.** WebGPU runs here on a stand-in made of software. On a real card it could be faster than WebGL. Nobody has measured that yet. Open the page on a real device to do so.
- **The materials are the same**, except that the new renderer draws no grain. Without the grain the WebGL renderer would be a few milliseconds faster too.

## What would have to change

The [manual of three.js](https://threejs.org/manual/pages/webgpurenderer.html) calls the renderer "still in an experimental state", and says that changes to materials through `onBeforeCompile()` "are not supported".

| Where                                         | What                                                                                                                                      | Work                                                                                                                |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `src/env/study/finish.ts`                     | The fine grain is a change through `onBeforeCompile`                                                                                      | Write it again in the node language of three.js                                                                     |
| `src/env/study/finish.ts`                     | The environment light is made by the generator of the old renderer                                                                        | Use the one of the new renderer                                                                                     |
| `src/env/study/view.ts`                       | The cut is a clipping plane on the material of each part that is cut. The new renderer ignores it without a message, as the picture shows | Put these parts in a `ClippingGroup`, keep the others outside it, and test the cut faces again. Not tried yet       |
| `src/env/core/stage.ts`                       | A lost graphics card. Today the browser gives it back and the scene goes on. The new renderer only notes the loss and stops drawing       | Make a new renderer and load the scene again                                                                        |
| `src/env/core/stage.ts`                       | Start, the close-up in the corner, the counting of draw calls and memory                                                                  | Wait for the renderer to start, and check each of the others                                                        |
| `src/env/support.ts`, `src/env/place-view.ts` | They look for WebGL 2 before a 3D scene opens, and listen for its loss                                                                    | Look for WebGPU too                                                                                                 |
| `src/env/study/place.ts`                      | Hands the renderer to `Finishes`                                                                                                          | Hand over the new one                                                                                               |
| Browser tests                                 | Several read the canvas through WebGL 2, and `browser/helpers.ts` switches WebGL off to test the 2D mode                                  | Write these again, and run the 3D tests once for each way to draw. The browser needs other start options for WebGPU |

**The heart is not drawn right yet.** On both ways of the new renderer, bits of the valves show through the muscle. They go away when the valves are hidden. The reason is not known. The heart is a model that changes its shape, so that is the first place to look.

## Which devices would get what

| Device                                                                    | WebGPU                                                                                    | With option 2                |
| ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | ---------------------------- |
| Chrome and Edge 113 or newer, on Windows, macOS and ChromeOS              | Yes                                                                                       | WebGPU                       |
| Chrome 121 or newer on Android 12 or newer, with the usual graphics chips | Yes                                                                                       | WebGPU                       |
| Safari 26 on macOS, iPhone and iPad                                       | Yes. caniuse.com calls it partial on macOS                                                | WebGPU                       |
| Firefox on Windows 141, and 145 on newer Macs                             | Yes, says web.dev, but [caniuse.com](https://caniuse.com/webgpu) lists it as switched off | Unclear                      |
| Linux, Firefox on Android, older phones and tablets                       | No, or not yet                                                                            | WebGL 2 through the fallback |

Sources: [web.dev](https://web.dev/blog/webgpu-supported-major-browsers) and caniuse.com, which counts full support for 87% of all use worldwide, read on 29 December 2026. An older school Chromebook or tablet is the likeliest to fall back. It would then download about 92 KB more to get the same picture as today.

## When to look again

- three.js no longer calls the renderer experimental, or stops working on the WebGL one.
- The new renderer fits into 160 KB.
- A lesson needs work that only WebGPU does well, such as thousands of moving particles or water worked out on the graphics card.
- Someone measures study models on a real phone, and they are too slow with WebGL.

Until then, two habits make a later switch easier: use the built-in materials, and keep changes through `onBeforeCompile` in one place, `finish.ts`.
