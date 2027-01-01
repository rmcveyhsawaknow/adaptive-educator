// Reads course data while the app runs. The files are made by scripts/content-files.ts.
import type {
  Assessment,
  Course,
  ItemBank,
  Journey,
  Lab,
  Lesson,
  Pathway,
  SkillFile,
  StudyModel,
  Subject,
  Wing,
} from '../schema/content.ts'
import { CHANGED_STATUS } from '../offline/files.ts'
import { portableAddress as findPortable } from './portable.ts'
import type {
  AlignmentReport,
  ContentIndex,
  FieldList,
  LabCards,
  StandardsLeft,
  StateList,
} from '../schema/content-index.ts'
import type { Example } from '../schema/fields.ts'

/** In the portable edition, pictures are inside a script (src/app/portable.ts). */
const portableAddress = (url: string) => (import.meta.env.MODE === 'portable' ? findPortable(url) : url)

/** The link names something that is not in this edition of the app. */
export class NotFoundError extends Error {}
/** The site has a newer file, and this tab still runs the version before it. */
export class OldVersionError extends Error {}

export class Content {
  readonly #base: string
  readonly #files = new Map<string, Promise<unknown>>()

  /** `base` is the address of the content folder, with a slash at the end. */
  constructor(base = new URL('content/', document.baseURI).href) {
    this.#base = base
  }

  index = () => this.#read<ContentIndex>('index.json')
  /** Fields of study, industries and the need for people in them, each number with its sources. */
  fields = () => this.#read<FieldList>('fields.json')
  /** What the Labs page says about each lab. */
  labs = () => this.#read<LabCards>('labs.json')
  /** An industry example of a course. */
  example = (course: string, id: string) => this.#read<Example>(`courses/${course}/examples/${id}.json`)
  /** What each state asks for, all states at once. A state that was not read yet is not in it. */
  states = () => this.#read<StateList>('states.json')
  /** What is left to do in every state, all states at once like above. */
  standardsLeft = () => this.#read<StandardsLeft>('standards-left.json')
  /** How the courses fit the standards of all states, in short. */
  alignment = () => this.#read<AlignmentReport>('alignment.json')
  subject = (id: string) => this.#read<Subject>(`subjects/${id}.json`)
  skills = (subject: string) => this.#read<SkillFile>(`skills/${subject}.json`)
  bank = (id: string) => this.#read<ItemBank>(`banks/${id}.json`)
  /** A wing of the museum, which a history course names as its `variant`. */
  wing = (id: string) => this.#read<Wing>(`wings/${id}.json`)
  /** Places on the globe, which a course or an activity names as its `journey`. */
  journey = (id: string) => this.#read<Journey>(`journeys/${id}.json`)
  /** A study model, which a lab, a task or a lesson names as its `model`. */
  model = (id: string) => this.#read<StudyModel>(`models/${id}.json`)
  pathway = (id: string) => this.#read<Pathway>(`pathways/${id}.json`)
  course = (id: string) => this.#read<Course>(`courses/${id}/course.json`)
  lesson = (course: string, id: string) => this.#read<Lesson>(`courses/${course}/lessons/${id}.json`)
  lab = (course: string, id: string) => this.#read<Lab>(`courses/${course}/labs/${id}.json`)
  assessment = (course: string, id: string) =>
    this.#read<Assessment>(`courses/${course}/assessments/${id}.json`)

  /** The address of a picture or sound named in a file of the course. */
  media = (course: string, src: string) => portableAddress(`${this.#base}courses/${course}/${src}`)

  /** The address of the picture of a lab. In the portable edition it is a file, too. */
  labPicture = (course: string, id: string) =>
    new URL(`../lab-pictures/${course}/${id}.webp`, this.#base).href

  /** The address of a picture named in an item bank. */
  bankMedia = (src: string) => portableAddress(`${this.#base}banks/${src}`)

  /** The address of a picture named in a wing. */
  wingMedia = (src: string) => portableAddress(`${this.#base}wings/${src}`)

  /** The address of a file with the shapes of a study model, or a picture of it. */
  modelMedia = (id: string, file: string) => portableAddress(`${this.#base}models/media/${id}/${file}`)

  /** The address of a picture named in a journey. */
  journeyMedia = (src: string) => portableAddress(`${this.#base}journeys/${src}`)

  /** Each file is fetched once. One that failed is fetched again the next time. */
  #read<T>(path: string): Promise<T> {
    let file = this.#files.get(path)
    if (!file) {
      file = fetchJson(this.#base + path)
      this.#files.set(path, file)
      file.catch(() => this.#files.delete(path))
    }
    return file as Promise<T>
  }
}

async function fetchJson(url: string): Promise<unknown> {
  const response = await fetch(url)
  // The development server answers an unknown path with the home page.
  const isJson = response.headers.get('content-type')?.includes('json')
  if (response.status === 404 || (response.ok && !isJson)) throw new NotFoundError(url)
  if (response.status === CHANGED_STATUS) throw new OldVersionError(url)
  if (!response.ok) throw new Error(`${url} answered ${response.status}`)
  return response.json()
}
