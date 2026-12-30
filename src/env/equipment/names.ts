/** "Pine board" reads as "pine board" in the middle of a sentence, and "MIG welder" stays as it is. */
export function midSentence(name: string): string {
  return /^\p{Lu}(?!\p{Lu}|-)/u.test(name) ? name[0].toLowerCase() + name.slice(1) : name
}

/** Kinds of cards that a lab writes on. What is on them can be anything, such as a day, a job or a sentence. */
const CARDS = new Set(['card', 'word-card', 'event-card', 'letter'])
/** Names that say already what the thing is: "Picture of a dog", "Word card heat", "Pin A card", "Clue “Warm all year”". */
const IS_PAPER =
  /^([\p{L}-]+ )?(cards?|labels?|pictures?|photos?|drawings?)\b|^(\S+ ){1,2}card$|^(\p{L}+ ){1,2}“[^“]*”$/iu
/** "Card 5: Our school saves water." */
const WITH_COLON = /^((?:\p{L}+ )?(?:card|label|letter)(?: [^:“]{1,40})?): (?!“[^“]*”$)(.+)$/iu

function quoted(words: string): string {
  return /^“[^“]*”$/.test(words) ? words : `“${words.replaceAll('“', '‘').replaceAll('”', '’')}”`
}

function calledCard(name: string): string {
  const [, head, words] = WITH_COLON.exec(name) ?? []
  if (head && words) return `${head}${/(card|label|letter)$/i.test(head) ? '' : ','} ${quoted(words)}`
  return IS_PAPER.test(name) ? name : `card ${quoted(name)}`
}

/**
 * How a room calls one thing that a lab brings. The words on a card stand in quotation marks, as in: The card
 * “Monday: rain” is on the tray. `piece` is its number when there are several of them.
 */
export function pieceName(name: string, equipment: string, piece?: number, isBlock = false): string {
  const paper = CARDS.has(equipment) ? calledCard(name) : name
  // A wooden block with a word is no card.
  const called = isBlock ? paper.replace(/^card (?=“)/, 'block ') : paper
  if (piece === undefined) return called
  // "Rod of 10 4" and "nickel, $0.05 1" would sound like other numbers.
  return /\d/.test(name) ? `${called}, piece ${piece}` : `${called} ${piece}`
}
