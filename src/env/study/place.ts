import { Box3, Group, Object3D, Raycaster, Vector3 } from 'three'
import type { EnvironmentContext } from '../core/stage'
import { TIERS, type QualitySettings, type QualityTier } from '../core/quality'
import { STUDY_STAND } from '../equipment/order'
import { keepWithoutRoom } from '../interaction/backdrop'
import type { InteractiveEnvironment } from '../interaction/interactive'
import type { World } from '../interaction/world'
import { COLOR, contactShadows, Kit, SIZE } from '../look'
import { loadShapes } from './asset'
import { StudyCover } from './cover'
import { Finishes } from './finish'
import { StudyLamp } from './lamp'
import { advance, speed } from './model'
import { MotionTeller, type MotionWords } from './motion'
import { StudyOrbit } from './orbit'
import { skin } from './skin'
import { StudyModelView } from './view'
import type { StudyRequest } from './world'

// Stands a study model in a room, on the open floor. The rooms know nothing about it. It shows only while the learner
// is at its stand, like the table of a lab.

/** How much of the picture the model takes, across and up. The rest is the room. */
const FILL = { across: 0.72, up: 0.66 }
/** Half of the narrowest picture, as in `InteractionView`, in radians. */
const HALF_ACROSS = (24 * Math.PI) / 180
/** From how far above the learner looks at it, in radians, unless the model says it. */
const TILT = 0.2
/** Turned a little, so that it does not look flat. */
const TURN = -0.35
/** With less motion the process does not run. It goes on to the next step after this many seconds. */
const STEP_SECONDS = 2.5
/** How high a living thing is held above its stand, in meters. */
const HELD_UP = 0.06

function buildStand(kind: InteractiveEnvironment['stand'], width: number): Object3D {
  const top = kind === 'table' ? SIZE.deskHeight : SIZE.benchHeight
  const kit = new Kit()
  if (kind === 'plinth')
    kit
      .box([width, top - 0.05, width], COLOR.sandstone, { at: [0, (top - 0.05) / 2, 0] })
      .box([width + 0.08, 0.05, width + 0.08], COLOR.cream, { at: [0, top - 0.025, 0] })
  else {
    const [legs, board] = kind === 'table' ? [COLOR.walnut, COLOR.oak] : [COLOR.iron, COLOR.oak]
    kit
      .box([width - 0.1, top - 0.04, width - 0.1], legs, { at: [0, (top - 0.04) / 2, 0] })
      .box([width, 0.04, width], board, { at: [0, top - 0.02, 0] })
  }
  return new Group().add(
    kit.build(),
    contactShadows([{ at: [0, 0.01, 0], size: [width + 0.15, width + 0.15] }]),
  )
}

