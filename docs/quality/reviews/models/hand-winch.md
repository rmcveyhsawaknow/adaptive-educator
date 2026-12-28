# Review of the study model Hand winch

- Verdict: passed
- Fingerprint: 0f158a667246c634
- Reviewed: 2026-12-28
- Reviewer: a separate agent in [this session](https://claude.ai/code/session_012bX6k8iB71kLZe7xCD4uBD). Not the maker

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source. The hook, the crate and the stand name none, see below
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked. There are no settings or readings
- [x] Every quote is on its page, word for word. Through a reader that works from copies of the pages
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. Compared with the written descriptions in the sources, not with a drawing side by side
- [x] Each part moves the right way, and in the right order. From the numbers and still pictures, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. In still pictures. Turned round only at rest, on the low and the high tier

## Compared with

| Picture or drawing                                                                              | What was compared                                                   |
| ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| [How does a hand winch work?](https://gebuwin.com/media/blogs/how-does-a-hand-winch-work-2/)    | Drum with rims, crank, direction of turning, brake                  |
| [Ratchet (device) Mechanism](https://www.firgelliauto.com/blogs/mechanisms/ratchet-device)      | Gentle and steep sides, how the pawl holds, the click               |
| [Crab Winch](https://www.firgelliauto.com/blogs/mechanisms/crab-winch)                          | Side frames, drum and gear that turn together, hand and rope radius |
| [Power Transmission](https://users.wpi.edu/~rbe1001book/Transmissions.html)                     | Speed against turning force                                         |
| [What are Gears?](https://education.vex.com/stemlabs/iq/stem-labs/mad-box/what-are-gears)       | Opposite directions                                                 |
| [Basics of Machine Safeguarding](https://obis.osha.gov/Publications/Mach_SafeGuard/chapt1.html) | What a cover is for                                                 |
| [Trailer Winch](https://www.mastercraft.com/knowledge-center/trailer-winch/)                    | What happens when the hand lets go while the pawl is lifted         |

## Found and fixed

| Place                       | What was wrong                                                                                               | Level      | Fixed in                |
| --------------------------- | ------------------------------------------------------------------------------------------------------------ | ---------- | ----------------------- |
| Pawl                        | Went up to 2.7 mm through a tooth of the ratchet wheel                                                       | Must fix   | The first version, #314 |
| Pin of the pawl             | Went through the teeth of the large gear. Now 3.8 mm clear                                                   | Must fix   | The first version, #314 |
| Step 5                      | Did not say what happens when the hand lets go, and its source did not cover it                              | Must fix   | The first version, #314 |
| Crank                       | Passed 1 mm through the lever of the pawl. Now 5 mm in front of it                                           | Should fix | The first version, #314 |
| Cover                       | Was open at the back, so the gear could be touched. The front plate closes it now                            | Should fix | The first version, #314 |
| Steps 3 to 5                | The hook, and in step 5 the rope, were faded, so the crate hung on nothing                                   | Should fix | The first version, #314 |
| Step 2                      | The crank arm covered the place where the teeth meet                                                         | Should fix | The first version, #314 |
| Step 3                      | The large gear hid the drum and the rope on it                                                               | Should fix | The first version, #314 |
| `simplifies`                | Did not name the simple pawl and rope or the floating pin, and did not say to lift nothing with such a winch | Should fix | The first version, #314 |
| Pawl, shaft and second fact | Words that were hard to follow, and a shaft without a source                                                 | Can wait   | The first version, #314 |
| Hook, crate and stand       | They name no source. The clip on a real hook is a safety fact and should have one                            | Can wait   | Open                    |
| Step 5                      | The crank arm still covers the end of the lever, seen from the front                                         | Can wait   | Open                    |
| Crate                       | Close up, the wood looks like cracked mud. This is the shared surface                                        | Can wait   | Open                    |

## Not checked

- No person who knows winches or lifting has looked at it.
- The sentences about lowering a load, in step 5 and in `simplifies`, need the owner's sign-off before the course is published.
- The running motion, a screen reader and a real phone.
- The labels, except that of the pawl. The lab was tried in 3D and 2D with the version before the fixes.

## Later changes

None.
