/**
 * Maps backend lead payloads to the existing Leads UI model.
 */

import type {
  BackendLead,
  BackendLeadEmployeeBrief,
  BackendLeadPriority,
  BackendLeadStatus,
  CreateLeadBody,
  UpdateLeadBody,
} from '../api/leadsApi.types'
import type { Lead, LeadInput, LeadPriority, LeadStatus } from '../types/lead'

const STATUS_TO_UI: Record<BackendLeadStatus, LeadStatus> = {
  NEW: 'New',
  CONTACTED: 'Contacted',
  QUALIFIED: 'Qualified',
  PROPOSAL: 'Proposal',
  NEGOTIATION: 'Negotiation',
  WON: 'Won',
  LOST: 'Lost',
}

const STATUS_TO_API: Record<LeadStatus, BackendLeadStatus> = {
  New: 'NEW',
  Contacted: 'CONTACTED',
  Qualified: 'QUALIFIED',
  Proposal: 'PROPOSAL',
  Negotiation: 'NEGOTIATION',
  Won: 'WON',
  Lost: 'LOST',
}

const PRIORITY_TO_UI: Record<BackendLeadPriority, LeadPriority> = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
}

const PRIORITY_TO_API: Record<LeadPriority, BackendLeadPriority> = {
  Low: 'LOW',
  Medium: 'MEDIUM',
  High: 'HIGH',
}

export function leadStatusToApi(status: LeadStatus): BackendLeadStatus {
  return STATUS_TO_API[status]
}

export function leadPriorityToApi(priority: LeadPriority): BackendLeadPriority {
  return PRIORITY_TO_API[priority]
}

export function leadStatusFromApi(status: BackendLeadStatus): LeadStatus {
  return STATUS_TO_UI[status] ?? 'New'
}

export function leadPriorityFromApi(priority: BackendLeadPriority): LeadPriority {
  return PRIORITY_TO_UI[priority] ?? 'Medium'
}

function employeeDisplayName(employee: BackendLeadEmployeeBrief | null): string | null {
  if (!employee) return null
  const name = `${employee.firstName} ${employee.lastName}`.trim()
  if (employee.employeeCode && name) return `${employee.employeeCode} — ${name}`
  return name || employee.employeeCode || employee.id
}

function displayEmail(email: string | null | undefined): string {
  if (!email?.trim()) return ''
  if (email.toLowerCase().endsWith('@leads.local')) return ''
  return email
}

function displayPhone(phone: string | null | undefined): string {
  if (!phone?.trim()) return ''
  const digits = phone.replace(/\D/g, '')
  if (!digits || /^0+$/.test(digits)) return ''
  return phone
}

