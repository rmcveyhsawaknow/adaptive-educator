# Review of the study model Milling machine

- Verdict: passed
- Fingerprint: 60f8f1a9cdbf2b5a
- Reviewed: 2026-12-29
- Reviewer: a separate agent, #1224. Not the maker

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source. Some plain descriptions name no source: head, motor housing, coils, work, table screw, saddle, saddle screw, knee screw and nuts
- [x] The text of every step matches its source, and the picture shows what the text says. Chapter 9.3 names a screw for the knee, and only "a screw mechanism" for the table and the saddle. It does not say where the nuts of those two sit
- [x] Every fact, number, setting and reading was checked. 600 and 900 turns with 4 edges and 0.002 inch give 4.8 and 7.2 inches a minute
- [x] Every quote is on its page, word for word. Through a tool that answers from the pages, so the raw pages were not seen. The one from Toronto is broken by a line end there
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. The owner was shown pictures of the model, whole and cut open, with links to the pictures named below, and answered on 2026-12-29 that they match. The agents compared written descriptions only.
- [x] Each part moves the right way, and in the right order. From still pictures, the code and its test, not by watching it run. The threads are right-handed now and follow their nuts
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see. The ring with fine lines is named as something that real wheels have, and `simplifies` says that it is left out
- [x] All three views and every step were looked at on the low, medium and high tier. Turned round only on low and high, at rest, complete and cut open

## Compared with

| Picture or drawing                                                                                                                                | What was compared                                                                                                                                       |
| ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Introduction to Machining: Figure 9.11, a machine with labels](https://openwa.pressbooks.pub/intromachining1/chapter/wa9-3/), by the owner       | Shape and place of the parts                                                                                                                            |
| [Introduction to Machining, 9.3 Machine Components](https://openwa.pressbooks.pub/intromachining1/chapter/wa9-3/), the text around figure 9.11    | Order of base, column, knee, saddle, table, ram and head. What each one rides on, which way it moves, and the screw of the knee that stands on the base |
| [Module 2: The Mill](https://www.mie.utoronto.ca/wp-content/uploads/2016/10/MODULE-2-The-Mill.pdf), the list of parts for figures 1.2.1 and 1.2.2 | Column and knee, table, spindle and quill, motor                                                                                                        |

Both were compared as text. The figures themselves were not seen.

## Found and fixed

| Place                                                                 | What was wrong                                                                                                                                                           | Level     | Fixed in              |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------- | --------------------- |
| Table screw, saddle screw and knee screw                              | The thread is left-handed, but the screw turns and moves like a right-handed one. After a quarter of a pitch, the thread is half a turn away from where the nut holds it | Fix first | the same pull request |
| Hand wheels                                                           | "A ring with fine lines on it shows how far." No such ring is drawn                                                                                                      | Fix first | the same pull request |
| Sources of the steps left-right, front-back and up, and of the wheels | The Toronto page does not describe the saddle, hand wheels, or screws and nuts that move the table. Chapter 9.3 of Introduction to Machining does for most of it         | Fix first | the same pull request |
| Cutter                                                                | Its edges wind the left-handed way, and it turns clockwise seen from above. The common end mill winds the right-handed way and lifts the chips out                       | Can wait  | the same pull request |
| What the model simplifies                                             | It does not say that the quill, its lever and the tilting head do not move here                                                                                          | Can wait  | the same pull request |
| What the model simplifies, speed of the cutter                        | "More than ten times in a second" is not so at 600 turns a minute, the lowest setting. That is exactly ten                                                               | Can wait  | the same pull request |
| Spindle                                                               | "It turns the tool, and does nothing else" can be read as if the tool never goes down. The quill can carry it down                                                       | Can wait  | the same pull request |
| Step "Up"                                                             | The work is bright and the vise and table are faded, so the work seems to float                                                                                          | Can wait  | the same pull request |

## Not checked

- No machinist has looked at it, and no other person who knows the subject.
- No agent has seen the picture, and nobody compared a maker's manual. The comparison with the picture is the owner's alone.
- The pages of the sources were read through a tool that answers from them. The raw pages were not seen.
- The reviewer saw still pictures and worked out the motion from the code. The running model, the labels and a screen reader were not tried.
- Known and left: no source backs the place of the nuts of the table and the saddle, or the way the edges of the cutter wind.
- The lab and the task of the course were not played by the reviewer.

## Later changes

- 2026-12-29: the point about a named picture was opened again on the word of the quality team. The model did not change.
- 2026-12-29: the owner answered "Matches" in the photo check of this fingerprint. The model did not change.
