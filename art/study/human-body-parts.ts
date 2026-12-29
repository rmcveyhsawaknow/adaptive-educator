// Which piece of BodyParts3D belongs to which part of the study model human-body, by its name in the archive.

/** The first part that fits takes the piece. */
export const PARTS: [part: string, names: RegExp][] = [
  // Bones
  ['jaw', /^mandible|lower .*tooth/],
  [
    'skull',
    /^(frontal|occipital|sphenoid|parietal|temporal|zygomatic|nasal|lacrimal|palatine) ?bone|^(ethmoid|vomer|maxilla)|nasal concha|upper .*tooth/,
  ],
  ['spine', /vertebra$|^atlas$|^axis$|^intervertebral disk/],
  ['ribs', /\brib$|sternum|manubrium|xiphoid|costal cartilage/],
  ['shoulder-bones', /^clavicle|^scapula/],
  ['upper-arm-bones', /^humerus/],
  ['forearm-bones', /^(radius|ulna)$/],
  [
    'hand-bones',
    /metacarpal bone|phalanx of .*(finger|thumb)$|^(capitate|hamate|lunate|pisiform|scaphoid|trapezium|trapezoid|triquetral)$/,
  ],
  ['pelvis', /^hip bone|^sacrum/],
  ['thigh-bones', /^femur/],
  ['kneecaps', /^patella/],
  ['lower-leg-bones', /^(tibia|fibula)$/],
  [
    'foot-bones',
    /metatarsal bone|phalanx of .*toe$|^(calcaneus|talus)|cuboid|cuneiform bone|navicular|sesamoid bone of foot/,
  ],
  // Muscles
  ['trapezius', /part of trapezius/],
  ['deltoid', /part of deltoid/],
  ['chest-muscle', /pectoralis major/],
  ['biceps', /biceps brachii|^brachialis|^coracobrachialis/],
  ['triceps', /triceps brachii|^anconeus/],
  [
    'forearm-muscles',
    /(flexor|extensor) (carpi|digitorum (profundus|superficialis)|digiti minimi$|indicis|pollicis longus)|extensor pollicis brevis$|^extensor digitorum$|pronator|supinator|brachioradialis|palmaris longus|abductor pollicis longus/,
  ],
  [
    'hand-muscles',
    /of hand$|adductor pollicis|abductor pollicis brevis|opponens pollicis|flexor pollicis brevis/,
  ],
  ['belly-muscles', /^external oblique/],
  ['diaphragm', /^diaphragm/],
  [
    'rib-muscles',
    /intercostal muscle|^serratus anterior|^pectoralis minor|^subclavius|^transversus thoracis/,
  ],
  ['shoulder-blade-muscles', /spinatus|^teres|^subscapularis|^rhomboid|^levator scapulae/],
  ['back-muscles', /iliocostalis|longissimus|spinalis|^splenius|^serratus posterior/],
  [
    'neck-muscles',
    /sternocleidomastoid|^scalenus|sternohyoid|omohyoid|sternothyroid|digastric|mylohyoid|stylohyoid/,
  ],
  ['buttock-muscles', /^gluteus|^piriformis|^tensor fasciae|^quadratus femoris|^obturator|^gemellus/],
  ['front-thigh-muscles', /^vastus|^rectus femoris|^iliacus|^psoas/],
  ['back-thigh-muscles', /biceps femoris|^semimembranosus|^semitendinosus/],
  ['inner-thigh-muscles', /^adductor (brevis|longus|magnus|minimus)|^gracilis|^pectineus|^sartorius/],
  [
    'calf-muscles',
    /gastrocnemius|^soleus|^plantaris$|^popliteus|^tibialis posterior|^flexor (digitorum|hallucis) longus/,
  ],
  ['achilles-tendons', /^calcaneal tendon/],
  ['shin-muscles', /^tibialis anterior|^extensor (digitorum|hallucis) longus|^fibularis/],
  ['foot-muscles', /of foot$|hallucis( brevis)?$|flexor accessorius|digitorum brevis|adductor hallucis/],
  // Shaped in human-body-muscles.ts
  ['broad-back-muscles', /(?!)/],
  ['chewing-muscles', /(?!)/],
  // Outside
  ['skin', /^skin$/],
  ['ears', /^external ear/],
  ['hair', /^hair of head|^eyebrow/],
  ['eyes', /^sclera/],
  ['irises', /^iris/],
]
/** Vessels, nerves and ligaments have names much like those of the bones and muscles beside them. */
const OTHERS = /arter|vein|venous|vessel|nerve|ligament/

/** The part for a name in the archive, which has "left" and "right" in it. */
export function partOf(name: string): string | undefined {
  const plain = name
    .toLowerCase()
    .replace(/\b(left|right) /g, '')
    .trim()
  return OTHERS.test(plain) ? undefined : PARTS.find(([, names]) => names.test(plain))?.[0]
}

/** Pieces of the right side that came without a name. Their mirrored twins on the left have one. */
export const UNNAMED: readonly (readonly [file: string, part: string])[] = [
  ['FJ1451', 'rib-muscles'],
  ['FJ1454', 'rib-muscles'],
  ['FJ1455', 'rib-muscles'],
  ['FJ1543', 'back-muscles'],
]
