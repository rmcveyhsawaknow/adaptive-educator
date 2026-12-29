import { captions } from '../captions.ts'
import {
  applyLook,
  avatar,
  AVATAR_IDS,
  avatarName,
  button,
  choices,
  el,
  note,
  progress,
  textField,
  uniqueId,
  type AvatarId,
  type Child,
  type Choice,
} from '../../ui'
import { NotFoundError } from '../content.ts'
import { hrefTo, parseRoute, type Route } from '../router.ts'
import type { AppContext, ShowScreen } from '../screen.ts'
import { findSpeaker } from '../speech.ts'
import { NICKNAME_LENGTH } from '../storage/schema.ts'
import classroom from './onboarding/classroom.jpg'
import './onboarding/onboarding.css'
import {
  bandOf,
  EXPERIENCE,
  freeName,
  FRIENDS,
  GOALS,
  GRADES,
  interestsFor,
  isTaken,
  isYoung,
  mostInterests,
  nextName,
  questionFor,
  schoolYear,
  spacesFor,
  STEPS,
  stepsFor,
  type Grade,
  type Option,
  type Space,
  type Step,
} from './onboarding/options.ts'
import study from './onboarding/study.jpg'

/** The answers so far. Kept for this tab only, until the last step saves them as a learner. */
interface Draft {
  grade?: Grade
  nickname?: string
  avatar?: AvatarId
  goals: string[]
  interests: string[]
  experience: string[]
  space?: Space
  /** The learner, once made. Trying again after a failed save must not make a second one. */
  saved?: string
}

const DRAFT = 'onboarding'
const emptyDraft = (): Draft => ({ goals: [], interests: [], experience: [] })
let draft: Draft | undefined

function readDraft(): Draft {
  try {
    return { ...emptyDraft(), ...JSON.parse(sessionStorage.getItem(DRAFT) ?? '{}') }
  } catch {
    return emptyDraft()
  }
}

function saveDraft() {
  try {
    if (draft) sessionStorage.setItem(DRAFT, JSON.stringify(draft))
    else sessionStorage.removeItem(DRAFT)
  } catch {
    // Without storage the answers last until the page closes.
  }
}

/** The step that was asked for, or an earlier one that it needs, for example after a pasted link. */
function openStep({ grade, nickname, avatar }: Draft, steps: readonly Step[], asked: Step = 'grade'): Step {
  if (!grade || !steps.includes(asked)) return 'grade'
  return asked !== 'grade' && !(nickname && avatar) ? 'nickname' : asked
}

/** Counts the calls, so that one still reading or waiting for a voice can tell that it was replaced. */
let turn = 0

function stopSpeaking() {
  turn++
  globalThis.speechSynthesis?.cancel()
  captions.say(undefined)
}

/** Reads the sentences one at a time, because some browsers cut off a long text. */
async function speak(...sentences: string[]) {
  const mine = ++turn
  const speaker = await findSpeaker()
  const read = ([sentence, ...rest]: string[]) => {
    if (mine !== turn) return
    if (!sentence) return captions.say(undefined)
    speaker?.speak(sentence, {
      onStart: () => mine === turn && captions.say(sentence),
      onEnd: () => read(rest),
    })
  }
  read(sentences)
}

/** What a step puts on the screen. */
interface Panel {
  content: Child[]
  /** Said after the question by the listen button. */
  spoken?: string[]
  /** Checks and keeps the answers. Returns what is missing, in plain words. */
  finish(): string | undefined
}

const toChoices = (options: readonly Option[]): Choice<string>[] => [...options]

