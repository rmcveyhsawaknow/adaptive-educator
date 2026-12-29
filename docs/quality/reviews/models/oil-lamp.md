# Review of the study model Oil lamp

- Verdict: passed
- Fingerprint: e774a152791ba885
- Reviewed: 2026-12-29
- Reviewer: the [kindergarten to grade 2 review](https://claude.ai/code/session_012bX6k4rubvXbxfEUTfE23z) for the shape and the new hole sizes. All other points: an agent that did not make the model, in [this session](https://claude.ai/code/session_012bX6k8VMvA6ntSTzxPXAXb)

## Points

- [x] The name and description of every part match its source. The ring handle is backed by the Metropolitan Museum page
- [x] The text of every step matches its source, and the picture shows what the text says. No source says outright that a lamp must be filled again. It follows from the oil being used up
- [x] Every fact, number, setting and reading was checked. About 2,000 years, olive oil, a wick from a plant, molds
- [x] Every quote is on its page, word for word. All 5, through a reader that works from copies of the pages. The maker read the one from the Metropolitan Museum
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. Laid beside two photos of the Metropolitan Museum, see "Compared with"
- [x] Each part moves the right way, and in the right order. Worked out from the code at 11 moments: pour, soak, flame. The oil falls while the flame burns
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see. Read in the panel texts
- [x] All three views and every step were looked at on the low, medium and high tier. In still pictures. Turned round only at rest

## Compared with

The first and the last lamp were compared with their photos, the second one as text.

| Picture or drawing | What was compared |
| --- | --- |
| [Metropolitan Museum, 241631](https://www.metmuseum.org/art/collection/search/241631) | Photo: flat round body, small filling hole in the middle of the top, larger wick hole at the end, ring handle across from it. Text: base ring |
| [Metropolitan Museum, 241622](https://www.metmuseum.org/art/collection/search/241622) | Ring handle with a large oval hole |
| [Metropolitan Museum, 241626](https://www.metmuseum.org/art/collection/search/241626) | Photo: petals around the hole in the middle, a nozzle that sticks out, wick hole at its end. Text: size, 10 cm long. The model is about 11 cm |

## Found and fixed

"Before merging" means in the pull request that adds the model.

| Place | What was wrong | Level | Fixed in |
| --- | --- | --- | --- |
| Oil, cut view | The oil was not cut, although the words said so | Fix first | Before merging |
| Simplifications | They did not say that real oil runs into the front part | Fix first | Before merging |
| Part Clay lamp | The ring had no source. The maker added one after the reviewer looked | Fix first | Before merging |
| Step Less and less oil | It named a source that does not speak of the oil being used up | Can wait | Before merging |

## Not checked

The live movement in the app. No museum expert has looked at it.

## Later changes

2026-12-29, after the independent review of the course (#238): the hole on top is now smaller than the hole of the wick, as the Metropolitan Museum describes it, and the words say so ([#849](https://github.com/rmcveyhsawaknow/adaptive-educator/pull/849)). The new shape was looked at from the side, from above and cut open, and compared with the photos. The course was played with it in flat view and in 3D.

Can wait: on both real lamps the top is dished like a shallow bowl. The model has a slightly rounded top. This misleads nobody about how a lamp works.
