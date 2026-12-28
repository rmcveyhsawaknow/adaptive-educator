# Review of the study model Home router

- Verdict: passed
- Fingerprint: 67173f8fb884261b
- Reviewed: 2026-12-28
- Reviewer: an agent of the content thread that did not make the model

## Points

Tick a point only after checking it yourself. If one does not apply, tick it and say why.

- [x] The name and description of every part match its source. Some plain descriptions name no source: ports for cables, antenna wires, circuit board, status lights and foot
- [x] The text of every step matches its source, and the picture shows what the text says. In the complete view, the steps inside the case can be seen only through the slots
- [x] Every fact, number, setting and reading was checked. No source was found for two lines in `simplifies`: how real videos vary, and that each packet is through in a tiny part of a second
- [x] Every quote is on its page, word for word. Through a reader that answers from copies of the pages, so the raw pages were not seen. The address of the FCC page in the model did not open for the reviewer. Its quotes were found at https://www.fcc.gov/node/23725
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. With written descriptions of the parts, not with a picture side by side
- [x] Each part moves the right way, and in the right order. From still pictures and by working out the way of the packets over the whole cycle, not by watching it run
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier. Turned round only on low and high, at rest, complete and cut open

## Compared with

| Picture or drawing                                                                                                  | What was compared                                         |
| ------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| [Cloudflare, What is a router?](https://www.cloudflare.com/learning/network-layer/what-is-a-router)                 | Way of a packet, routing table, modem, passwords, updates |
| [Cloudflare, What is a network switch?](https://www.cloudflare.com/learning/network-layer/what-is-a-network-switch) | Switch chip and ports                                     |
| [SpeedTestHQ, What’s Inside a Router?](https://speedtesthq.com/guides/routers/whats-inside-a-router)                | Chips, memory, storage, cooling, adapter                  |
| [CISA, Module 5](https://www.cisa.gov/audiences/high-risk-communities/projectupskill/module5)                       | Encryption, passwords                                     |
| [FTC, How To Secure Your Home Wi-Fi Network](https://consumer.ftc.gov/articles/how-secure-your-home-wi-fi-network)  | Who can receive the signal, encryption                    |
| [FCC, Broadband Speed Guide](https://www.fcc.gov/node/23725)                                                        | Speed for an HD video                                     |

All six were compared as text.

## Found and fixed

| Place                     | What was wrong                                                                                                  | Level         | Fixed in                            |
| ------------------------- | --------------------------------------------------------------------------------------------------------------- | ------------- | ----------------------------------- |
| Step Out by cable         | In the complete view, only packets for the phone could be seen                                                  | Fix first     | Commit of the pull request for #310 |
| Packets                   | They passed in front of the cable and the port, through the wall of the case                                    | Fix first     | Commit of the pull request for #310 |
| Packets for the phone     | They went through the heat sink. After the first correction, they still touched its corner                      | Fix first     | Commit of the pull request for #310 |
| Circuit board             | No copper lines from the switch chip to the ports                                                               | Fix first     | Commit of the pull request for #310 |
| Ports                     | The wall of the case closed them                                                                                | Fix first     | Commit of the pull request for #310 |
| Cables                    | The plugs were almost outside their sockets                                                                     | Fix first     | Commit of the pull request for #310 |
| Status lights, cut open   | Four lights hung in the air                                                                                     | Fix first     | Commit of the pull request for #310 |
| What the model simplifies | It called the heat sink smaller, and after the first correction it said "upper half". It covers about a quarter | Stops release | Commit of the pull request for #310 |
| Setting for videos        | More videos made packets faster, and nothing said that this is not real. It is now in `simplifies`              | Fix first     | Commit of the pull request for #310 |
| Power                     | The text said that the voltage of the outlet enters the router                                                  | Stops release | Commit of the pull request for #310 |
| Sources                   | Radio waves had no source, and some quotes did not back the text                                                | Fix first     | Commit of the pull request for #310 |
| Radio waves               | One arc ran into the next antenna, and nothing said that real waves can’t be seen                               | Can wait      | Commit of the pull request for #310 |
| Words                     | Thousands of packets, passwords, updates, routing table, dust, ends of the cables                               | Can wait      | Commit of the pull request for #310 |
| Step Read the address     | The three packets stood in one spot                                                                             | Can wait      | Commit of the pull request for #310 |

## Not checked

- No person who knows the subject, such as a network technician or a computing teacher, has looked at it.
- The pages of the sources were read through a reader that answers from copies. The raw pages were not seen.
- It was not compared with a photo or a drawing of an open router.
- The reviewer saw still pictures and worked out the motion from the code. The running model, the close-ups, the keyboard and a screen reader were not tried.
- Known and left: thin seams show on the sides of the case.
- Known and left: on the low tier, the purple balls touch the corner of the heat sink by up to 1.6 mm for a moment. Fewer moments of the motion are stored there, so the balls cut the corner. On the medium and high tier they pass 0.5 mm beside it.

## Later changes

None yet.
