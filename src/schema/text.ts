/** Inline math between dollar signs. A dollar sign for money is written with a backslash before it. */
export const inlineMath = /(?<!\\)\$(?:\\.|[^$\\\n])+\$/g
