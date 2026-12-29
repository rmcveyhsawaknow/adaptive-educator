// Which piece of BodyParts3D belongs to which organ of the study model body-and-organs, by its name in the archive.

/** The first part that fits takes the piece. What has to do with reproduction is left out: docs/design/art-direction.md. */
export const ORGANS: [part: string, names: RegExp][] = [
  // Head
  [
    'cerebrum',
    /gyrus$|^(left |right )?(occipital lobe|insula|superior parietal lobule)$|^white matter of (left|right) cerebral/,
  ],
  ['cerebellum', /^cerebellum$/],
  ['brain-stem', /^(midbrain|peduncle of midbrain|pons|medulla oblongata)$/],
  // Chest
  ['voice-box', /^(thyroid|cricoid) cartilage$|^epiglottis$|^(left |right )arytenoid cartilage$/],
  ['windpipe', /^trachea$|main bronchus|segmental bronchial tree$|lingular bronchial tree$/],
  ['heart', /^wall of (ventricle|(left|right) atrium)$/],
  // Belly
  ['gullet', /^esophagus$/],
  ['stomach', /^stomach$/],
  ['small-bowel', /^duodenum$|part of (jejunum|ileum)$/],
  ['large-bowel', /^(ascending|transverse|descending) colon$|^rectum$|^appendix$/],
  ['liver', /^hepatovenous segment|^caudate lobe of liver$/],
  ['gallbladder', /^gallbladder$/],
  ['pancreas', /^parenchyma of pancreas$/],
  ['spleen', /^spleen$/],
  ['kidneys', /^(left|right) kidney$/],
  ['adrenal-glands', /^(left|right) adrenal gland$/],
  ['ureters', /^(left|right) ureter$/],
  ['bladder', /^urinary bladder$/],
  // Vessels
  ['lung-arteries', /^pulmonary trunk$|^(left|right) pulmonary artery$/],
  ['lung-veins', /^(left|right) (superior|inferior) pulmonary vein$/],
  [
    'arteries',
    /^(ascending|arch of|descending) aorta$|^brachiocephalic artery$|^celiac trunk$|^common hepatic artery$|^trunk of superior mesenteric artery$|^inferior mesenteric artery$|^(left|right) (common carotid|subclavian|renal|(common|external) iliac) artery$/,
  ],
  [
    'veins',
    /^(superior|inferior) vena cava$|^(left|right) (brachiocephalic|internal jugular|subclavian|renal|(common|external) iliac) vein$/,
  ],
  ['portal-vein', /^pre-hepatic portal vein$|^(superior|inferior) mesenteric vein$|^splenic vein$/],
]

/** The part for a name in the archive. */
export const organOf = (name: string): string | undefined =>
  ORGANS.find(([, names]) => names.test(name.toLowerCase().trim()))?.[0]
