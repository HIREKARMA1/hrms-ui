/**
 * Picklists for lead forms. Sources/categories come from the live API.
 */

export const LEAD_STATUSES = [
  'New',
  'Contacted',
  'Qualified',
  'Proposal',
  'Negotiation',
  'Won',
  'Lost',
] as const

export const LEAD_PRIORITIES = ['High', 'Medium', 'Low'] as const