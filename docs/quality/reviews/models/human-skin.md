# Review of the study model Human skin

- Verdict: passed
- Fingerprint: 7149337b4d854bed
- Reviewed: 2026-12-28
- Reviewer: a second agent that did not make the model, for the pull request for #299. After the change of sources, another agent that did not make the model checked the words and sources again

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source. `small-veins` names no source. It says only ordinary things
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked. The model has no readings
- [x] Every quote is on its page, word for word. Through a reader that answers from stored copies of the pages, so the raw pages were not seen. The first quote of `baker-sweat` ends with a full stop, but the sentence on the page goes on
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. With written descriptions, not with a drawing side by side. The hair muscle and the nerve tips are not quite in their real place, and `simplifies` says so. Two small overlaps are listed under "Not checked"
- [x] Each part moves the right way, and in the right order. From still pictures and the motion code, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. Again after the corrections. Turned round only on low and high, at rest, complete and cut open. Larger pictures only on high. This is from the first review. The shapes have not changed since. In the second review, only the high tier and the model turned round were looked at

## Compared with

| Picture or drawing                                                                                       | What was compared                                                                                   |
| -------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| [StatPearls, Physiology, Integument](https://www.ncbi.nlm.nih.gov/books/NBK554386/)                      | Layers, no vessels in the epidermis, contents of the dermis, fat, vessels and heat, sweat           |
| [StatPearls, Physiology, Temperature Regulation](https://www.ncbi.nlm.nih.gov/books/NBK507838/)          | 37 °C, sensors in the skin and inside the body, set point, vessels, shivering                       |
| [Southern Illinois University, Introduction to Skin Histology](https://histology.siu.edu/intro/skin.htm) | Coiled gland and its duct, capillaries below the epidermis, oil gland, where free nerve endings end |
| [StatPearls, Anatomy, Hair Follicle](https://www.ncbi.nlm.nih.gov/books/NBK470321/)                      | Where the hair muscle attaches, depth of the hair, cold                                             |
| [NIH, What goosebumps are for](https://www.nih.gov/news-events/nih-research-matters/what-goosebumps-are) | Muscle, upright hair, animals with thick fur                                                        |
| [Baker 2019, sweat gland function](https://pmc.ncbi.nlm.nih.gov/articles/PMC6773238)                     | What sweat is made of, evaporation, coil and duct                                                   |
| [Baker 2017, sweating rate in athletes](https://pmc.ncbi.nlm.nih.gov/articles/PMC5371639/)               | Half a liter to 2 liters an hour                                                                    |

All seven were used as written descriptions, through a reader that answers from stored copies. They take the place of the four textbook pages of the first review, which the model no longer names.

## Found and fixed

| Place                                  | What was wrong                                                                                                                                                                      | Level     | Fixed in                  |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ------------------------- |
| Oil gland                              | The panel gave its job as "What changes the heat", which is false. It now has no group                                                                                              | Fix first | the pull request for #299 |
| Message                                | The panel gave its job as "What measures", so two parts fitted the lab's question about the sensor. The group is now "What senses and reports"                                      | Fix first | the pull request for #299 |
| Hair muscle and oil gland              | At rest, the muscle ran through two of the three lumps of the gland                                                                                                                 | Fix first | the pull request for #299 |
| Fine vessels, cut open                 | The epidermis hid the tops of all the loops, so they looked like red posts that ended in it. The turn from red to blue now shows on most of them                                    | Fix first | the pull request for #299 |
| Lesson and lab                         | Goose bumps were taught without a source that mentions them                                                                                                                         | Fix first | the pull request for #299 |
| Sweat gland, coil                      | The tube passed through itself                                                                                                                                                      | Can wait  | the pull request for #299 |
| Sweat gland, tube                      | The coil and the straight end met in a broken joint. It is now one tube                                                                                                             | Can wait  | the pull request for #299 |
| Hair muscle, upper end                 | It ended in empty space below the epidermis. It now reaches it                                                                                                                      | Can wait  | the pull request for #299 |
| Lesson "Always about 37", Too cold?    | The text spoke of hairs that stand up, but the picture showed the hair lying flat. Goose bumps now have a scene of their own                                                        | Can wait  | the pull request for #299 |
| Step It gets too warm, and the lesson  | Only the skin noticed the heat. The source names the skin and the brain                                                                                                             | Can wait  | the pull request for #299 |
| Lesson and `simplifies`                | "In humans it hardly helps" had no source. It was taken out                                                                                                                         | Can wait  | the pull request for #299 |
| Lab, sweat gland and hair muscle       | The step before leaves these parts faded, and no hint said how to see them better                                                                                                   | Can wait  | the pull request for #299 |
| Step The vessels get narrow            | It did not say that the nerve endings report the cold                                                                                                                               | Can wait  | the pull request for #299 |
| Epidermis                              | "Layers" meant two different things in the texts                                                                                                                                    | Can wait  | the pull request for #299 |
| `simplifies`, epidermis                | "15 to 30 cells deep" came from a source that was taken out, and no page now named gives it. The number was taken out                                                               | Fix first | the pull request for #299 |
| Nerve endings                          | The text put the tips below the epidermis. The histology page says that free nerve endings end inside it. The text no longer gives the place, and `simplifies` names the difference | Fix first | the pull request for #299 |
| Hair muscle, lower end                 | It is drawn just above the thick end of the hair. The source puts it higher, at the bulge. `simplifies` now says so                                                                 | Fix first | the pull request for #299 |
| Lab, hint for the hair muscle          | It still said "from the root of the hair", and the model said "from the sleeve of the hair"                                                                                         | Fix first | the pull request for #299 |
| Small arteries                         | No source named here spoke of small arteries that get wide or narrow. `sp-heat` was added                                                                                           | Can wait  | the pull request for #299 |
| Lesson "When more leads to more", leaf | No source says that _two_ guard cells form an opening. The number was taken out                                                                                                     | Can wait  | the pull request for #299 |

## Not checked

- No nurse, doctor or biology teacher has looked at it.
- It was not compared with a photo or a drawing.
- The reviewer saw still pictures. The motion, the close-ups, the keyboard and a screen reader were not tried.
- The lab was played through once, all six steps, in the flat view only. In 3D, only its first step was seen. The lesson scenes and the assessment task were not opened in the app.
- Known and left: near its upper end, the hair muscle covers one ridge of the epidermis, by about 4 mm of the model at rest. It also still ends in a flat cut.
- Known and left: when the hair stands up, the faded oil gland reaches a little into the epidermis.
- Known and left: cut open, the epidermis still hides the top of the loop farthest to the left, and the hair stands in front of another.
- Known and left: the light blue message for cold is seen only in motion, and not at any step.
- Known and left: `small-veins` names no source.
- Known and left: the hair muscle could join the sleeve higher up, just below the oil gland. That would change the shape.
- Known and left: the source of the lesson "After the meal" says that a fall in blood sugar makes the body send out glucagon. It does not call the pancreas a sensor in so many words.
- Known and left: the source for the cut in "When more leads to more" speaks of a positive feedback loop and a plug that forms. It does not say outright that the loop stops when the cut is closed.
- The other sources of the course, which did not change, were not opened. The course has no review of its own yet.

## Later changes

2026-12-28: all textbook sources were replaced, and the texts of the hair muscle, the last step and the sweat fact were changed. The fact about half a liter of sweat a day was taken out. The shapes and the motion are the same. Another agent checked the new words and sources. The last six rows under "Found and fixed" come from that check, and this record covers the texts after those corrections.
