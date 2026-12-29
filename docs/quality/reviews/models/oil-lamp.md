# Review of the study model Oil lamp

- Verdict: changes needed
- Fingerprint: 11d3fec40a36fb97
- Reviewed: 2026-12-28
- Reviewer: an agent that did not make the model, in [this session](https://claude.ai/code/session_012bX6k8VMvA6ntSTzxPXAXb)

Only one point is open: the shape has not been compared with a photo or drawing. No other error is known.

## Points

- [x] The name and description of every part match its source. The ring handle is backed by the Metropolitan Museum page
- [x] The text of every step matches its source, and the picture shows what the text says. No source says outright that a lamp must be filled again. It follows from the oil being used up
- [x] Every fact, number, setting and reading was checked. About 2,000 years, olive oil, a wick from a plant, molds
- [x] Every quote is on its page, word for word. All 5, through a reader that works from copies of the pages. The maker read the one from the Metropolitan Museum
- [ ] Each part is in the right place and has the right shape, compared with a named picture or drawing. Not done. Only written descriptions were read
- [x] Each part moves the right way, and in the right order. Worked out from the code at 11 moments: pour, soak, flame. The oil falls while the flame burns
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see. Read in the panel texts
- [x] All three views and every step were looked at on the low, medium and high tier. In still pictures. Turned round only at rest

## Compared with

All were compared as text, not with a photo side by side.

| Picture or drawing | What was compared |
| --- | --- |
| [Metropolitan Museum, 241631](https://www.metmuseum.org/art/collection/search/241631) | Ring handle, small filling hole in the middle, large wick hole, base ring |
| [Metropolitan Museum, 241622](https://www.metmuseum.org/art/collection/search/241622) | Ring handle with a large oval hole |
| [Metropolitan Museum, 241626](https://www.metmuseum.org/art/collection/search/241626) | Petal rosette and size: 10 cm long. The model is about 11 cm |

## Found and fixed

"Before merging" means in the pull request that adds the model.

| Place | What was wrong | Level | Fixed in |
| --- | --- | --- | --- |
| Oil, cut view | The oil was not cut, although the words said so | Fix first | Before merging |
| Simplifications | They did not say that real oil runs into the front part | Fix first | Before merging |
| Part Clay lamp | The ring had no source. The maker added one after the reviewer looked | Fix first | Before merging |
| Step Less and less oil | It named a source that does not speak of the oil being used up | Can wait | Before merging |

## Not checked

A photo of a Roman lamp. The live movement in the app. No museum expert has looked at it.

## Later changes

2026-12-29, after the independent review of the course (#238): the hole on top is now smaller than the hole of the wick, as the Metropolitan Museum describes it, and the words say so. The model needs a new look, because its fingerprint changed.