/** Setup: one route with a step in the address, such as #onboarding=interests (docs/design/flows.md, 2 to 4). */
export const onboarding: ShowScreen = async (context, route) => {
  const { store, go, reloadLearner } = context
  const asked = 'id' in route ? route.id : undefined
  if (asked && !STEPS.includes(asked as Step)) throw new NotFoundError(asked)
  stopSpeaking()
  const answers = (draft ??= readDraft())
  const band = answers.grade && bandOf(answers.grade)
  const steps = stepsFor(band)
  const step = openStep(answers, steps, asked as Step | undefined)
  // The first question looks the same for everyone, because the app does not know the learner yet.
  const look = step === 'grade' || !band ? '6-8' : band
  const position = steps.indexOf(step)
  const names =
    step === 'nickname'
      ? (await store.listProfiles()).flatMap(({ id, nickname }) => (id === answers.saved ? [] : [nickname]))
      : []
  const { title, text } = questionFor(step, look)
  const readsAlong = look === 'k-2'

  const panel = PANELS[step](answers, look, names)
  const problem = el('div', { role: 'alert' })
  const showProblem = (...children: Child[]) => {
    problem.replaceChildren(...(children.length ? [note('info', ...children)] : []))
    problem.scrollIntoView({ block: 'nearest' })
  }

  let busy = false
  const next = async () => {
    if (busy) return
    const missing = panel.finish()
    saveDraft()
    if (missing) {
      showProblem(missing)
      if (readsAlong) void speak(missing)
      return
    }
    showProblem()
    const following = stepsFor(bandOf(answers.grade!))[position + 1]
    if (following) return go({ name: 'onboarding', id: following })
    busy = true
    try {
      await saveLearner(context, answers)
    } catch (error) {
      console.error(error)
      showProblem(
        'We could not save this. Your answers are still here. Try again, or ',
        el('a', { href: hrefTo({ name: 'course' }) }, 'look at the courses'),
        '.',
      )
      return
    } finally {
      busy = false
    }
    draft = undefined
    saveDraft()
    go({ name: 'placement' }, { replace: true })
  }

  const spoken = [title, ...(text ? [text] : []), ...(panel.spoken ?? [])]
  const listen = button('Listen', { icon: 'listen', onPress: () => void speak(...spoken) })
  listen.hidden = true
  const noVoice = el('p', { hidden: true }, 'This device cannot read aloud. A grown-up can read with you.')
  let left = false
  void findSpeaker().then((voice) => {
    if (left) return
    listen.hidden = !voice
    // Said once, on the first step that young learners have to themselves.
    noVoice.hidden = !!voice || !readsAlong || step !== 'nickname'
    // Browsers stay silent until the learner has pressed something, which a reload forgets.
    if (voice && readsAlong && navigator.userActivation?.hasBeenActive !== false) void speak(...spoken)
  })

  const previous = steps[position - 1]
  const back: Route = previous ? { name: 'onboarding', id: previous } : { name: 'home' }
  applyLook({ band: look })
  return {
    title,
    content: [
      progress('Set up', (position + 1) / steps.length, {
        text: `Step ${position + 1} of ${steps.length}`,
      }),
      text && el('p', {}, text),
      noVoice,
      listen,
      ...panel.content,
      problem,
      el(
        'div',
        { class: 'next-step' },
        button(position === steps.length - 1 ? 'Go' : 'Next', { kind: 'main', onPress: () => void next() }),
      ),
    ],
    back,
    destroy() {
      left = true
      saveDraft()
      // The next step sets its own look and stops the voice itself.
      if (parseRoute(location.hash)?.name === 'onboarding') return
      stopSpeaking()
      // After the last step, or on giving up, the look of the learner in use returns.
      void reloadLearner().catch(console.error)
    },
  }
}

async function saveLearner({ store, useLearner }: AppContext, answers: Draft): Promise<void> {
  const { grade, goals, interests, experience, space = 'private' } = answers
  const ageBand = bandOf(grade!)
  const profile = {
    nickname: answers.nickname!,
    avatar: answers.avatar!,
    ageBand,
    goals: isYoung(ageBand) ? [] : goals,
    interests: [...(ageBand === 'adult' ? experience : []), ...interests],
  }
  if (answers.saved) await store.updateProfile(answers.saved, profile)
  else {
    answers.saved = (await store.createProfile(profile)).id
    saveDraft()
  }
  await store.setPreferences(answers.saved, { space })
  // The engine starts every subject here until its check is done, which can be days later.
  await store.saveEngine(answers.saved, { records: { start: { grade: schoolYear(grade!) } } })
  await useLearner(answers.saved)
}

const labels = (options: readonly { label: string }[]) => options.map(({ label }) => label)

