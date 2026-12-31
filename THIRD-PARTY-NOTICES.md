# Third-party notices

Every third-party file or package shipped with the app is listed here with its license. Add a row in the same pull request that adds the file. See [docs/licensing.md](docs/licensing.md).

## Packages bundled into the app

| Name | Used for | License | Source |
| --- | --- | --- | --- |
| three | 3D rendering | MIT | https://github.com/mrdoob/three.js |
| idb | Saving progress in the browser | ISC | https://github.com/jakearchibald/idb |
| katex | Math formulas and their fonts | MIT | https://github.com/KaTeX/KaTeX |
| Andika | The typeface of the interface | OFL-1.1, SIL Global | https://software.sil.org/andika/ |
| zod | Checking content and progress files | MIT | https://github.com/colinhacks/zod |

## Assets and content

| File or folder | Author | License | Source | Changes made |
| --- | --- | --- | --- | --- |
| `src/env/places/land.ts` | Natural Earth | Public domain | https://www.naturalearthdata.com/ (1:110m land, version 4.1.0), through the package world-atlas 2.0.2 | Simplified, rounded and turned into an SVG path |
| `content/models/media/address-globe/` | Natural Earth | Public domain | https://www.naturalearthdata.com/, through `src/env/places/land.ts` | Bent around a ball and simplified again for slow devices |
| `content/courses/cities-and-planet/media/mercator.svg`, `equal-earth.svg` | Natural Earth | Public domain | https://www.naturalearthdata.com/, through `src/env/places/land.ts` | Drawn in two map projections, with labels |
| `content/courses/my-place/media/mountain-lake.webp` | Joseph Vigier (1853), The Metropolitan Museum of Art | CC0 1.0 | https://www.metmuseum.org/art/collection/search/289468 | Cropped to the photograph and made smaller |
| `content/courses/my-place/media/harbor.webp` | John Dillwyn Llewelyn (1853 to 1856), The Metropolitan Museum of Art | CC0 1.0 | https://www.metmuseum.org/art/collection/search/287971 | Cropped to the photograph and made smaller |
| `content/courses/places-and-people/media/`: `continents.svg`, `countries.svg`, `letters-countries.svg`, `letters-land.svg`, `letters-sea.svg`, `oceans.svg`, `three-scales.svg` | Natural Earth | Public domain | https://www.naturalearthdata.com/, through `src/env/places/land.ts` | World map with names, letters or numbers |
| `art/study/human-body.bin.gz`, `art/study/human-organs.bin.gz`, `content/models/media/human-body/`, `content/models/media/body-and-bones/`, `content/models/media/body-and-organs/` | BodyParts3D, © The Database Center for Life Science | CC BY 4.0. BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International | https://dbarchive.biosciencedbc.jp/en/bodyparts3d/ (version 4.0) | Chose the bones, most muscles, the skin, the hair and the eyes, joined them into groups and made them lighter. In human-body, added muscles of our own: the broad back muscle, the straight belly muscle and two for chewing. Changed the face, moved the skin out a little, left out the skin below the clothes, and added sportswear and colors. In body-and-organs, chose the organs and large vessels, made the liver one shape, and added lungs of our own |
| `art/study/woman-body.bin.gz`, `content/models/media/woman-body-and-bones/` | The Visible Human Project, US National Library of Medicine (CT scan of the Visible Human Female). Parts from BodyParts3D, © The Database Center for Life Science | The scan is in the public domain. Courtesy of the U.S. National Library of Medicine, which has not endorsed this model. It may not reflect the most current data available from the library. The parts from BodyParts3D: CC BY 4.0. BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International | https://www.nlm.nih.gov/research/visible/visible_human.html, https://dbarchive.biosciencedbc.jp/en/bodyparts3d/ (version 4.0) | Cut the bones, the rib cartilage and the outline of the body out of the scan, turned them into a standing pose, and made the outline smoother and slimmer. From BodyParts3D: the elbows, the upper teeth, the eyes and the start of an invented face, all fitted to her. Added arms, hands, hair, sportswear and colors of our own, and left out the skin below the clothes |
| `art/study/bending-arm.bin.gz`, `content/models/media/bending-arm/` | BodyParts3D, © The Database Center for Life Science | CC BY 4.0. BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International | https://dbarchive.biosciencedbc.jp/en/bodyparts3d/ (version 4.0) | Chose the bones, muscles and skin of the left arm, cut them off from the trunk along a plane, joined them into groups and made some lighter. The arm bends, so near the elbow the skin and the muscles change their shape. Added colors, arrows and a stand |
| `src/env/places/layer-data.ts`, cities | Natural Earth | Public domain | https://www.naturalearthdata.com/ (1:10m populated places) | Kept cities with a million people or more, with rounded coordinates and numbers and without names |
| `src/env/places/layer-data.ts`, plates | Peter Bird (2003), as GeoJSON by Hugo Ahlenius, Nordpil | ODC-By 1.0 | https://github.com/fraxen/tectonicplates, from https://doi.org/10.1029/2001GC000252 | Joined small plates to large ones, simplified and turned into SVG paths |
| `src/env/places/layer-data.ts`, climates | F. Rubel, K. Brugger, K. Haslinger and I. Auer (2017), in the package kgcpy 1.1.8 by CWRU SDLE Lab | BSD-3-Clause, notice below | https://github.com/cwru-sdle/kgcpy, from https://doi.org/10.1127/metz/2016/0816 | Reduced to five main climates in cells of 2 degrees |
| `docs/quality/state-alignment/crosswalk/` | Learning Commons, with the state education agencies as authors of the standards | CC BY 4.0. Knowledge Graph is provided by Learning Commons under the CC BY-4.0 license | https://docs.learningcommons.org/knowledge-graph/ (version 1.18.0) | Compared the standards and kept only codes, grades, counts and titles of documents |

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
