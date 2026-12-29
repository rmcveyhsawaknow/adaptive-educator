import { BUILDING_BAYS, BUILDING_MODELS, BUILDING_VIEWS } from './workshop-building'
import { CARPENTRY_BAYS, CARPENTRY_MODELS, CARPENTRY_VIEWS } from './workshop-carpentry'

// The bays for the building trades, at the left end of the workshop.

export const SITE_BAYS = { ...CARPENTRY_BAYS, ...BUILDING_BAYS }
export const SITE_MODELS = { ...BUILDING_MODELS, ...CARPENTRY_MODELS }
export const SITE_VIEWS = { ...BUILDING_VIEWS, ...CARPENTRY_VIEWS }
