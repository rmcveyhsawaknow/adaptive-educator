# Third-party notices

Every third-party file or package shipped with the app is listed here with its license. Add a row in the same pull request that adds the file. See [docs/licensing.md](docs/licensing.md).

## Packages bundled into the app

| Name   | Used for                            | License             | Source                               |
| ------ | ----------------------------------- | ------------------- | ------------------------------------ |
| three  | 3D rendering                        | MIT                 | https://github.com/mrdoob/three.js   |
| idb    | Saving progress in the browser      | ISC                 | https://github.com/jakearchibald/idb |
| katex  | Math formulas and their fonts       | MIT                 | https://github.com/KaTeX/KaTeX       |
| Andika | The typeface of the interface       | OFL-1.1, SIL Global | https://software.sil.org/andika/     |
| zod    | Checking content and progress files | MIT                 | https://github.com/colinhacks/zod    |

## Assets and content

| File or folder                                                            | Author                                                                                             | License                                                                                | Source                                                                                                | Changes made                                                                                      |
| ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `src/env/places/land.ts`                                                  | Natural Earth                                                                                      | Public domain                                                                          | https://www.naturalearthdata.com/ (1:110m land, version 4.1.0), through the package world-atlas 2.0.2 | Simplified, rounded and turned into an SVG path                                                   |
| `content/courses/cities-and-planet/media/mercator.svg`, `equal-earth.svg` | Natural Earth                                                                                      | Public domain                                                                          | https://www.naturalearthdata.com/, through `src/env/places/land.ts`                                   | Drawn in two map projections, with labels                                                         |
| `src/env/places/layer-data.ts`, cities                                    | Natural Earth                                                                                      | Public domain                                                                          | https://www.naturalearthdata.com/ (1:10m populated places)                                            | Kept cities with a million people or more, with rounded coordinates and numbers and without names |
| `src/env/places/layer-data.ts`, plates                                    | Peter Bird (2003), as GeoJSON by Hugo Ahlenius, Nordpil                                            | ODC-By 1.0                                                                             | https://github.com/fraxen/tectonicplates, from https://doi.org/10.1029/2001GC000252                   | Joined small plates to large ones, simplified and turned into SVG paths                           |
| `src/env/places/layer-data.ts`, climates                                  | F. Rubel, K. Brugger, K. Haslinger and I. Auer (2017), in the package kgcpy 1.1.8 by CWRU SDLE Lab | BSD-3-Clause, notice below                                                             | https://github.com/cwru-sdle/kgcpy, from https://doi.org/10.1127/metz/2016/0816                       | Reduced to five main climates in cells of 2 degrees                                               |
| `docs/quality/state-alignment/crosswalk/`                                 | Learning Commons, with the state education agencies as authors of the standards                    | CC BY 4.0. Knowledge Graph is provided by Learning Commons under the CC BY-4.0 license | https://docs.learningcommons.org/knowledge-graph/ (version 1.18.0)                                    | Compared the standards and kept only codes, grades, counts and titles of documents                |

## Notice of kgcpy

```text
BSD 3-Clause License

Copyright (c) 2022, CWRU SDLE LAB
All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this
   list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice,
   this list of conditions and the following disclaimer in the documentation
   and/or other materials provided with the distribution.

3. Neither the name of the copyright holder nor the names of its
   contributors may be used to endorse or promote products derived from
   this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```
