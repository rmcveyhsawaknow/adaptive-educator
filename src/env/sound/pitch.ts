/** How a sound with so many shakes in a second is called. */
export const soundOf = (shakes: number) => (shakes < 180 ? 'low' : shakes < 320 ? 'middle' : 'high')
