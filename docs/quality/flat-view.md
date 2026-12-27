# Flat view

Flat view is the 2D mode. It shows a drawing of the place, a card for each thing, a description in words and the action list. A learner can do everything in it that they can do in 3D, and a device without WebGL never downloads three.js.

## When it is used

| Reason | What happens |
| --- | --- |
| The learner chose it (`flatView` in their preferences) | It stays on until they change it |
| The device has no WebGL2 | Flat view from the start. Hide the switch, because `state.can3D` is false |
| The 3D scene did not load | Flat view for this place. The next place tries 3D again |
| The graphics context was lost for four seconds | Flat view at the same point in the work. The learner can go back to 3D once the browser recovers |

The page says why, except when the learner chose it.

## How to use it

`EnvironmentGuide` (`src/env/registry.ts`) takes the learner to a place, and `PlaceView` (`src/env/place-view.ts`) decides how to show it.

```ts
const view = new PlaceView(
  { view: sceneBox, canvas, overlay, panel },
  { flat: preferences.flatView, onChange: ({ flat, can3D }) => updateSwitch(flat !== null, can3D) },
)
const guide = new EnvironmentGuide(view, () => preferences)
await guide.enter({ course })
await view.setFlat(true) // the switch in the scene and in settings
view.pause() // while a screen without a scene is open, then view.resume()
```

`sceneBox` must be positioned, and holds the canvas and the overlay. Save the learner's choice only when they press the switch, not when `onChange` reports another reason.

## Rules for rooms and labs

- Put everything that can be done in the room's `World`. The scene only draws it. Something that exists only in the scene is missing from flat view.
- Do not import three.js in a `*.world.ts` file.
- Give each thing a short `name` and an `about` that says what a person would see: color, markings, wear, a reading on a dial. For many learners it is the only description there is.
- If a lesson depends on something visible in the scene, say it in words too.

## Checks

`browser/flat-view.spec.ts` completes a task in flat view with the keyboard, switches in the middle of one, and tests each reason above. It also runs the automatic WCAG 2.2 AA checks.

Those checks do not replace a person using a screen reader. The pass with NVDA or VoiceOver on one lesson, one lab and one assessment is still to do in issue #42, once those exist.
