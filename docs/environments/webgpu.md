# WebGPU or WebGL

Report for issue [#494](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/494), 29 December 2026.

**Recommendation: stay with the WebGL renderer, for rooms and study models.** three.js 0.187.0 has a second renderer that draws with WebGPU and falls back to WebGL 2. Today it would make the first download larger than its budget, and it does not draw the cut open view as our code asks for it. Nothing measured here was faster. Look at it again when one of the [reasons below](#when-to-look-again) comes true.

![The heart, complete above and cut open below. From left to right: the WebGL renderer, WebGPU, and the new renderer falling back to WebGL 2. The last two look smooth, and the cut is not made](reference/renderers/heart.jpg)

## Options, best first

|     | Option                                                   | three.js to download, compressed | Verdict                                                                                                                                   |
| --- | -------------------------------------------------------- | -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Stay** with `WebGLRenderer`                            | 127 KB, as now                   | **Chosen.** Everything works, on every device that the app reaches now                                                                    |
| 2   | Switch everything to `WebGPURenderer`, with its fallback | About 220 KB                     | One way to draw for all devices, but over the budget of 160 KB. Materials, cut, close-up and shadows have to be written again             |
| 3   | WebGPU for study models only                             | About 310 KB                     | The worst of both. A study model stands inside a room and is drawn in one picture with it, so the room would need the second renderer too |

The sizes for options 2 and 3 are estimates. The same list of 63 names that `src/env/` imports was bundled three times: with the present renderer (160 KB, because the test keeps more than the app does), with the new one (254 KB) and with both (342 KB). The differences, 94 and 182 KB, are added to what the app downloads now. The budget is in [performance](../quality/performance.md).

## What was measured

The page `/docs/environments/reference/renderers/` draws one study model with one renderer and shows the times. Run `npm run dev` and add `?with=webgl`, `?with=webgpu` or `?with=fallback`, and also `&model=`, `&detail=` and `&view=`.

Each number is the middle of 20 pictures at 640 by 640 pixels. The build container has no graphics card, so the processor does the drawing.

| Model                  | What                     | WebGL renderer | New renderer, WebGPU | New renderer, WebGL 2 |
| ---------------------- | ------------------------ | -------------- | -------------------- | --------------------- |
| Heart, high, complete  | First picture            | 1,598 ms       | 2,042 ms             | 1,545 ms              |
|                        | Scripts for each picture | 0.8 ms         | 1.5 ms               | 1.3 ms                |
|                        | Whole picture            | 147 ms         | 499 ms               | 156 ms                |
| Engine, high, complete | First picture            | 1,653 ms       | 2,119 ms             | 1,633 ms              |
|                        | Scripts for each picture | 1.1 ms         | 1.6 ms               | 2.2 ms                |
|                        | Whole picture            | 67 ms          | 372 ms               | 105 ms                |
| Heart, low, complete   | First picture            | 161 ms         | 1,610 ms             | 1,405 ms              |
|                        | Scripts for each picture | 0.6 ms         | 1.2 ms               | 1.1 ms                |
|                        | Whole picture            | 10 ms          | 67 ms                | 21 ms                 |

What this can and cannot say:

- **Script time is a fair comparison**, because scripts run on the processor on every device. The new renderer needs up to twice as long. That is still far below the limit of 8 ms for each frame.
- **The first picture on a slow device** takes about nine times as long. The new renderer builds its shaders from a larger set of parts, also for the plain materials of the low tier. Those are the devices that we care about most.
- **The time for a whole picture says nothing about a real graphics card.** WebGPU runs here on a stand-in made of software. On a real card it could be faster than WebGL. Nobody has measured that yet. Open the page on a real device to do so.
- **The new renderer had less to do.** Its materials on the page are simpler: one roughness for all, and no grain. In the cut open view it made no cut. So a finished version would be slower than these numbers.

## What would have to change

The [manual of three.js](https://threejs.org/manual/pages/webgpurenderer.html) calls the renderer "still in an experimental state", and says that changes to materials through `onBeforeCompile()` "are not supported".

| Where                     | What                                                                                                              | Work                                                                                                                            |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `src/env/study/finish.ts` | The fine grain is a change through `onBeforeCompile`                                                              | Write it again in the node language of three.js                                                                                 |
| `src/env/study/finish.ts` | The environment light is made by the generator of the old renderer                                                | Use the one of the new renderer                                                                                                 |
| `src/env/study/view.ts`   | The cut is a clipping plane on each material. The new renderer ignores it without a message, as the picture shows | Put the shell in a `ClippingGroup`, with a second one for parts that stay whole, and test the cut faces again                   |
| `src/env/core/stage.ts`   | Start, loss of the graphics card, the close-up in the corner, the counting of draw calls and memory               | The start waits for the renderer. Much of the rest has other names                                                              |
| `src/env/support.ts`      | Looks for WebGL 2 before a 3D scene opens                                                                         | Look for WebGPU too                                                                                                             |
| Browser tests             | Run on a software renderer                                                                                        | Run twice, once for each way to draw. The browser needs other start options for WebGPU, and with the usual ones it crashed here |

The models themselves, the rooms' shapes and the plain materials work without a change.

## Which devices would get what

| Device                                                                    | WebGPU                                                                                    | With option 2                |
| ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | ---------------------------- |
| Chrome and Edge 113 or newer, on Windows, macOS and ChromeOS              | Yes                                                                                       | WebGPU                       |
| Chrome 121 or newer on Android 12 or newer, with the usual graphics chips | Yes                                                                                       | WebGPU                       |
| Safari 26 on macOS, iPhone and iPad                                       | Yes                                                                                       | WebGPU                       |
| Firefox on Windows 141, and 145 on newer Macs                             | Yes by its makers, but [caniuse.com](https://caniuse.com/webgpu) lists it as switched off | Unclear                      |
| Linux, Firefox on Android, older phones and tablets                       | No, or not yet                                                                            | WebGL 2 through the fallback |

Sources: [web.dev](https://web.dev/blog/webgpu-supported-major-browsers) and caniuse.com, which gives 87% of all use worldwide, read on 29 December 2026. An older school Chromebook or tablet is the likeliest to fall back. It would then download 94 KB more to get the same picture as today.

## When to look again

- three.js no longer calls the renderer experimental, or stops working on the WebGL one.
- The new renderer fits into 160 KB.
- A lesson needs work that only WebGPU does well, such as thousands of moving particles or water worked out on the graphics card.
- Someone measures study models on a real phone, and they are too slow with WebGL.

Until then, two habits keep the way open: use the built-in materials, and keep changes through `onBeforeCompile` in one place, `finish.ts`.
