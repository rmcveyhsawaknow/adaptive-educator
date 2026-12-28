// Turns touch, mouse, keyboard and gamepad input into the same few commands. Nothing here depends on speed:
// there are no double taps, holds or timed presses, and dragging is only ever an extra way to look around.

export type Command =
  /** Move the highlight to the next or previous thing. */
  | { type: 'next' }
  | { type: 'previous' }
  /** Do the most likely action with the highlighted thing. */
  | { type: 'act' }
  /** Pick another of the choices for the highlighted thing, for `act` to do. */
  | { type: 'choose' }
  /** Turn the highlighted control up or down. */
  | { type: 'raise' }
  | { type: 'lower' }
  /** Put back what is held, or clear the highlight. */
  | { type: 'cancel' }
  /** Turn the head, in radians. */
  | { type: 'look'; yaw: number; pitch: number }

export interface PointerHandlers {
  command(command: Command): void
  /** The mouse moved to this point of the canvas, in CSS pixels. */
  hover(x: number, y: number): void
  /** A tap or click. `precise` is false for a finger. */
  tap(x: number, y: number, precise: boolean): void
}

const DRAG_START_PX = 8
const RADIANS_PER_PX = 0.004
const KEY_LOOK = 0.12

export function keyCommand({ key, shiftKey }: { key: string; shiftKey: boolean }): Command | null {
  switch (key) {
    case 'ArrowRight':
      return shiftKey ? { type: 'look', yaw: -KEY_LOOK, pitch: 0 } : { type: 'next' }
    case 'ArrowLeft':
      return shiftKey ? { type: 'look', yaw: KEY_LOOK, pitch: 0 } : { type: 'previous' }
    case 'ArrowUp':
      return shiftKey ? { type: 'look', yaw: 0, pitch: KEY_LOOK } : { type: 'raise' }
    case 'ArrowDown':
      return shiftKey ? { type: 'look', yaw: 0, pitch: -KEY_LOOK } : { type: 'lower' }
    case 'Enter':
    case ' ':
      return { type: 'act' }
    case 'c':
    case 'C':
      return { type: 'choose' }
    case 'Escape':
      return { type: 'cancel' }
    default:
      return null
  }
}

/** Listens on the canvas until `signal` aborts. */
export function listen(canvas: HTMLCanvasElement, handlers: PointerHandlers, signal: AbortSignal): void {
  let press: { id: number; x: number; y: number; dragging: boolean } | null = null
  let tapped: string | null = null

  canvas.addEventListener(
    'keydown',
    (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return
      const command = keyCommand(event)
      // Escape with nothing to cancel still reaches the page, which may close a dialog with it.
      if (!command) return
      if (command.type !== 'cancel') event.preventDefault()
      // Holding a key moves around, but never repeats an action. Lights that flip quickly could cause a seizure.
      if (event.repeat && !['next', 'previous', 'look'].includes(command.type)) return
      handlers.command(command)
    },
    { signal },
  )
  canvas.addEventListener(
    'pointerdown',
    (event) => {
      if (press || event.button !== 0) return // a second finger does nothing
      press = { id: event.pointerId, x: event.offsetX, y: event.offsetY, dragging: false }
      canvas.setPointerCapture(event.pointerId)
    },
    { signal },
  )
  canvas.addEventListener(
    'pointermove',
    ({ pointerId, pointerType, offsetX: x, offsetY: y }) => {
      if (!press) {
        if (pointerType === 'mouse') handlers.hover(x, y)
        return
      }
      if (pointerId !== press.id) return
      const [dx, dy] = [x - press.x, y - press.y]
      if (!press.dragging && Math.hypot(dx, dy) < DRAG_START_PX) return
      press = { id: pointerId, x, y, dragging: true }
      // The scene follows the finger, so dragging left turns the head right.
      handlers.command({ type: 'look', yaw: dx * RADIANS_PER_PX, pitch: dy * RADIANS_PER_PX })
    },
    { signal },
  )
  canvas.addEventListener(
    'pointerup',
    ({ pointerId, pointerType }) => {
      if (pointerId !== press?.id) return
      tapped = press.dragging ? null : pointerType
      press = null
    },
    { signal },
  )
  // Acts on the click, which is the last event of a tap. Acting earlier could put a button under the finger
  // that then receives the click.
  canvas.addEventListener(
    'click',
    ({ offsetX, offsetY }) => {
      if (tapped !== null) handlers.tap(offsetX, offsetY, tapped !== 'touch')
      tapped = null
    },
    { signal },
  )
  canvas.addEventListener('pointercancel', () => (press = null), { signal })
}

/** Buttons of the standard gamepad layout. */
const BUTTONS: Readonly<Record<number, Command>> = {
  0: { type: 'act' },
  1: { type: 'cancel' },
  3: { type: 'choose' },
  12: { type: 'raise' },
  13: { type: 'lower' },
  14: { type: 'previous' },
  15: { type: 'next' },
}
const STICK_DEAD_ZONE = 0.2
const STICK_RADIANS_PER_SECOND = 1.2

export interface PadState {
  buttons: readonly { pressed: boolean }[]
  axes: readonly number[]
}

/** Reads a gamepad once per frame. A button acts when it goes down, and the right stick looks around. */
export class GamepadReader {
  #down = new Set<number>()

  read(pad: PadState | null, seconds: number): Command[] {
    if (!pad) {
      this.#down.clear()
      return []
    }
    const commands: Command[] = []
    for (const [key, command] of Object.entries(BUTTONS)) {
      const button = Number(key)
      if (!pad.buttons[button]?.pressed) this.#down.delete(button)
      else if (!this.#down.has(button)) {
        this.#down.add(button)
        commands.push(command)
      }
    }
    const [x, y] = [2, 3].map((axis) => {
      const value = pad.axes[axis] ?? 0
      return Math.abs(value) < STICK_DEAD_ZONE ? 0 : value
    })
    if (x || y) {
      const turn = STICK_RADIANS_PER_SECOND * seconds
      commands.push({ type: 'look', yaw: -x * turn, pitch: -y * turn })
    }
    return commands
  }
}
