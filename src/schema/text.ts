/**
 * Math between dollar signs, or between two on each side for a formula on a line of its own. A dollar sign for
 * money is written with a backslash before it.
 */
export const inlineMath = /(?<!\\)(?:\$\$(?:\\.|[^$\\\n])+\$\$|\$(?:\\.|[^$\\\n])+\$)/g
