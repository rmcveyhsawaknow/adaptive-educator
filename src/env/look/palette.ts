// The colors of every environment. Meaning is in docs/design/art-direction.md. No three.js here.

export const COLOR = {
  // Rooms. One wall color per kind of place, so a learner knows where they are at a glance.
  plaster: 0xe9dfcc,
  spruce: 0x2f5d62, // study nook
  sky: 0x9cc4c9, // classroom
  brick: 0xa8553f, // woodshop
  slate: 0x4a5560, // welding and electrical
  mint: 0xbfd8c6, // science lab
  aubergine: 0x4b3147, // museum

  // Materials
  oak: 0xc08a4e,
  walnut: 0x7a4e30,
  pine: 0xe0b67c,
  concrete: 0x9a9a94,
  steel: 0x9aa6ad,
  iron: 0x3c4348,
  copper: 0xb8693a,
  rubber: 0x2a2c30,
  paper: 0xf7f1e3,
  leaf: 0x5d8a4a,
  terracotta: 0xc9714a,
  sandstone: 0xd9b57f,

  // Fabric and small objects
  brass: 0xd6a03a,
  coral: 0xe0694f,
  teal: 0x3c8f8c,
  denim: 0x4b6a94,
  plum: 0x86536f,
  cream: 0xf1e3c4,

  // Light sources
  lamplight: 0xffd08a,
  daylight: 0xdff1ff,
  arc: 0xcfe6ff,
} as const

/**
 * Safety colors carry one meaning everywhere and are never used as decoration. Yellow and red follow the
 * US workplace rule (29 CFR 1910.144). Always pair the color with a shape or a word.
 */
export const SAFETY = {
  /** Physical hazards: pinch points, trip edges, hot surfaces. */
  caution: 0xf2c230,
  /** Emergency stops and fire equipment. */
  stop: 0xc8202b,
  /** First aid, eyewash and exits. */
  safe: 0x1f8a55,
} as const

/** Skin and hair for simulated people. Mix them freely in every scene. */
export const SKIN = [0xf0c8a4, 0xd9a273, 0xb67a4c, 0x8a5636, 0x5c3a26] as const
export const HAIR = [0x2a2019, 0x5a3a22, 0x9b6a35, 0x8d8d8a, 0x3b1f1a] as const

/** Real sizes in meters. One unit is one meter in every scene. */
export const SIZE = {
  deskHeight: 0.74,
  seatHeight: 0.45,
  benchHeight: 0.9,
  doorHeight: 2.03,
  doorWidth: 0.91,
  wallHeight: 2.8,
  adult: 1.7,
  child: 1.25,
} as const
