export type BackendLeadCallStatus = {
  id: string
  code: string
  name: string
  description: string | null
  sortOrder: number
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export type LeadCallStatusesPage = {
  items: BackendLeadCallStatus[]
}

export type ListLeadCallStatusesArgs = {
  isActive?: boolean
}

export type CreateLeadCallStatusBody = {
  code: string
  name: string
  description?: string
  sortOrder?: number
  isActive?: boolean
}

export type UpdateLeadCallStatusBody = {
  name?: string
  description?: string | null
  sortOrder?: number
  isActive?: boolean
}
