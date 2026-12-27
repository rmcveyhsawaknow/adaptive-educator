export type Child = Node | string | false | null | undefined

type Attributes = Record<string, string | number | boolean | null | undefined>

/** Makes an element. `true` sets an empty attribute, and `false`, null and undefined leave it out. */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attributes: Attributes = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag)
  for (const [name, value] of Object.entries(attributes)) {
    if (value === true) element.setAttribute(name, '')
    else if (value !== false && value != null) element.setAttribute(name, String(value))
  }
  // append() writes strings as text, so content can never inject markup.
  element.append(...children.filter((child): child is Node | string => child != null && child !== false))
  return element
}

let count = 0
/** An id that is unique on the page, for connecting labels to what they describe. */
export const uniqueId = (prefix: string): string => `${prefix}-${++count}`
