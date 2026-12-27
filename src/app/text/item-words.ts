import type { Item } from '../../schema/content.ts'
import { shuffle, shuffleEntries, shuffleOptions } from '../assessment/shuffle.ts'
import { speakable, speakableLine } from './speakable.ts'

/** An item in words. Choices come in the order on screen, because the order in the file gives answers away. */
export function itemWords(item: Item, seed: number): string {
  const choices = () => {
    switch (item.type) {
      case 'choice':
      case 'multi':
        return shuffleOptions(item.options, seed, item.id).map(({ text }) => text)
      case 'order':
        return shuffleEntries(item.entries, seed, item.id).map(({ text }) => text)
      case 'match':
        return [
          ...item.pairs.map(({ left }) => left),
          ...shuffle(item.pairs, seed, item.id).map(({ right }) => right),
        ]
      case 'hotspot':
        return item.regions.map(({ label }) => label)
      default:
        return []
    }
  }
  const image = item.image ? [speakableLine(item.image.alt)] : []
  return [speakable(item.prompt), ...image, ...choices().map(speakableLine)].join(' ')
}
