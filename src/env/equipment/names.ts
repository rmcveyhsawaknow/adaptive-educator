/** "Pine board" reads as "pine board" in the middle of a sentence, and "MIG welder" stays as it is. */
export function midSentence(name: string): string {
  return /^\p{Lu}(?!\p{Lu})/u.test(name) ? name[0].toLowerCase() + name.slice(1) : name
}
