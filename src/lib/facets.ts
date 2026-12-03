import type { FacetKey } from './data/types'

/** Display label of each cross-filter facet (facet menus, filter chips, selection bar). */
export const FACET_LABEL: Record<FacetKey, string> = {
  specifier: 'Specifier',
  phylum: 'Phylum',
  type: 'Type',
  confidence: 'Confidence',
  func_class: 'Function class',
}