const PANELS: Record<Step, (answers: Draft, band: ReturnType<typeof bandOf>, names: string[]) => Panel> = {
  grade(answers) {
    let grade = answers.grade
    const options: Choice<Grade>[] = [
      ...GRADES.map((value) => ({ value, label: value.toUpperCase() })),
      { value: 'adult', label: 'I am an adult learner' },
    ]
    const tiles = choices('Your grade', options, {
      columns: 4,
      hideLegend: true,
      chosen: grade && [grade],
      onChange: ([value]) => (grade = value),
    })
    tiles.classList.add('grades')
    return {
      content: [tiles],
      finish() {
        if (!grade) return 'Pick a grade to go on.'
        // Another age band has other choices, so the old answers may not exist there.
        if (answers.grade && bandOf(answers.grade) !== bandOf(grade))
          draft = Object.assign(answers, emptyDraft())
        answers.grade = grade
        return undefined
      },
    }
  },

  nickname(answers, band, names) {
    if (band === 'k-2') {
      const nameOf = (id: AvatarId) => freeName(avatarName(id), names, NICKNAME_LENGTH)
      const friends = FRIENDS.map((id) => ({ value: id, label: nameOf(id), picture: avatar(id) }))
      return {
        content: [
          choices('Your friend', friends, {
            columns: 2,
            hideLegend: true,
            chosen: answers.avatar && [answers.avatar],
            onChange([id]) {
              answers.avatar = id!
              void speak(nameOf(id!))
            },
          }),
        ],
        spoken: labels(friends),
        finish() {
          if (!answers.avatar || !FRIENDS.includes(answers.avatar)) return 'Pick a friend to go on.'
          answers.nickname = nameOf(answers.avatar)
          return undefined
        },
      }
    }
    const start = Math.floor(Math.random() * 1000)
    answers.avatar ??= AVATAR_IDS[start % AVATAR_IDS.length]!
    const clean = (value: string) => value.replace(/\p{Cc}/gu, '').trim()
    const field = textField('Nickname', {
      value: answers.nickname ?? nextName('', names, NICKNAME_LENGTH),
      hint: 'Use a made-up name, not your real one.',
      maxLength: NICKNAME_LENGTH,
      check(value) {
        const name = clean(value)
        if (!name) return 'Type a nickname, or press Suggest another.'
        if (isTaken(name, names)) return `${name} is already on this device. Try the one below, or another.`
        return undefined
      },
    })
    const setName = (name: string) => {
      field.input.value = name
      field.setProblem()
      free.hidden = true
    }
    const free = button('', { onPress: () => setName(free.value) })
    free.hidden = true
    field.input.addEventListener('input', () => (free.hidden = true))
    return {
      content: [
        field.element,
        free,
        button('Suggest another', {
          onPress: () => setName(nextName(field.input.value, names, NICKNAME_LENGTH)),
        }),
        choices(
          'Your picture',
          AVATAR_IDS.map((id) => ({
            value: id,
            label: avatarName(id),
            picture: avatar(id),
            hideLabel: true,
          })),
          { columns: 4, chosen: [answers.avatar], onChange: ([id]) => (answers.avatar = id) },
        ),
      ],
      spoken: ['Use a made-up name, not your real one.'],
      finish() {
        const name = clean(field.input.value)
        if (!field.validate()) {
          free.hidden = !name
          free.value = freeName(name, names, NICKNAME_LENGTH)
          free.textContent = `Use ${free.value}`
          return 'Choose another nickname to go on.'
        }
        answers.nickname = name
        return undefined
      },
    }
  },

  goals: (answers) => ({
    content: [
      choices('Your goals', GOALS, {
        several: true,
        columns: 1,
        hideLegend: true,
        chosen: answers.goals,
        onChange: (goals) => (answers.goals = goals),
      }),
    ],
    spoken: labels(GOALS),
    finish: () => undefined,
  }),

  interests(answers, band) {
    const options = interestsFor(band)
    const adult = band === 'adult'
    let last = answers.interests
    const likes = choices(adult ? 'What would you like to try?' : 'What you like', toChoices(options), {
      several: true,
      most: mostInterests(band),
      columns: 2,
      hideLegend: true,
      chosen: answers.interests,
      onChange(interests) {
        const added = options.find(({ value }) => interests.includes(value) && !last.includes(value))
        if (band === 'k-2' && added) void speak(added.label)
        answers.interests = last = interests
      },
    })
    const does =
      adult &&
      choices('What do you already do, at work, at home or for fun?', toChoices(EXPERIENCE), {
        several: true,
        columns: 2,
        chosen: answers.experience,
        onChange: (experience) => (answers.experience = experience),
      })
    return {
      content: [likes, does],
      spoken: [
        ...labels(options),
        ...(adult ? ['What do you already do, at work, at home or for fun?', ...labels(EXPERIENCE)] : []),
      ],
      finish: () => undefined,
    }
  },

  space(answers, band) {
    const id = uniqueId('unsure')
    const pictures = { shared: classroom, private: study }
    const options = spacesFor(band).map((space) => ({
      ...space,
      picture: el('img', { src: pictures[space.value], alt: '', width: 480, height: 320 }),
    }))
    const unsure =
      band === 'k-2'
        ? 'You can change it later.'
        : 'Not sure? You start in your own space. Change it any time in Settings.'
    return {
      content: [
        choices('Your space', options, {
          columns: 2,
          hideLegend: true,
          chosen: answers.space && [answers.space],
          onChange([space]) {
            answers.space = space
            if (band === 'k-2') void speak(options.find(({ value }) => value === space)!.label)
          },
        }),
        el('p', { id }, unsure),
      ],
      spoken: [...options.flatMap(({ label, detail }) => [label, ...(detail ? [detail] : [])]), unsure],
      finish: () => undefined,
    }
  },
}
