# Design system

The shared look and controls of every screen. It covers issue #9. The journey and wireframes are in [flows.md](flows.md), and 3D scenes are in [art-direction.md](art-direction.md).

See it all on one page: run `npm run dev` and open `/#kit`. Change the age band, theme and comfort settings there to see each part adapt.

![The component kit on a phone: light, K-2, dark, and dark with high contrast](images/kit.png)

## Using it

Each HTML page links `src/ui/ui.css`, so it is styled before any script runs. Screens import from `src/ui`:

```ts
import { applyLook, button, choices, note, openDialog } from '../ui'

applyLook({ band: '3-5', theme: 'auto' })
screen.append(
  note('good', 'Right. There is only one path.'),
  button('Next', { kind: 'main', onPress: next }),
)
```

Every function returns a normal HTML element, except `textField` and `hud`, which return an object with the element and a few methods. Text is always added as text, so course content can never inject markup.

`applyLook` sets the band, theme, contrast and motion for the page. Anything left on `auto` follows the device, including when the device setting changes.

## Tokens

They are in `src/ui/tokens.css`. **Never write a color, a font size or a duration in a screen.**

| Group      | Tokens                                                                                    |
| ---------- | ----------------------------------------------------------------------------------------- |
| Surfaces   | `ground` behind everything, `surface` for cards and panels, `sunken` for tracks and wells |
| Text       | `ink`, `ink-soft`                                                                         |
| Lines      | `edge` for things you can press, `hairline` for quiet dividers                            |
| Action     | `primary`, `on-primary`, `focus`                                                          |
| Chosen     | `chosen`, `chosen-edge`                                                                   |
| Messages   | `note`, `good`, `stop`, each with an `-edge`                                              |
| Plan items | `core`, `stretch`, `try`                                                                  |
| Type       | `text-small`, `text`, `text-large`, `title`, `display`, `measure`                         |
| Space      | `gap-small`, `gap`, `gap-large`, `target`, `radius`                                       |
| Motion     | `quick`, `slow`, `ease`                                                                   |

The band changes size and spacing only:

| Band             | Body text | Smallest target |
| ---------------- | --------- | --------------- |
| K-2              | 21 px     | 64 px           |
| 3-5              | 18 px     | 56 px           |
| 6-8, 9-12, adult | 16 px     | 48 px           |

Sizes are in `rem`, so they also grow with the browser's own text size.

## Components

| Component              | Use it for                                                     | Take care                                                                                                                |
| ---------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `button`, `iconButton` | Any action                                                     | One `main` button per screen                                                                                             |
| `choices`              | Picking one or several answers                                 | Use `most` for a limit. Chosen tiles get a check mark, not only a color. A tile can show a `picture` in place of an icon |
| `avatar`               | The picture of a learner, beside the nickname                  | Saved by id. Keep the ids, because profiles use them                                                                     |
| `.next-step`           | The box around the one main button                             | Keeps the button within reach while the rest scrolls                                                                     |
| `textField`            | Short typed answers                                            | Call `validate()` when the learner presses the button, not while they type                                               |
| `tabs`                 | Switching panels inside one screen                             | Not for moving around the app                                                                                            |
| `mainNav`              | Moving around the app                                          | Four items, three for K-2                                                                                                |
| `card`, `kindTag`      | Plan items and lists                                           |                                                                                                                          |
| `note`                 | A message that stays in the page                               | `stop` is only for real hazards in a lab. A wrong answer is an `info` note                                               |
| `toast`                | A small confirmation                                           | Never for something the learner must act on                                                                              |
| `openDialog`           | A choice that has to be made now                               | List the safest action first                                                                                             |
| `progress`             | How far along something is                                     | Add `baseline` to mark the target                                                                                        |
| `reach`                | How much of a whole is done in full, with a helper and in part | Put the same numbers beside it in words. The bar is hidden from screen readers                                           |
| `strength`             | A ranked strength                                              | Always shows how sure the app is. There is no version without it                                                         |
| `loading`              | Holding a place                                                | Show real words and buttons first when you can                                                                           |
| `sceneLayout`          | Any screen with a 3D scene                                     | Scene above the panel on a phone, beside it from 900 px                                                                  |
| `hud`                  | Controls over a scene                                          | Always fill in the action list. It is the only way in for some learners                                                  |

## Accessibility

The kit is tested on every pull request (`browser/ui-kit.spec.ts`), on a desktop and a phone:

- automated WCAG 2.2 A and AA rules in light, dark and high contrast, for K-2 and adult
- target sizes in every band, and no sideways scrolling
- keyboard use of tabs, dialogs, fields, choices and the scene action list
- movement stops when the device or the learner asks for less

Automated rules catch only part of WCAG. A screen reader pass by a person is part of #1466, and has not been done yet.

## Decisions

Each was made on the owner's standing instruction to proceed with the best choice. The first option is the one chosen.

### 1. How components are built

1. **Small TypeScript functions that return native elements.** There is nothing extra to download, the browser supplies keyboard and screen reader behavior, and the platform team is building the shell the same way.
2. Web components. They are standard too, but their hidden inner page makes shared styles, labels and forms harder.
3. A framework such as Preact or Svelte. It is pleasant for complex screens, but adds a dependency every team must learn. It can still be added later around these elements.

### 2. Typeface

1. **Andika.** SIL made it for people learning to read. Its letters look like the ones taught in handwriting, `I`, `l` and `1` are different, and it still suits adults. It is about 41 KB for regular and bold.
2. Atkinson Hyperlegible Next. The Braille Institute made it for low vision, and it is very clear. It was tried first and dropped, because its zero always has a slash through it, which confuses children learning numbers.
3. The device's own font. It has no download, but every device looks different, and some make `I` and `l` identical.

The font is served from this site, because privacy rule P5 allows no other host. It uses the SIL Open Font License, which `docs/licensing.md` now lists.

### 3. Color

1. **Spruce for action, brass for chosen, on pale green-gray.** The colors come from the 3D rooms, so the page and the scene belong together. The accents stay clear of the red, yellow and green safety meanings, except in notes that use them on purpose.
2. A color for each age band. It is cheerful, but it multiplies contrast testing and tells older learners they are using a children's app.
3. A color for each subject. It helps in long lists, but would clash with the room colors that already mark places.

### 4. High contrast

1. **A separate setting that works with both light and dark.** Some people need black on white, and others need white on black.
2. One high-contrast theme. It is simpler, but wrong for half the people who need it.
3. Only the device's own high-contrast mode. It is free, but many phones and shared school devices do not offer it.