/** Adds the model to a room that has just been built. When its shapes do not load, the room works without it. */
export async function addStudyModel(
  environment: InteractiveEnvironment,
  context: EnvironmentContext,
  { id, model, media }: StudyRequest,
  world: World,
): Promise<InteractiveEnvironment> {
  const { scene, camera, interaction, studyAt: at, stand: kind } = environment
  const { assets, signal, renderer } = context
  const view = new StudyModelView(model)
  const { axis, keeps } = model.cut
  // The side that is cut away faces the learner.
  view.object.rotation.y =
    TURN + (axis === 'x' ? (keeps * Math.PI) / 2 : axis === 'z' && keeps > 0 ? Math.PI : 0)
  const place = keepWithoutRoom(new Group()).add(view.object)
  place.position.set(...at)
  scene.add(place)

  let finishes: Finishes | undefined
  /** What is asked for, so that a slow download that was replaced does nothing. */
  let wanted: QualityTier | undefined
  /** The best copy that this device has shown it can draw. */
  let most: QualityTier = 'high'
  const within = (tier: QualityTier) => TIERS[Math.min(TIERS.indexOf(tier), TIERS.indexOf(most))]
  let gone = false
  /** The copy that is drawn now. */
  let drawn: QualityTier | undefined
  const dress = async (file: QualityTier, tier: QualityTier) => {
    const shapes = await loadShapes(assets, media(`${file}.glbz`))
    if (gone || signal.aborted || wanted !== tier) return
    if (finishes?.detail === tier) finishes.clear()
    else {
      finishes?.dispose()
      finishes = new Finishes(tier, renderer)
    }
    view.dress(shapes, finishes)
    drawn = file
    settle()
  }
  const show = async (tier: QualityTier) => {
    if (wanted === tier) return
    wanted = tier
    try {
      await dress(tier, tier)
    } catch (error) {
      // The light copy goes on being there. It is the only one that a saved course has without a connection.
      if (!gone && !signal.aborted) console.warn(`The ${tier} copy of "${model.id}" did not load.`, error)
    }
  }

  const top = kind === 'table' ? SIZE.deskHeight : SIZE.benchHeight
  const target = new Vector3(at[0], at[1] + top + 0.15, at[2])
  const eye = target.clone().add(new Vector3(0, 0.3, 1.2))
  const center = target.clone()
  let away = 1.2
  /** Half the width of the model, however it is turned. */
  let radius = 0.15
  interaction.views[STUDY_STAND] = { eye, target }
  const turntable = new Group()
  place.add(turntable)
  turntable.add(view.object)
  /** The part that a thing of the room is. */
  const partOf = (thing: string | null) =>
    thing?.startsWith(`${id}-`) && thing.slice(id.length + 1) in view.parts
      ? thing.slice(id.length + 1)
      : undefined

  const orbit = new StudyOrbit(
    model.tilt ?? TILT,
    () => world.station === STUDY_STAND,
    (subject) => subject === id || partOf(subject) !== undefined,
  )
  interaction.orbit = orbit
  /** What is in the middle of the picture: the model, or from near by the part that was picked. */
  const aim = center.clone()
  /** Puts the model and the learner where the orbit says. */
  const stand = () => {
    const { turn, tilt, zoom } = orbit.now
    turntable.rotation.y = turn
    target.copy(aim)
    eye
      .set(0, Math.sin(tilt), Math.cos(tilt))
      .multiplyScalar(away / zoom)
      .add(aim)
    // Not through the stand.
    eye.y = Math.max(eye.y, at[1] + top + 0.03)
  }
  let settled = false
  /** Puts the first copy that arrives on a stand of its size, and the learner in front of it. */
  const settle = () => {
    if (settled) return
    settled = true
    const size = view.bounds.getSize(new Vector3())
    const wide = Math.hypot(size.x, size.z)
    place.add(buildStand(kind, Math.max(0.5, wide + 0.12)))
    const lift = model.kind === 'living' ? HELD_UP : 0
    const middle = view.bounds.getCenter(new Vector3()).applyEuler(view.object.rotation)
    view.object.position.set(-middle.x, top + lift - view.bounds.min.y, -middle.z)
    if (lift) place.add(holder(view, place, top))
    center.set(at[0], at[1] + top + lift + size.y / 2, at[2])
    const halfUp = (camera.fov * Math.PI) / 360
    radius = wide / 2
    away = Math.max(size.y / 2 / Math.tan(halfUp) / FILL.up, wide / 2 / Math.tan(HALF_ACROSS) / FILL.across)
    aim.copy(center)
    // Lower than the top of the stand, a press of the button would change nothing.
    orbit.lowest = Math.asin(Math.max(-1, (0.03 - lift - size.y / 2) / away))
    stand()
  }

  try {
    wanted = context.quality.tier
    await dress('low', wanted)
  } catch (error) {
    if (signal.aborted) throw error
    console.warn(`The shapes of "${model.id}" did not load, so it is only in the words.`, error)
  }
  interaction.objects[id] = view.object
  for (const part of model.parts) interaction.objects[`${id}-${part.id}`] = view.parts[part.id]
  const { shows } = interaction
  interaction.shows = (object, point) =>
    object.userData.part === undefined ? (shows?.(object, point) ?? true) : view.shows(object, point)

  let phase = 0
  let waited = 0
  /** The step that is shown while the process runs with less motion. */
  let resting = -1
  const number = (property: string) => Number(world.value(id, property) ?? 0)
  /** The middle of a part as it stands now. */
  const middleOf = (part: string, otherwise: Vector3) => {
    const box = new Box3().setFromObject(view.parts[part])
    return box.isEmpty() ? otherwise : box.getCenter(otherwise)
  }

  let cover: StudyCover | undefined
  let tell: ((words: MotionWords | undefined) => void) | undefined
  const teller = new MotionTeller(model)
  let told: MotionWords | undefined
  const tellMotion = (words: MotionWords | undefined) => {
    if (words === told) return
    told = words
    tell?.(words)
  }
  const lamp = new StudyLamp(scene)

  return {
    ...environment,
    inset: () => (place.visible ? cover?.closeUp : undefined),
    cover(overlay, { taken, onMotion } = {}) {
      tell = onMotion
      cover = new StudyCover(world, id, model, view, orbit, scene, camera, taken)
      overlay.append(cover.element)
      return () => {
        cover?.dispose()
        cover = undefined
        tell?.(undefined)
        tell = undefined
      }
    },
    update(frame) {
      lamp.leave()
      environment.update?.(frame)
      place.visible = world.station === STUDY_STAND
      if (cover) cover.element.hidden = !place.visible
      if (!place.visible) {
        tellMotion(undefined)
        orbit.reset()
        orbit.update(0, true)
        cover?.rest()
        return
      }
      lamp.come(center, radius)
      const { delta, reducedMotion } = frame
      const running = world.value(id, 'running') === true
      const step = number('step')
      if (!running) resting = step - 1
      if (running && reducedMotion) {
        waited += delta
        if (waited >= STEP_SECONDS) {
          waited = 0
          // By their order, because a step may lie past the end of the cycle.
          resting = (resting + 1) % model.steps!.length
          phase = model.steps![resting].at
        }
      } else phase = advance(model, phase, { step, running, speed: speed(model, number), delta })
      tellMotion(
        running
          ? teller.at(
              phase,
              delta,
              reducedMotion ? 1 / (STEP_SECONDS * model.steps!.length) : speed(model, number),
            )
          : undefined,
      )
      if (!running) teller.rest()
      const picked = world.value(id, 'part')
      view.set(String(world.value(id, 'view')))
      view.step(running ? 0 : step)
      const subject = picked === 'none' ? undefined : (picked as string)
      const pointed = partOf(world.focus)
      view.pick(subject)
      view.color(skin().made ? undefined : skin().color)
      view.focus(world.focus === id ? 'whole' : pointed)
      orbit.update(delta, reducedMotion)
      const { zoom } = orbit.now
      const goal = center.clone()
      if (subject && zoom > 1.01) goal.lerp(middleOf(subject, goal.clone()), 1 - 1 / zoom)
      aim.lerp(goal, reducedMotion ? 1 : 1 - Math.exp(-delta * 8))
      stand()
      view.update(delta, reducedMotion, phase)
      const shown = running ? undefined : model.steps?.[step - 1]
      cover?.update({
        subject: subject ?? pointed,
        close: subject ?? shown?.closeUp,
        parts: shown?.parts,
        eye,
        pose: `${world.value(id, 'view')} ${step} ${running} ${eye.toArray().map((x) => x.toFixed(2))} ${orbit.now.turn.toFixed(1)}`,
        phase,
        share: radius / away,
      })
    },
    enter() {
      environment.enter?.()
      // The room can be used now, so there is time for the detailed copy.
      const tier = wanted!
      if (tier === 'low') return
      wanted = undefined
      void show(tier)
    },
    setQuality(quality: QualitySettings) {
      environment.setQuality?.(quality)
      const tier = within(quality.tier)
      if (tier !== wanted) void show(tier)
    },
    lighten() {
      const level = TIERS.indexOf(wanted ?? 'low')
      if (!place.visible || level < 1) return environment.lighten?.() ?? false
      most = TIERS[level - 1]
      void show(most)
      return true
    },
    contextRestored() {
      environment.contextRestored?.()
      // The light made on the device is gone, so it is made again.
      finishes?.dispose()
      finishes = undefined
      const tier = (wanted ??= context.quality.tier)
      // The copy that is there comes first. It is on the device, and a better one may not be.
      const again = drawn
      if (!again) return
      dress(again, tier)
        .then(() => {
          if (again === tier || wanted !== tier) return
          wanted = undefined
          void show(tier)
        })
        .catch((error: unknown) => console.warn(`"${model.id}" could not be drawn again.`, error))
    },
    dispose() {
      gone = true
      view.dispose()
      finishes?.dispose()
      environment.dispose?.()
    },
  }
}

/** A brass rod from the stand to the underside of a model that cannot stand by itself. */
function holder(view: StudyModelView, place: Group, top: number): Object3D {
  place.updateWorldMatrix(true, true)
  const from = place.localToWorld(new Vector3(0, top, 0))
  const [hit] = new Raycaster(from, new Vector3(0, 1, 0)).intersectObject(view.object, true)
  const height = hit ? hit.distance + 0.004 : HELD_UP
  return new Kit()
    .cylinder(0.004, height, COLOR.brass, { at: [0, top + height / 2, 0] })
    .cylinder(0.045, 0.012, COLOR.walnut, { at: [0, top + 0.006, 0] })
    .build()
}
