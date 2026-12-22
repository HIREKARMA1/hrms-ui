/**
 * Create / edit lead against the live leads API contracts.
 */

import { useEffect, useMemo, useState, type ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuthenticatedUser } from '@/features/auth/hooks/useAuthenticatedUser'
import { EMPLOYEE_MAX_TAKE, useListEmployeesQuery } from '@/features/employees/api/employeesApi'
import { useOptionalFeatureAccess } from '@/features/rbac/hooks/useFeatureAccess'
import { getApiErrorMessage } from '@/services/api/errors'
import { cn } from '@/lib/utils'

import { useListLeadCallStatusesQuery } from '../api/leadCallStatusesApi'
import { useListLeadCategoriesQuery } from '../api/leadCategoriesApi'
import { useListLeadSourcesQuery } from '../api/leadSourcesApi'
import { LEAD_PRIORITIES } from '../constants/leadOptions'
import { useLeads } from '../hooks/useLeads'
import type { Lead, LeadInput } from '../types/lead'
import { CALLBACK_DATE_REQUIRED, FUTURE_HIRING_CODE } from '../utils/leadCallback'
import { emptyLeadInput, leadToInput } from '../utils/leadForm'
import { JD_RECEIVED_CODE } from './jd/leadJdUtils'
import { CallbackDateField } from './shared/CallbackDateField'
import {
  LEADS_DIALOG_HEADER_BAND,
  LEADS_DIALOG_SHELL,
} from './shared/leadsUi'
import {
  PayrollDialogBody,
  PayrollDialogCloseButton,
  PayrollDialogContent,
  PayrollDialogFooter,
  PayrollDialogHeader,
  PayrollDialogOverlay,
  PayrollDialogPortal,
  PayrollDialogRoot,
} from '@/features/payroll/components/shared/PayrollDialog'

type LeadFormDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  mode: 'create' | 'edit'
  initial?: Lead | null
  onSaved: (lead: Lead) => void
  defaultAssigneeId?: string
}

const selectClass =
  'mt-1 h-10 w-full rounded-xl border border-hrms-border bg-white px-3 text-sm text-hrms-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hrms-focus'

const JD_MISSING_MESSAGE =
  'JD Received needs the JD. Save the lead first, then use the 3-dot menu → Change status (or Upload JD) to attach it.'

const ASSIGNER_ROLES = new Set(['SUPER_ADMIN', 'HR_ADMIN', 'MANAGER'])

