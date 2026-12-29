# Review of the study model Factory sewing machine

- Verdict: passed
- Fingerprint: 595b7ce739f39ad6
- Reviewed: 2026-12-29
- Reviewer: An agent of session https://claude.ai/code/session_012bX6k8iB71kLZe7xCD4uBD that did not make the model

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source. Wheel, shafts, presser foot, plate, arm, bed and board have no source, because their texts describe this model
- [x] The text of every step matches its source, and the picture shows what the text says. In the transparent and cutaway views. The complete view hides what happens below the plate. In `catch`, the point of the hook is hard to make out in the main picture
- [x] Every fact, number, setting and reading was checked. The model has no settings or readings
- [x] Every quote is on its page, word for word. As reported by a reader that used stored copies, so the raw pages were not seen. For the patent, one reading gave the quote word for word and a second only confirmed its meaning
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. With descriptions in words only. No drawing was seen
- [x] Each part moves the right way, and in the right order. From the code, the test, a calculation with the shapes at 101 moments of the cycle and still pictures, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. In still pictures. Low and high enlarged at the hook and the head, medium only as an overview

## Compared with

All were compared as text.

| Picture or drawing                                                                                         | What was compared                                                                          |
| ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| [Explain that Stuff, Sewing machines](https://explainthatstuff.com/sewingmachines.html)                    | Needle, loop, hook, bobbin thread, feed dog, presser foot, lock stitch                     |
| [US patent 785,168](https://patents.google.com/patent/US785168), Singer, 1905                              | Two turns of the hook for each stitch. That machine has gears, not a belt                  |
| [Cooper, The Invention of the Sewing Machine](https://gutenberg.org/files/32677/32677-h/32677-h.htm), 1968 | What a take-up does (said of Hunt's machine), and that a turning hook opens the loop wider |

## Found and fixed

All fixes are in the commit "Correct the sewing machine model after its review".

| Place               | What was wrong                                                                                                                               | Level      | Fixed in                                                                                                               |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------- |
| Loop                | Its two sides did not meet at the hook, and the back one ran through the ring, the red thread and the bobbin                                 | Must fix   | Closed loop that runs before and behind the bobbin. The ring was made thinner, with a joint to its disc, to leave room |
| Belt                | It came out through both sides of the arm                                                                                                    | Must fix   | Smaller wheels, still 1 to 2                                                                                           |
| Upper thread        | It ran through the closed front of the head                                                                                                  | Must fix   | A guide below the head                                                                                                 |
| Feed dog            | The teeth went through both layers of cloth                                                                                                  | Must fix   | They press into the lower layer only. Tested                                                                           |
| Fact on the fire    | The cited page did not say what was sewn, or that most of the dead were young women                                                          | Must fix   | New text, second source                                                                                                |
| Step `tight`        | The loop was already gone, and the low tier showed a stray bit of thread                                                                     | Should fix | Moved to 0.77                                                                                                          |
| Stitches            | The two threads never met                                                                                                                    | Should fix | They meet in each hole                                                                                                 |
| Take-up lever       | It went through solid iron, and had no source                                                                                                | Should fix | A dark slot and a source                                                                                               |
| Step `catch`        | Only a plain disc showed                                                                                                                     | Should fix | The bobbin shows too, and a close-up was added                                                                         |
| Hook, `simplifies`  | Not said: two turns for each stitch, parts left out, other kinds of machine, length of the thread                                            | Should fix | New texts and a source                                                                                                 |
| Loop, small touches | It grazes the edge of the needle hole (0.48 to 0.59 and 0.73 to 0.77), the joint of the hook (0.74 to 0.75) and a bar of the feed dog (0.77) | Note       | Not changed                                                                                                            |
| Red thread          | Its upper end lies in the needle while the needle is in the hole                                                                             | Note       | Not changed                                                                                                            |
| Belt                | It passes through the top of the bed, inside the column                                                                                      | Note       | Not changed                                                                                                            |

## Not checked

- No person who knows the subject has looked, such as someone who repairs sewing machines or a historian
- The shapes against a drawing or a real machine
- The raw pages. They were read through a tool that summarizes stored copies, and the last sixth of Cooper's text was not read
- That many machines had a shuttle in place of the hook. This is from the reviewer's own knowledge
- The new close-ups, which the still pictures do not show
- The motion as it runs, the model in the app, its labels and picking, the frame rate on a real device, the keyboard path and a screen reader
- The course that will use the model

## Later changes
