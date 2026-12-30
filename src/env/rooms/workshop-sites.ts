import { BUILDING_BAYS, BUILDING_MODELS, BUILDING_VIEWS } from './workshop-building'
import { CARPENTRY_BAYS, CARPENTRY_MODELS, CARPENTRY_VIEWS } from './workshop-carpentry'
import { WAREHOUSE_BAYS, WAREHOUSE_MODELS, WAREHOUSE_VIEWS } from './workshop-warehouse'

// The bays for the building trades and the warehouse, at the left end of the workshop.

export const SITE_BAYS = { ...WAREHOUSE_BAYS, ...CARPENTRY_BAYS, ...BUILDING_BAYS }
export const SITE_MODELS = { ...BUILDING_MODELS, ...CARPENTRY_MODELS, ...WAREHOUSE_MODELS }
export const SITE_VIEWS = { ...BUILDING_VIEWS, ...CARPENTRY_VIEWS, ...WAREHOUSE_VIEWS }
