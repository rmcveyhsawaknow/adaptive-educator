# Review of the study model Circuit breaker

- Verdict: passed
- Fingerprint: 37073594a36b1211
- Reviewed: 2026-12-28
- Reviewer: a second agent that did not make the model, for the pull request #REPLACE-PR

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source. `case`, `clip`, `screw`, `wire` and `current` name no source. Two points follow from the sources but are not said there: that the bar stays live when one breaker is off, and which metal of the strip grows more
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked. The 10 thousandths of a second are read from a maker's curve on the page of DigiKey. The seconds and the hour are on the page of The Engineering Mindset
- [x] Every quote is on its page, word for word. Through a reader that answers partly from copies of the pages, so the raw pages were not seen
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. With the written descriptions in the sources and by working out the shapes, not with a drawing side by side
- [x] Each part moves the right way, and in the right order. From still pictures, the code and the tests of the motion, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. Turned round on low and high, complete and cut open at rest, and on high also transparent from four sides

## Compared with

| Picture or drawing                                                                                                                                                        | What was compared                                                                                |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| [DigiKey TechForum, What’s Inside a Circuit Breaker?](https://forum.digikey.com/t/what-s-inside-a-circuit-breaker-an-introduction-to-the-thermal-and-magnetic-trip/52200) | Strip and latch, coil and plunger, spring, arc plates, and that heat is slow and the magnet fast |
| [The Engineering Mindset, Circuit Breakers (MCBs)](https://theengineeringmindset.com/circuit-breakers-mcbs)                                                               | Way of the current, flexible lead, strip, coil, arc plates, what a breaker protects              |
| [Southern California Edison, Reset Circuit Breakers](https://www.sce.com/customer-service-center/help-center/outages/general/reset-circuit-breakers)                      | Handle in the middle after a trip, then all the way to off and back to on                        |

All three were compared as text.

## Found and fixed

| Place                             | What was wrong                                                                       | Level         | Fixed in    |
| --------------------------------- | ------------------------------------------------------------------------------------ | ------------- | ----------- |
| `strip`                           | The metals were on the wrong sides, so the strip bent toward the one that grows more | Stops release | #REPLACE-PR |
| `plunger`                         | A loose piece of steel floated beside the coil                                       | Stops release | #REPLACE-PR |
| Fact about the times              | It spoke of a test that nobody made, and of minutes that its source does not name    | Stops release | #REPLACE-PR |
| Fact about shocks                 | Its source did not say that a breaker does not protect people                        | Fix first     | #REPLACE-PR |
| `panel-bar`                       | It said more than its source about when the bar is live                              | Fix first     | #REPLACE-PR |
| Steps `warm`, `open` and `magnet` | The fixed contact was faded, although the steps are about the contacts               | Fix first     | #REPLACE-PR |

## Not checked

- No electrician has looked at it.
- It was not compared with a photo, a drawing or a real breaker side by side.
- The reviewer saw still pictures. The motion, the labels, the keyboard and a screen reader were not tried.
- In the room, only the view cut open was seen, at rest and at the step `open`. At rest was before the last change.
- Known and left: `simplifies` says that some breakers notice a loose wire. They notice arcs, and not every loose wire makes one that they find.

## Later changes
