# Review of the study model Ticket machine

- Verdict: passed
- Fingerprint: 6ea2020a1e355cc5
- Reviewed: 2026-12-28
- Reviewer: an agent started by the content thread for #283, which did not make the model

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source. Some plain descriptions name no source: screen, coin slot, coin, ticket, pocket, wires, signs of light, cabinet and frame. That a worker empties the coin box is not said on the VenTek page. It tells only of a vault that is reset at a cash-processing center
- [x] The text of every step matches its source, and the picture shows what the text says. In the complete view, the steps inside the case can’t be seen. The source for the coin check says “electromagnets”. The two rings are the model’s own, and `simplifies` says so
- [x] Every fact, number, setting and reading was checked. There are no settings or readings. No source was found for the height of a real machine, five feet, or for the other lines in `simplifies` about real machines
- [x] Every quote is on its page, word for word. Through a reader that answers from the pages, so the raw pages were not seen
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. With written descriptions of the parts, not with a picture side by side. The layout is the model’s own design, and `simplifies` says so
- [x] Each part moves the right way, and in the right order. From still pictures at the steps and at moments between them, and from the code, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. Turned round only on low and high, at rest, complete and cut open

## Compared with

| Picture or drawing                                                                                                                                                               | What was compared                                                        |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| [VenTek Transit, Products](https://ventek-transit.com/products.htm)                                                                                                              | Coin validator, coin vault, printers, speakers, card payment, controller |
| [DigiKey, How Thermal Printers Work](https://www.digikey.com/es/maker/tutorials/2022/how-thermal-printers-work-low-maintenance-printing-without-ink-or-toner)                    | Paper, roller, heaters, fading                                           |
| [Gizmodo, How Do Vending Machines Tell the Difference Between Fake Coins and Real Ones?](https://gizmodo.com/how-do-vending-machines-tell-the-difference-between-fak-1766392922) | Check of the size and metal of a coin                                    |
| [2010 ADA Standards, Section 707](https://www.corada.com/documents/2010ADAStandards/707)                                                                                         | Speech, keys that can be felt, sign with raised dots                     |
| [US Access Board, Self Contained, Closed Products](https://www.access-board.gov/ict/guide/sccp.html)                                                                             | Headphones, keys that can be felt                                        |
| [US Access Board, Operable Parts](https://www.access-board.gov/ada/guides/chapter-3-operable-parts/)                                                                             | Heights from 15 to 48 inches, use with one hand                          |

All six were compared as text.

## Found and fixed

| Place                    | What was wrong                                                                                                                                     | Level         | Fixed in                            |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- | ----------------------------------- |
| Step Print with heat     | The finished print was on the paper before it reached the heaters. At the moment of the step, nothing was being printed                            | Stops release | Commit of the pull request for #283 |
| Rubber roller            | It turned against the way of the paper                                                                                                             | Stops release | Commit of the pull request for #283 |
| Quote about the speakers | It ended with a period, but the sentence on the page goes on                                                                                       | Stops release | Commit of the pull request for #283 |
| Words of the views       | “The front door of the front door and cabinet is cut away.” The complete view did not name the screen, keys and slots, which are seen from outside | Fix first     | Commit of the pull request for #283 |
| Check of the coin        | Nothing said that the rings stand for electromagnets, or that the yellow bar only marks the check                                                  | Can wait      | Commit of the pull request for #283 |
| Coin                     | It stayed on its edge on top of the other coins                                                                                                    | Can wait      | Commit of the pull request for #283 |
| Words                    | A fact with 30 words in one sentence, a knife “behind” the roller, and who takes out the coin box and when                                         | Can wait      | Commit of the pull request for #283 |

## Not checked

- No person who knows the subject has looked at it, such as someone who repairs ticket machines, or a blind person who uses them.
- The pages of the sources were read through a reader that answers from them. The raw pages were not seen, and the last part of the DigiKey page was not read. That a knife cuts the ticket off was not found in the part that was read.
- It was not compared with a photo or a drawing of an open ticket machine.
- The letters in raised dots on the sign were not checked by a person who reads braille. At this size they only stand for such a sign.
- The reviewer saw still pictures and worked out the direction of the roller from the code. The running motion and a screen reader were not tried.
- In the course, the lab was finished by its actions in 3D and in flat view, and the task in flat view. The task was not done in 3D.
- After the last change, to words and layers only, the pictures were compared with the ones before. They are the same. The lab was then done again only in flat view.

## Later changes

None yet.
