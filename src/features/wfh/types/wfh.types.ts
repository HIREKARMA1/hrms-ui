export type WfhScope = 'ALL' | 'DEPARTMENTS' | 'EMPLOYEES'

export type WfhRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED'

export type WfhSource = 'DAY' | 'REQUEST'

export interface WfhDay {
  id: string
  date: string
  reason: string
  scope: WfhScope
  isActive: boolean
  departments: { id: string; name: string }[]
  employees: { id: string; employeeCode: string; name: string }[]
  createdBy: { id: string; name: string }
  createdAt: string
}

export interface WfhDayBody {
  date: string
  reason: string
  scope: WfhScope
  departmentIds?: string[]
  employeeIds?: string[]
}

export interface WfhDaysQuery {
  fromDate?: string
  toDate?: string
  includeInactive?: boolean
}

export interface WfhRequest {
  id: string
  employeeId: string
  employeeCode: string
  employeeName: string
  departmentName: string | null
  startDate: string
  endDate: string
  reason: string
  checkIn: string | null
  checkOut: string | null
  status: WfhRequestStatus
  requestedBy: { id: string; name: string }
  requestedAt: string
  reviewedBy: { id: string; name: string } | null
  reviewedAt: string | null
  reviewReason: string | null
}

export interface WfhRequestList {
  items: WfhRequest[]
  pagination: { page: number; limit: number; total: number; totalPages: number }
}

export interface WfhRequestsQuery {
  status?: WfhRequestStatus
  page?: number
  limit?: number
}

export interface CreateWfhRequestBody {
  startDate: string
  endDate: string
  reason: string
  /** HH:mm — required when any date is in the past. */
  checkIn?: string
  checkOut?: string
}

export interface WebPunch {
  id: string
  date: string
  type: 'IN' | 'OUT'
  /** Local ISO time with offset. */
  punchTime: string
  source: 'WEB' | 'WFH_REQUEST' | 'CLIENT_LOCATION'
  /** Camera photo taken with the punch. */
  photoUrl?: string | null
}

/** Why web check-in is open today: a WFH day, or a client-location employee's working day. */
export type WebPunchMode = 'WFH' | 'CLIENT_LOCATION'

export interface WfhToday {
  date: string
  /** Null when web check-in is not available today. */
  mode?: WebPunchMode | null
  isWfh: boolean
  source: WfhSource | null
  reason: string | null
  checkIn: WebPunch | null
  checkOut: WebPunch | null
}