export function mapBackendLeadToUi(row: BackendLead): Lead {
  return {
    id: row.id,
    leadName: row.fullName,
    companyName: row.companyName ?? '',
    contactPerson: row.fullName,
    email: displayEmail(row.email),
    phone: displayPhone(row.phone),
    website: '',
    industry: '',
    companySize: '',
    position: row.position ?? '',
    vacancy: row.vacancy ?? '',
    remarks: row.remarks ?? '',
    leadDate: row.leadDate,
    callStatusId: row.callStatus?.id ?? null,
    callStatusName: row.callStatus?.name ?? null,
    callStatusCode: row.callStatus?.code ?? null,
    callbackDate: row.callbackDate ?? null,
    jdCount: row.jdCount ?? 0,
    sheetSource: row.sheetSource ?? null,
    source: row.source.name,
    sourceId: row.source.id,
    category: row.category?.name ?? '',
    categoryId: row.category?.id ?? null,
    priority: leadPriorityFromApi(row.priority),
    status: leadStatusFromApi(row.status),
    estimatedValue: row.estimatedValue,
    attachmentUrl: row.attachmentUrl,
    assignedEmployeeId: row.assignedEmployee?.id ?? null,
    assignedEmployeeName: employeeDisplayName(row.assignedEmployee) ?? null,
    assignedByEmployeeId: row.assignedByEmployee?.id ?? null,
    // Only show Assigned by after a real assign action (not import actor).
    assignedByEmployeeName:
      employeeDisplayName(row.assignedByEmployee ?? null) ??
      (row.assignedByUser ? row.assignedByUser.email : null),
    createdByEmployeeId: row.createdByEmployee?.id ?? null,
    createdByEmployeeName:
      employeeDisplayName(row.createdByEmployee ?? null) ??
      row.createdByUser?.email ??
      null,
    description: row.remarks ?? '',
    requirements: '',
    notes: (row.notes ?? []).map((note) => ({
      id: note.id,
      text: note.body,
      authorName: note.createdByUser.email,
      createdAt:
        typeof note.createdAt === 'string' ? note.createdAt : new Date(note.createdAt).toISOString(),
    })),
    activities: [],
    attachments: row.attachmentUrl
      ? [
          {
            id: `${row.id}-attachment`,
            fileName: row.attachmentUrl,
            uploadedAt:
              typeof row.updatedAt === 'string'
                ? row.updatedAt
                : new Date(row.updatedAt).toISOString(),
            uploadedBy: row.createdByUser.email,
          },
        ]
      : [],
    createdAt:
      typeof row.createdAt === 'string' ? row.createdAt : new Date(row.createdAt).toISOString(),
    updatedAt:
      typeof row.updatedAt === 'string' ? row.updatedAt : new Date(row.updatedAt).toISOString(),
  }
}

export function buildCreateLeadBody(input: LeadInput): CreateLeadBody {
  const body: CreateLeadBody = {
    email: input.email.trim().toLowerCase(),
    phone: input.phone.trim(),
    sourceId: (input.sourceId ?? '').trim(),
    priority: leadPriorityToApi(input.priority),
  }
  const fullName = input.leadName.trim()
  if (fullName) body.fullName = fullName
  const company = input.companyName.trim()
  if (company) body.companyName = company
  if (input.position.trim()) body.position = input.position.trim()
  if (input.vacancy.trim()) body.vacancy = input.vacancy.trim()
  const remarks = input.remarks.trim() || input.description.trim()
  if (remarks) body.remarks = remarks
  if (input.leadDate?.trim()) body.leadDate = input.leadDate.trim()
  if (input.callStatusId?.trim()) body.callStatusId = input.callStatusId.trim()
  if (input.callbackDate?.trim()) body.callbackDate = input.callbackDate.trim()
  if (input.categoryId?.trim()) body.categoryId = input.categoryId.trim()
  if (input.estimatedValue?.trim()) {
    const value = Number.parseInt(input.estimatedValue.replace(/\D/g, ''), 10)
    if (Number.isFinite(value) && value >= 0) body.estimatedValue = value
  }
  if (input.attachmentUrl?.trim()) body.attachmentUrl = input.attachmentUrl.trim()
  return body
}

export function buildUpdateLeadBody(input: LeadInput): UpdateLeadBody {
  const body: UpdateLeadBody = {
    fullName: input.leadName.trim(),
    email: input.email.trim().toLowerCase(),
    phone: input.phone.trim(),
    companyName: input.companyName.trim() || null,
    position: input.position.trim() || null,
    vacancy: input.vacancy.trim() || null,
    remarks: (input.remarks.trim() || input.description.trim()) || null,
    leadDate: input.leadDate?.trim() || null,
    callStatusId: input.callStatusId?.trim() ? input.callStatusId.trim() : null,
    callbackDate: input.callbackDate?.trim() || undefined,
    sourceId: (input.sourceId ?? '').trim() || undefined,
    categoryId: input.categoryId?.trim() ? input.categoryId.trim() : null,
    attachmentUrl: input.attachmentUrl?.trim() ? input.attachmentUrl.trim() : null,
  }
  if (input.estimatedValue?.trim()) {
    const value = Number.parseInt(input.estimatedValue.replace(/\D/g, ''), 10)
    if (Number.isFinite(value) && value >= 0) body.estimatedValue = value
    else body.estimatedValue = null
  } else {
    body.estimatedValue = null
  }
  return body
}
