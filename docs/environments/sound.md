# Sound, voice and captions

Everything can be done without hearing anything. Sound is off until a learner turns it on, and a browser plays nothing before the first touch.

## Voice

Lessons, labs and assessments use `Narrator` (`src/app/narrator.ts`). Setup reads its few sentences itself. It plays the recording when the content has one, and otherwise reads the words with a voice that is on the device. `playByItself` is for reading that nobody asked for just now, such as the next step of a lesson with narration on. It stays silent when nobody has touched the page yet. The learner can then press Read aloud.

## Captions

While something is read, its sentence is shown at the bottom of the room, or at the bottom of a page without one. Learners can turn captions off in the settings.

- Many voices say where they are in the text, and the caption follows them.
- For a voice that does not, the caption follows the clock, at 14 letters a second at normal speed. It can be a little early or late.
- For a recording, the caption follows how far it has played. Write the transcript word for word. When the recording says less than the screen does, pass what it says as `recorded`.
- Sounds that tell a learner something, such as a saw, are named, for example "[Sawing]".

Captions are hidden from screen readers, because the page has all the words.

## Rooms

Each room has a quiet background sound, and what a learner does has a sound of its own. All of it is made on the device from noise and tones in `src/env/sound/recipes.ts`. There are no sound files, so nothing is downloaded and nothing needs a license.

- The switch is in the corner of the room. The settings have four levels: off, quiet, normal and loud.
- The room gets quieter while something is read aloud and during an assessment. Birds, pages and steps that come by themselves stay out then.
- It stops when the page is hidden, on screens without a room, and where the room is only a picture, such as the home screen.

The string of the string box is plucked shortly after a setting has changed, at its own pitch, and the caption names it.

To give a tool a sound, add it to `TOOLS`. A new room needs an entry in `AMBIENCE`. `browser/sound.spec.ts` measures how loud every sound is.
