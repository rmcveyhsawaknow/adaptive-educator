# Review of the study model Block in a glass box

- Verdict: passed
- Fingerprint: 933f2bb22377df17
- Reviewed: 2026-12-29
- Reviewer: an agent that did not make the model, in [this session](https://claude.ai/code/session_012bX6k8iB71kLZe7xCD4uBD)

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source
- [x] The text of every step matches its source, and the picture shows what the text says. In the room, the top view of step 2 shows only after tilting the box, as the lesson says
- [x] Every fact, number, setting and reading was checked. There are no settings or readings
- [x] Every quote is on its page, word for word. Through a reader that answers from copies of the pages. The sentence “First angle is used in Europe” came back only as a paraphrase
- [x] Each part is in the right place and has the right shape, compared with a named description, not with a picture. The three views were also worked out from the shape of the block
- [x] Each part moves the right way, and in the right order. From still pictures and from the code, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier

## Compared with

| Picture or drawing                                                                                                                                                                                                                    | What was compared                                           |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| [McGill, Projections and Views](https://www.mcgill.ca/engineeringdesign/node/637)                                                                                                                                                     | Shared width, height and depth, third angle and first angle |
| [MIT OpenCourseWare, Drawing and Sketching](https://ocw.mit.edu/courses/2-007-design-and-manufacturing-i-spring-2009/pages/related-resources/drawing_and_sketching)                                                                   | Object that hangs in a glass box, unfolding                 |
| [BCcampus, Multiview Drawings](https://opentextbc.ca/autodesk/chapter/multiview-drawings/)                                                                                                                                            | Three standard views, unfolding, hidden lines               |
| [LibreTexts, Orthographic projections](https://eng.libretexts.org/Courses/Illinois_Institute_of_Technology/Introduction_to_Engineering_Drawing_and_Design/02%3A_Module_B_-_Orthographic_projections/2.02%3A_Orthographic_projections) | Which countries use which layout                            |

All were compared as text. The figures were not seen. The views were also worked out from the shape of the block.

## Found and fixed

| Place                                                | What was wrong                                                                                                                                 | Level     | Fixed in                                                                                                                                                                                                                    |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Lines of the top view                                | New after the first fixes: the ink is flat now, so at a low angle its solid lines break up and look dashed, most of all in the pictures for 2D | Fix first | Fingerprint b21c32d11249dce7                                                                                                                                                                                                |
| Lines, from behind                                   | New after the first fixes: from inside the box or behind the open sheet, the glass is empty. `simplifies` does not say so                      | Can wait  | Fingerprint b21c32d11249dce7                                                                                                                                                                                                |
| Step 2, in the room                                  | The eye is level with the top glass, so the top view cannot be seen at first                                                                   | Fix first | Fingerprint 879162bf24d7cd01, in the lesson, which says to drag the box. A start tilt is open, for the team of `src/env/`. By keyboard, Shift with the up arrow tilts it, and the lesson says so. There is no button for it |
| Block                                                | Two solids that touch: a false line on the front, a wall inside, a stripe in the red cut face                                                  | Fix first | Fingerprint 879162bf24d7cd01                                                                                                                                                                                                |
| Hole, cut open                                       | Its front half stood in the air                                                                                                                | Fix first | Fingerprint 879162bf24d7cd01                                                                                                                                                                                                |
| Lesson The box opens                                 | “Watch the glass box open”, but it was open already                                                                                            | Fix first | The lesson, checked with fingerprint 879162bf24d7cd01                                                                                                                                                                       |
| Drawn lines                                          | Their shadows lay on the wood like more edges                                                                                                  | Fix first | Fingerprint 879162bf24d7cd01                                                                                                                                                                                                |
| Start of the cycle                                   | The views shrank off the glass and through the block                                                                                           | Fix first | Fingerprint 879162bf24d7cd01                                                                                                                                                                                                |
| Dashes, on their way to step 4                       | They grew from the middle of the glass, in the wrong place                                                                                     | Fix first | Fingerprint 879162bf24d7cd01                                                                                                                                                                                                |
| Lines, high tier in the room                         | Lines of the right side view shone white                                                                                                       | Fix first | Fingerprint 879162bf24d7cd01                                                                                                                                                                                                |
| Sight lines, dashed lines, what the model simplifies | Did not say when and where the lines show, that the cut face is red, and that the box is seen at a slant                                       | Fix first | Fingerprint 879162bf24d7cd01                                                                                                                                                                                                |
| Sight lines, cut open                                | Some started in the air                                                                                                                        | Can wait  | Fingerprint 879162bf24d7cd01                                                                                                                                                                                                |
| Step 2, words                                        | “Now the same upward” was not plain                                                                                                            | Can wait  | Fingerprint 879162bf24d7cd01                                                                                                                                                                                                |

The first review was of fingerprint 34b3302036bd51a1. A fingerprint in the last column names the version in which the fix was checked. In the last round, only the lines, their corners, shadows, the view from behind and the tilt by keyboard were looked at closely again.

## Not checked

- No person who knows the subject, such as a drafter, an engineer or a teacher of technical drawing, has looked at it.
- The pages of the sources were read through a reader that answers from copies. The raw pages and their figures were not seen.
- The motion was judged from still pictures at 24 moments in each round on medium and from the code, not by watching it run.
- In the room it was seen in the lab, in 3D on all tiers, with medium and high forced on a software renderer. In 2D it was seen there before the first fixes. The scenes of the lessons and the task of the assessment were read, not played.
- Apart from the tilt, the keyboard was not tried, nor a screen reader or a real phone.
- Known and left: the dashed lines turn a little paler than the solid ones at some angles.
- Known and left: at step 1 the sight lines look short from the first angle.

## Later changes

- 2026-12-29, [#962](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/962), rechecked by the Quality team, not the author: only the tilt changed, so that the top glass can be seen better. The model was looked at in its lesson, in 3D, in the steps from the front, from above and from the right.