export function LeadFormDialog({
  open,
  onOpenChange,
  mode,
  initial,
  onSaved,
  defaultAssigneeId,
}: LeadFormDialogProps) {
  const { createLead, updateLead, checkDuplicates } = useLeads()
  const { canAccess } = useOptionalFeatureAccess()
  const { user } = useAuthenticatedUser()
  const canAssign =
    canAccess('leads.assign') && (user?.roles ?? []).some((role) => ASSIGNER_ROLES.has(role))
  const canListEmployees = Boolean(user?.permissions?.includes('employees:read'))

  const { data: sourcesPage } = useListLeadSourcesQuery({ isActive: true }, { skip: !open })
  const { data: categoriesPage } = useListLeadCategoriesQuery({ isActive: true }, { skip: !open })
  const { data: callStatusesPage } = useListLeadCallStatusesQuery(
    { isActive: true },
    { skip: !open },
  )
  const { data: employeesPage } = useListEmployeesQuery(
    { skip: 0, take: EMPLOYEE_MAX_TAKE },
    { skip: !open || !canAssign || !canListEmployees },
  )

  const sources = sourcesPage?.items ?? []
  const categories = categoriesPage?.items ?? []
  const callStatuses = callStatusesPage?.items ?? []
  const selfEmployeeId = user?.employeeId ?? null
  const assignees = useMemo(() => {
    const rows = (employeesPage?.items ?? []).map((item) => ({
      id: item.server.id,
      name: `${item.profile.firstName} ${item.profile.lastName}`.trim() || item.server.employeeCode,
    }))
    if (selfEmployeeId && !rows.some((row) => row.id === selfEmployeeId)) {
      rows.unshift({ id: selfEmployeeId, name: 'Me' })
    }
    return rows
  }, [employeesPage?.items, selfEmployeeId])

  const [draft, setDraft] = useState<LeadInput>(emptyLeadInput())
  const selectedCallStatus = callStatuses.find((item) => item.id === draft.callStatusId)
  const jdMissing =
    selectedCallStatus?.code === JD_RECEIVED_CODE &&
    draft.callStatusId !== (initial?.callStatusId ?? null) &&
    (initial?.jdCount ?? 0) === 0
  const needsCallback = selectedCallStatus?.code === FUTURE_HIRING_CODE
  const [dupWarning, setDupWarning] = useState<string | null>(null)
  const [dupBlocked, setDupBlocked] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (open) {
      setDraft(
        initial
          ? leadToInput(initial)
          : {
              ...emptyLeadInput(),
              assignedEmployeeId: defaultAssigneeId ?? null,
            },
      )
      setDupWarning(null)
      setDupBlocked(false)
      setError(null)
    }
  }, [open, initial, defaultAssigneeId])

  useEffect(() => {
    if (!open) return
    const handle = window.setTimeout(async () => {
      if (
        !draft.email.trim() &&
        !draft.phone.trim() &&
        !(draft.companyName.trim() && draft.position.trim())
      ) {
        setDupWarning(null)
        setDupBlocked(false)
        return
      }
      try {
        const matches = await checkDuplicates(
          {
            email: draft.email,
            phone: draft.phone,
            companyName: draft.companyName,
            position: draft.position,
          },
          initial?.id,
        )
        if (matches.length) {
          const foreign = matches.some((m) =>
            m.reasons.some((r) => r.includes('owned by another')),
          )
          setDupBlocked(mode === 'create' && foreign)
          setDupWarning(
            `${foreign ? 'Blocked — owned by another user. ' : ''}Possible duplicate: ${matches
              .map((m) => `${m.lead.leadName} (${m.reasons.join(', ') || 'match'})`)
              .join('; ')}`,
          )
        } else {
          setDupWarning(null)
          setDupBlocked(false)
        }
      } catch {
        setDupWarning(null)
        setDupBlocked(false)
      }
    }, 400)
    return () => window.clearTimeout(handle)
  }, [
    open,
    draft.email,
    draft.phone,
    draft.companyName,
    draft.position,
    checkDuplicates,
    initial?.id,
    mode,
  ])

  function patch<K extends keyof LeadInput>(key: K, value: LeadInput[K]) {
    setDraft((current) => ({ ...current, [key]: value }))
  }

  async function handleSubmit() {
    if (!draft.email.trim() || !draft.phone.trim()) {
      setError('Email and phone are required.')
      return
    }
    if (!draft.sourceId.trim()) {
      setError('Lead source is required.')
      return
    }
    if (mode === 'create' && dupBlocked) {
      setError('Cannot create — another user already owns this lead.')
      return
    }
    if (jdMissing) {
      setError(JD_MISSING_MESSAGE)
      return
    }
    if (needsCallback && !draft.callbackDate) {
      setError(CALLBACK_DATE_REQUIRED)
      return
    }
    setSaving(true)
    setError(null)
    try {
      const draftForSave: LeadInput = {
        ...draft,
        leadName: draft.companyName.trim() || draft.leadName.trim(),
        remarks: draft.remarks || draft.description,
        description: draft.remarks || draft.description,
      }
      // Without assign rights the lead stays unassigned (pool) on create and keeps its owner on edit.
      const payload: LeadInput = canAssign
        ? { ...draftForSave, assignedEmployeeId: draft.assignedEmployeeId ?? null }
        : { ...draftForSave, assignedEmployeeId: null }
      const saved =
        mode === 'edit' && initial
          ? await updateLead(initial.id, payload)
          : await createLead(payload)
      onSaved(saved)
      onOpenChange(false)
    } catch (cause) {
      setError(getApiErrorMessage(cause, cause instanceof Error ? cause.message : 'Save failed'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <PayrollDialogRoot open={open} onOpenChange={onOpenChange}>
      <PayrollDialogPortal>
        <PayrollDialogOverlay />
        <PayrollDialogContent
          size="md"
          className={cn('flex max-h-[min(90vh,760px)] flex-col p-0', LEADS_DIALOG_SHELL)}
        >
          <div className={LEADS_DIALOG_HEADER_BAND}>
            <PayrollDialogHeader
              title={mode === 'create' ? 'Create lead' : `Edit lead — ${initial?.id ?? ''}`}
              description="Company, position, call status, and contact details."
            />
          </div>
          <PayrollDialogBody className="space-y-4">
            {dupWarning ? (
              <p
                className={cn(
                  'rounded-lg border px-3 py-2 text-xs',
                  dupBlocked
                    ? 'border-red-200 bg-red-50 text-red-900'
                    : 'border-amber-200 bg-amber-50 text-amber-900',
                )}
              >
                {dupWarning}
              </p>
            ) : null}
            {error ? <p className="text-sm text-hrms-danger">{error}</p> : null}
            <Field label="Company name" id="company-name">
              <Input
                id="company-name"
                value={draft.companyName}
                onChange={(e) => patch('companyName', e.target.value)}
                autoFocus
              />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Position / vacancy role" id="position">
                <Input
                  id="position"
                  value={draft.position}
                  onChange={(e) => patch('position', e.target.value)}
                />
              </Field>
              <Field label="Vacancy" id="vacancy">
                <Input
                  id="vacancy"
                  value={draft.vacancy}
                  onChange={(e) => patch('vacancy', e.target.value)}
                />
              </Field>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Email" id="email">
                <Input
                  id="email"
                  type="email"
                  value={draft.email}
                  onChange={(e) => patch('email', e.target.value)}
                />
              </Field>
              <Field label="Phone" id="phone">
                <Input
                  id="phone"
                  value={draft.phone}
                  onChange={(e) => patch('phone', e.target.value)}
                />
              </Field>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <SelectField
                label="Source"
                value={draft.sourceId}
                onChange={(v) => {
                  const match = sources.find((item) => item.id === v)
                  patch('sourceId', v)
                  patch('source', match?.name ?? '')
                }}
              >
                <option value="">
                  {sources.length === 0 ? 'No sources — use Add source first' : 'Select source'}
                </option>
                {sources.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </SelectField>
              <SelectField
                label="Category"
                value={draft.categoryId ?? ''}
                onChange={(v) => {
                  const match = categories.find((item) => item.id === v)
                  patch('categoryId', v || null)
                  patch('category', match?.name ?? '')
                }}
              >
                <option value="">None</option>
                {categories.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </SelectField>
              <SelectField
                label="Status"
                value={draft.callStatusId ?? ''}
                onChange={(v) => {
                  const match = callStatuses.find((item) => item.id === v)
                  patch('callStatusId', v || null)
                  patch('callStatusName', match?.name ?? null)
                }}
              >
                <option value="">None</option>
                {callStatuses.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </SelectField>
              {needsCallback ? (
                <div className="sm:col-span-2">
                  <CallbackDateField
                    id="form-callback-date"
                    value={draft.callbackDate ?? ''}
                    onChange={(value) => patch('callbackDate', value || null)}
                    disabled={saving}
                  />
                </div>
              ) : null}
              {jdMissing ? (
                <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 sm:col-span-2">
                  {JD_MISSING_MESSAGE}
                </p>
              ) : null}
              <SelectField
                label="Priority"
                value={draft.priority}
                onChange={(v) => patch('priority', v as LeadInput['priority'])}
              >
                {LEAD_PRIORITIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </SelectField>
              <Field label="Lead date" id="lead-date">
                <Input
                  id="lead-date"
                  type="date"
                  value={draft.leadDate ?? ''}
                  onChange={(e) => patch('leadDate', e.target.value || null)}
                />
              </Field>
              <Field label="Estimated value" id="estimated-value">
                <Input
                  id="estimated-value"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  placeholder="Whole number only"
                  value={draft.estimatedValue ?? ''}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, '')
                    patch('estimatedValue', digits || null)
                  }}
                />
              </Field>
            </div>
            {canAssign ? (
              <Field label="Assigned to" id="assignee">
                <select
                  id="assignee"
                  className={selectClass}
                  value={draft.assignedEmployeeId ?? ''}
                  onChange={(e) => patch('assignedEmployeeId', e.target.value || null)}
                >
                  <option value="">
                    {mode === 'create' ? 'Unassigned (pool)' : 'Keep current owner'}
                  </option>
                  {assignees.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </Field>
            ) : mode === 'create' ? (
              <p className="rounded-lg bg-hrms-muted-bg/60 px-3 py-2 text-xs text-hrms-text-secondary">
                New leads go to the unassigned pool and stay in My Leads as created by you.
              </p>
            ) : null}
            <Field label="Remarks" id="remarks">
              <textarea
                id="remarks"
                rows={3}
                className={`${selectClass} h-auto py-2`}
                value={draft.remarks || draft.description}
                onChange={(e) => {
                  patch('remarks', e.target.value)
                  patch('description', e.target.value)
                }}
              />
            </Field>
          </PayrollDialogBody>
          <PayrollDialogFooter>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                disabled={saving || (mode === 'create' && dupBlocked) || jdMissing}
                onClick={() => void handleSubmit()}
              >
                {mode === 'create' ? 'Create lead' : 'Save changes'}
              </Button>
            </div>
          </PayrollDialogFooter>
          <PayrollDialogCloseButton />
        </PayrollDialogContent>
      </PayrollDialogPortal>
    </PayrollDialogRoot>
  )
}

function Field({
  label,
  id,
  children,
}: {
  label: string
  id: string
  children: ReactNode
}) {
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <div className="mt-1">{children}</div>
    </div>
  )
}

function SelectField({
  label,
  value,
  onChange,
  children,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  children: ReactNode
}) {
  const id = `select-${label.replace(/\s/g, '-').toLowerCase()}`
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <select id={id} className={selectClass} value={value} onChange={(e) => onChange(e.target.value)}>
        {children}
      </select>
    </div>
  )
}
