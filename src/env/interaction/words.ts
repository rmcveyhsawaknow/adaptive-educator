/** Names whose first word says what the thing is, whatever stands after it. */
const ONE = /^(card|chart|label|letter|number|picture|word)\b/i
/** "Signs of life 1: …" is one card of several. */
const NUMBERED = /\d(:|$)/
/** What follows only describes the thing: "ruler marked in eighths", "plates for the angle bead". */
const MORE = /[,:(“]| (about|for|from|in|marked|of|on|that|under|with|without) /i
/** One thing, though the word ends like more than one. */
const ONE_WITH_S = /(ss|us|is|\b(atlas|canvas|gas|lens))$/i

/** Whether a name stands for more than one, or for a thing that comes in pairs, such as goggles. */
export function isPlural(name: string): boolean {
  const [head = ''] = name.split(MORE)
  return (
    !ONE.test(name) &&
    !NUMBERED.test(name) &&
    /([a-z]s|\b(feet|teeth))$/i.test(head.trim()) &&
    !ONE_WITH_S.test(head.trim())
  )
}

/** "is" or "are", as the name needs. */
export function isOrAre(name: string): string {
  return isPlural(name) ? 'are' : 'is'
}
