# Review of the study model address-globe

- Verdict: passed
- Fingerprint: eb98664d0e79b7a0
- Reviewed: 2026-12-29
- Reviewer: Second agent, not the maker (Claude Opus 5.6)

## Points

- [x] The name and description of every part match its source
- [x] The text of every step matches its source, and the picture shows what the text says
- [x] Every fact, number, setting and reading was checked
- [x] Every quote is on its page, word for word
- [x] Each part is in the right place and has the right shape, compared with a named picture or drawing. These were the Natural Earth outlines and known coordinates. No outside map was opened as a picture, see "Not checked"
- [x] Each part moves the right way, and in the right order
- [x] Every difference that could mislead is listed in `simplifies`
- [x] The words of each view and part say what a person would see
- [x] All three views and every step were looked at on the low, medium and high tier, and the closed globe turned round

## Compared with

| Picture or drawing                                                | What was compared                                                                                                           |
| ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Natural Earth 1:110m land, as kept in src/env/places/land.ts      | Outlines of land and of the Caspian Sea, on each tier. It is also the source of the model                                   |
| Known coordinates of 21 places on land and 15 at sea (no picture) | Land or water at each point in the first review. After the fixes, 13 points were tested, among them all that had been wrong |

## Found and fixed

| Place                            | What was wrong                                                                                                     | Level     | Fixed in          |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------ | --------- | ----------------- |
| Land, all tiers                  | The Caspian Sea was drawn as land, right beside the pin                                                            | Fix first | this pull request |
| Land, low tier                   | Great Britain, New Zealand and other large islands were missing                                                    | Fix first | this pull request |
| Lesson step inside-the-globe     | Called 40° N "far in the north"                                                                                    | Fix first | this pull request |
| Lab step east-degrees            | The flat slices could hardly be counted in the flat view, and the hint did not help there                          | Fix first | this pull request |
| Lab goal                         | Did not say that the ring and the line go through Baku                                                             | Can wait  | this pull request |
| Cutaway                          | The cut edge had the color of the two zero lines                                                                   | Can wait  | this pull request |
| Steps count-north and count-east | The slices are hidden in the complete view; the text now says to cut the globe open, or that they lie in the globe | Can wait  | this pull request |
| `simplifies`                     | Lakes, uncut rings and slices, and the size of the pin and lines were not named                                    | Can wait  | this pull request |
| Lesson read-a-place, step people | The source does not speak of cooler grasslands                                                                     | Can wait  | this pull request |

## Not checked

- No outside map was opened as a picture. The coasts were checked by coordinates and by eye.
- No test in the project covers the Caspian Sea. The reviewer checked it by hand.
- Sources were read as stored copies through a page reader, not in a browser.
- The movement between steps was checked in the code and at the steps, not watched as a film.
- The assessment task was read, not played.
- Sound, screen readers, touch, phones and real graphics cards.

Known and left as they are. Both can wait:

- On the low tier, some thin gray lines sink into the land.
- A wrong part in a "find" step gives no feedback. That is a fault of the app, not of this model.

## Later changes

None yet.
