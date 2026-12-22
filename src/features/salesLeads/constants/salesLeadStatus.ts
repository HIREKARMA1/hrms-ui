import type {
  SalesLeadActivityType,
  SalesLeadStatus,
} from '../api/salesLeadsApi.types'

/** Display order; matches the status dropdown in the Sales sheet. NEW = not called yet. */
export const SALES_LEAD_STATUS_ORDER: readonly SalesLeadStatus[] = [
  'NEW',
  'NOT_INTERESTED',
  'DOES_NOT_EXIST',
  'RNR',
  'SWITCH_OFF',
  'DISCUSS_WITH_PARENTS',
  'DISCONNECT_CALL',
  'REPEATED_LEAD',
  'INTERESTED',
  'MONEY_RECEIVED',
  'CALL_WAITING',
  'FORWARD_TO_VOICE_MAIL',
  'DIRECT_NEEDED_PLACEMENT',
  'BUSY',
  'DETAILS_SENT',
  'ALREADY_IN_COMPANY',
  'ALREADY_IN_COURSE',
  'BUSY_OUTSIDE',
  'OUT_OF_NETWORK_COVERAGE',
  'CALL_NOT_CONNECTED',
  'NO_INCOMING',
  'FOLLOW_UP',
]

/** Statuses a user can pick; NEW is only the initial state. */
export const SELECTABLE_SALES_LEAD_STATUSES = SALES_LEAD_STATUS_ORDER.filter((status) => status !== 'NEW')

export const CONVERTED_SALES_LEAD_STATUS: SalesLeadStatus = 'MONEY_RECEIVED'
export const FOLLOW_UP_SALES_LEAD_STATUS: SalesLeadStatus = 'FOLLOW_UP'

export const CLOSED_SALES_LEAD_STATUSES: readonly SalesLeadStatus[] = [
  'MONEY_RECEIVED',
  'NOT_INTERESTED',
  'DOES_NOT_EXIST',
  'REPEATED_LEAD',
  'ALREADY_IN_COMPANY',
  'ALREADY_IN_COURSE',
]

export const LOST_SALES_LEAD_STATUSES = CLOSED_SALES_LEAD_STATUSES.filter(
  (status) => status !== CONVERTED_SALES_LEAD_STATUS,
)

/** Colours copied from the Sales sheet chips. `chart` is the strong colour for bars and dots. */
export const SALES_LEAD_STATUS_META: Record<SalesLeadStatus, { label: string; bg: string; fg: string; chart: string }> = {
  NEW: { label: 'New', bg: '#E0F2FE', fg: '#0369A1', chart: '#0EA5E9' },
  NOT_INTERESTED: { label: 'Not Interested', bg: '#473821', fg: '#FFFFFF', chart: '#473821' },
  DOES_NOT_EXIST: { label: "Doesn't Exist", bg: '#E6CFF2', fg: '#5A3286', chart: '#9B6CC4' },
  RNR: { label: 'RNR', bg: '#FFCFC9', fg: '#B10202', chart: '#E25B4F' },
  SWITCH_OFF: { label: 'Switch Off', bg: '#FFC8AA', fg: '#753800', chart: '#F08A4B' },
  DISCUSS_WITH_PARENTS: { label: 'Discuss With Parents', bg: '#D4EDBC', fg: '#11734B', chart: '#6DBA4F' },
  DISCONNECT_CALL: { label: 'Disconnect Call', bg: '#FFE5A0', fg: '#473821', chart: '#E8B93A' },
  REPEATED_LEAD: { label: 'Repeated Lead', bg: '#C6DBE1', fg: '#215A6C', chart: '#5F93A3' },
  INTERESTED: { label: 'Interested', bg: '#11734B', fg: '#FFFFFF', chart: '#11734B' },
  MONEY_RECEIVED: { label: 'Money Received', bg: '#753800', fg: '#FFFFFF', chart: '#753800' },
  CALL_WAITING: { label: 'Call Waiting', bg: '#E8EAED', fg: '#3C4043', chart: '#9AA0A6' },
  FORWARD_TO_VOICE_MAIL: { label: 'Forward to Voice Mail', bg: '#D4EDBC', fg: '#11734B', chart: '#8BC96B' },
  DIRECT_NEEDED_PLACEMENT: { label: 'Direct Needed Placement', bg: '#BFE1F6', fg: '#0A53A8', chart: '#3D8FD1' },
  BUSY: { label: 'Busy', bg: '#BFE1F6', fg: '#0A53A8', chart: '#62A8E0' },
  DETAILS_SENT: { label: 'Details Sent', bg: '#E8EAED', fg: '#3C4043', chart: '#7D8389' },
  ALREADY_IN_COMPANY: { label: 'Already in a Company', bg: '#B10202', fg: '#FFFFFF', chart: '#B10202' },
  ALREADY_IN_COURSE: { label: 'Already in a Course', bg: '#5A3286', fg: '#FFFFFF', chart: '#5A3286' },
  BUSY_OUTSIDE: { label: 'Busy Outside', bg: '#E6CFF2', fg: '#5A3286', chart: '#B98AD6' },
  OUT_OF_NETWORK_COVERAGE: { label: 'Out of Network Coverage', bg: '#E8EAED', fg: '#3C4043', chart: '#B0B5BA' },
  CALL_NOT_CONNECTED: { label: 'Call Not Connected', bg: '#22E05A', fg: '#0B3D1A', chart: '#16B847' },
  NO_INCOMING: { label: 'No Incoming', bg: '#FFC8AA', fg: '#753800', chart: '#F4A57A' },
  FOLLOW_UP: { label: 'Follow Up', bg: '#5A3286', fg: '#FFFFFF', chart: '#7A4BB0' },
}

export const SALES_LEAD_ACTIVITY_LABEL: Record<SalesLeadActivityType, string> = {
  CREATED: 'Lead created',
  UPDATED: 'Details updated',
  ASSIGNED: 'Assigned',
  REASSIGNED: 'Reassigned',
  UNASSIGNED: 'Unassigned',
  STATUS_CHANGED: 'Status changed',
  NOTE_ADDED: 'Note added',
  FOLLOW_UP_SCHEDULED: 'Follow-up scheduled',
}

export function isClosedSalesLeadStatus(status: SalesLeadStatus): boolean {
  return CLOSED_SALES_LEAD_STATUSES.includes(status)
}
