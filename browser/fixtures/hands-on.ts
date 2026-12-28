import { readdirSync, readFileSync } from 'node:fs'

interface Skill {
  id: string
  grade: number
  aptitudes: Record<string, number>
}
const skills = readdirSync('content/skills').flatMap(
  (name) => (JSON.parse(readFileSync(`content/skills/${name}`, 'utf8')) as { skills: Skill[] }).skills,
)
/** Work on every skill of two grades by someone who is good with tools and shapes. */
export const handsOn = skills
  .filter(({ grade }) => grade === 5 || grade === 6)
  .map(({ id, aptitudes }) => {
    const above = (aptitudes.mechanical ?? 0) * 3 + (aptitudes.spatial ?? 0) * 2 - 0.5
    return {
      skill: id,
      ability: above,
      uncertainty: 0.3,
      startAbility: 0,
      startUncertainty: 1,
      halfLife: 30,
      attempts: 12,
      lastSeen: Date.now(),
      updated: Date.now(),
      successDays: 3,
      lastSuccess: Date.now(),
      information: 40,
      weighted: 40 * above,
    }
  })
export const likesTools = {
  values: {
    realistic: 1.5,
    investigative: 0,
    artistic: 0,
    social: -0.5,
    enterprising: -0.5,
    conventional: 0,
  },
  answersPerType: 5,
  choices: 0,
  inventoryAt: Date.now(),
  updated: Date.now(),
}
