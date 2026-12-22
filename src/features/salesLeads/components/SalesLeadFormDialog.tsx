import { AlertTriangle, Loader2 } from 'lucide-react'
import { useEffect, useState, type FormEvent, type ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { APP_BANNER_ERROR, APP_BANNER_WARN } from '@/components/design/appUi'
import { LEADS_FILTER_SELECT, LEADS_SECONDARY_BUTTON } from '@/features/leads/components/shared/leadsUi'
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
import { getApiErrorMessage } from '@/services/api/errors'
import { cn } from '@/lib/utils'

import {
  useCheckSalesLeadDuplicatesMutation,
  useCreateSalesLeadMutation,
  useGetSalesLeadAssigneesQuery,
  useUpdateSalesLeadMutation,
} from '../api/salesLeadsApi'
import type {
  SalesLead,
  SalesLeadDuplicate,
  SalesLeadFields,
  SalesLeadMeta,
} from '../api/salesLeadsApi.types'
import { SalesLeadStatusBadge } from './SalesLeadStatusBadge'

type FormState = Record<keyof SalesLeadFields, string> & {
  departmentId: string
  assignedEmployeeId: string
}

const EMPTY_FORM: FormState = {
  fullName: '',
  email: '',
  phone: '',
  college: '',
  degree: '',
  passoutYear: '',
  interestedRoles: '',
  resumeUrl: '',
  jobSearchSince: '',
  preferredLocation: '',
  interviewsAttended: '',
  callResponse: '',
  callsMadeBy: '',
  additionalRemarks: '',
  departmentId: '',
  assignedEmployeeId: '',
}

const TEXT_FIELDS: Array<{
  key: keyof SalesLeadFields
  label: string
  placeholder?: string
  type?: string
  wide?: boolean
}> = [
  { key: 'college', label: 'College', placeholder: 'e.g. Utkal University' },
  { key: 'degree', label: 'Degree', placeholder: 'e.g. BTech, MCA' },
  { key: 'passoutYear', label: 'Passout year', placeholder: 'e.g. 2025', type: 'number' },
  { key: 'interestedRoles', label: 'Interested roles', placeholder: 'e.g. Web Developer' },
  { key: 'preferredLocation', label: 'Preferred location', placeholder: 'e.g. Bhubaneswar' },
  { key: 'jobSearchSince', label: 'Job search since', placeholder: 'e.g. 3 months' },
  { key: 'interviewsAttended', label: 'Interviews attended', placeholder: 'e.g. 2' },
  { key: 'callsMadeBy', label: 'Calls made by', placeholder: 'Caller name' },
  { key: 'callResponse', label: 'Call response', placeholder: 'e.g. Rnr, Interested' },
  {
    key: 'resumeUrl',
    label: 'Resume link',
    placeholder: 'https://…',
    type: 'url',
    wide: true,
  },
]

function fromLead(lead: SalesLead): FormState {
  return {
    fullName: lead.fullName,
    email: lead.email ?? '',
    phone: lead.phone ?? '',
    college: lead.college ?? '',
    degree: lead.degree ?? '',
    passoutYear: lead.passoutYear ? String(lead.passoutYear) : '',
    interestedRoles: lead.interestedRoles ?? '',
    resumeUrl: lead.resumeUrl ?? '',
    jobSearchSince: lead.jobSearchSince ?? '',
    preferredLocation: lead.preferredLocation ?? '',
    interviewsAttended: lead.interviewsAttended ?? '',
    callResponse: lead.callResponse ?? '',
    callsMadeBy: lead.callsMadeBy ?? '',
    additionalRemarks: lead.additionalRemarks ?? '',
    departmentId: lead.department?.id ?? '',
    assignedEmployeeId: '',
  }
}

function validate(form: FormState): string | null {
  if (!form.fullName.trim()) return 'Name is required.'
  const email = form.email.trim()
  const phone = form.phone.trim()
  if (!email && !phone) return 'Provide a contact number or an email.'
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Enter a valid email address.'
  if (phone && phone.replace(/\D/g, '').length < 10) {
    return 'Contact number must contain at least 10 digits.'
  }
  if (form.passoutYear.trim()) {
    const year = Number(form.passoutYear)
    if (!Number.isInteger(year) || year < 1980 || year > 2100) return 'Passout year looks invalid.'
  }
  if (form.resumeUrl.trim() && !/^https?:\/\//i.test(form.resumeUrl.trim())) {
    return 'Resume link must start with http:// or https://.'
  }
  return null
}

function duplicatesFromError(error: unknown): SalesLeadDuplicate[] {
  if (typeof error !== 'object' || error === null || !('data' in error)) return []
  const data = (error as { data?: { duplicates?: SalesLeadDuplicate[] } }).data
  return Array.isArray(data?.duplicates) ? data.duplicates : []
}

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  meta: SalesLeadMeta
  lead?: SalesLead | null
  onSaved: (message: string, leadId: string) => void
}

export function SalesLeadFormDialog({ open, onOpenChange, meta, lead, onSaved }: Props) {
  const isEdit = Boolean(lead)
  const [form, setForm] = useState<FormState>(() =>
    lead ? fromLead(lead) : { ...EMPTY_FORM, departmentId: meta.departmentId ?? '' },
  )
  const [error, setError] = useState<string | null>(null)
  const [duplicateResult, setDuplicateResult] = useState<{
    key: string
    items: SalesLeadDuplicate[]
  }>({ key: '', items: [] })

  const [createLead, createState] = useCreateSalesLeadMutation()
  const [updateLead, updateState] = useUpdateSalesLeadMutation()
  const [checkDuplicates] = useCheckSalesLeadDuplicatesMutation()

  const isAdmin = meta.scope === 'all'
  const canPickAssignee = !isEdit && meta.capabilities.assign
  const assigneeDepartment = isAdmin ? form.departmentId || undefined : undefined
  const { data: assignees = [] } = useGetSalesLeadAssigneesQuery(
    assigneeDepartment ? { departmentId: assigneeDepartment } : undefined,
    { skip: !open || !canPickAssignee },
  )

  const trimmedEmail = form.email.trim()
  const trimmedPhone = form.phone.trim()
  const checkEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail) ? trimmedEmail.toLowerCase() : ''
  const checkPhone = trimmedPhone.replace(/\D/g, '').length >= 10 ? trimmedPhone : ''
  const duplicateKey = checkEmail || checkPhone ? `${checkEmail}|${checkPhone}` : ''
  const duplicates = duplicateKey && duplicateResult.key === duplicateKey ? duplicateResult.items : []

  useEffect(() => {
    if (!open || !duplicateKey) return
    const timer = window.setTimeout(() => {
      checkDuplicates({
        email: checkEmail || undefined,
        phone: checkPhone || undefined,
        excludeId: lead?.id,
      })
        .unwrap()
        .then((items) => setDuplicateResult({ key: duplicateKey, items }))
        .catch(() => setDuplicateResult({ key: duplicateKey, items: [] }))
    }, 450)
    return () => window.clearTimeout(timer)
  }, [open, duplicateKey, checkEmail, checkPhone, lead?.id, checkDuplicates])

  const set = (key: keyof FormState, value: string) => setForm((prev) => ({ ...prev, [key]: value }))
  const saving = createState.isLoading || updateState.isLoading

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const problem = validate(form)
    if (problem) {
      setError(problem)
      return
    }
    setError(null)
    const fields = {
      fullName: form.fullName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      college: form.college,
      degree: form.degree,
      passoutYear: form.passoutYear.trim(),
      interestedRoles: form.interestedRoles,
      resumeUrl: form.resumeUrl.trim(),
      jobSearchSince: form.jobSearchSince,
      preferredLocation: form.preferredLocation,
      interviewsAttended: form.interviewsAttended,
      callResponse: form.callResponse,
      callsMadeBy: form.callsMadeBy,
      additionalRemarks: form.additionalRemarks,
    }
    try {
      if (lead) {
        const body: Record<string, string | null> = { ...fields }
        if (isAdmin && form.departmentId !== (lead.department?.id ?? '')) {
          body.departmentId = form.departmentId || null
        }
        await updateLead({ id: lead.id, body }).unwrap()
        onSaved('Lead details updated.', lead.id)
      } else {
        const created = await createLead({
          ...fields,
          departmentId: isAdmin ? form.departmentId || undefined : undefined,
          assignedEmployeeId: form.assignedEmployeeId || undefined,
        }).unwrap()
        onSaved(`Lead "${created.fullName}" created.`, created.id)
      }
      onOpenChange(false)
    } catch (err) {
      const found = duplicatesFromError(err)
      if (found.length) setDuplicateResult({ key: duplicateKey, items: found })
      setError(getApiErrorMessage(err, 'Could not save the lead.'))
    }
  }

  return (
    <PayrollDialogRoot open={open} onOpenChange={onOpenChange}>
      <PayrollDialogPortal>
        <PayrollDialogOverlay />
        <PayrollDialogContent size="md" className="max-w-3xl">
          <PayrollDialogHeader
            title={isEdit ? 'Edit lead' : 'Add sales lead'}
            description={
              isEdit
                ? 'Update contact and profile details. Status and owner are changed from the lead activity panel.'
                : 'Capture a new prospect. Either a contact number or an email is required.'
            }
          />
          <PayrollDialogCloseButton />
          <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col" noValidate>
            <PayrollDialogBody>
              {error ? <p className={APP_BANNER_ERROR}>{error}</p> : null}
              {duplicates.length ? (
                <div className={APP_BANNER_WARN}>
                  <p className="flex items-center gap-2 font-semibold">
                    <AlertTriangle className="size-4" aria-hidden />
                    {duplicates.length === 1
                      ? 'A lead with this contact already exists'
                      : `${duplicates.length} leads with this contact already exist`}
                  </p>
                  <ul className="mt-2 space-y-1.5">
                    {duplicates.map((row) => (
                      <li key={row.id} className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-medium">{row.fullName}</span>
                        <span className="text-amber-800/80">
                          {[row.phone, row.email].filter(Boolean).join(' · ')}
                        </span>
                        <SalesLeadStatusBadge status={row.status} />
                        <span className="text-amber-800/80">
                          {row.assignedEmployeeName
                            ? `Owner: ${row.assignedEmployeeName}`
                            : 'Unassigned'}
                          {row.departmentName ? ` · ${row.departmentName}` : ''}
                        </span>
                        <span className="text-amber-800/70">
                          (matched on {row.matchReasons.join(' & ')})
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name" required className="sm:col-span-2">
                  <Input
                    value={form.fullName}
                    onChange={(e) => set('fullName', e.target.value)}
                    placeholder="Candidate name"
                    maxLength={200}
                    autoFocus
                  />
                </Field>
                <Field label="Contact number">
                  <Input
                    value={form.phone}
                    onChange={(e) => set('phone', e.target.value)}
                    placeholder="10-digit mobile number"
                    inputMode="tel"
                    maxLength={30}
                  />
                </Field>
                <Field label="Email">
                  <Input
                    type="email"
                    value={form.email}
                    onChange={(e) => set('email', e.target.value)}
                    placeholder="name@example.com"
                    maxLength={200}
                  />
                </Field>
                {TEXT_FIELDS.map((field) => (
                  <Field
                    key={field.key}
                    label={field.label}
                    className={field.wide ? 'sm:col-span-2' : undefined}
                  >
                    <Input
                      type={field.type ?? 'text'}
                      value={form[field.key]}
                      onChange={(e) => set(field.key, e.target.value)}
                      placeholder={field.placeholder}
                    />
                  </Field>
                ))}
                <Field label="Additional remarks" className="sm:col-span-2">
                  <Textarea
                    value={form.additionalRemarks}
                    onChange={(e) => set('additionalRemarks', e.target.value)}
                    rows={3}
                    maxLength={2000}
                    placeholder="Anything the caller should know"
                  />
                </Field>

                {isAdmin ? (
                  <Field label="Department">
                    <select
                      className={cn(LEADS_FILTER_SELECT, 'h-11 w-full sm:w-full')}
                      value={form.departmentId}
                      onChange={(e) => {
                        set('departmentId', e.target.value)
                        set('assignedEmployeeId', '')
                      }}
                    >
                      <option value="">No department (organisation pool)</option>
                      {meta.departments.map((department) => (
                        <option key={department.id} value={department.id}>
                          {department.name}
                        </option>
                      ))}
                    </select>
                  </Field>
                ) : null}

                {canPickAssignee ? (
                  <Field label="Assign to (optional)">
                    <select
                      className={cn(LEADS_FILTER_SELECT, 'h-11 w-full sm:w-full')}
                      value={form.assignedEmployeeId}
                      onChange={(e) => set('assignedEmployeeId', e.target.value)}
                    >
                      <option value="">Keep unassigned</option>
                      {assignees.map((row) => (
                        <option key={row.id} value={row.id}>
                          {row.name} · {row.employeeCode} ({row.openLeads} open)
                        </option>
                      ))}
                    </select>
                  </Field>
                ) : null}
              </div>
            </PayrollDialogBody>
            <PayrollDialogFooter className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                className={LEADS_SECONDARY_BUTTON}
                onClick={() => onOpenChange(false)}
                disabled={saving}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
                {isEdit ? 'Save changes' : 'Create lead'}
              </Button>
            </PayrollDialogFooter>
          </form>
        </PayrollDialogContent>
      </PayrollDialogPortal>
    </PayrollDialogRoot>
  )
}

function Field({
  label,
  required,
  className,
  children,
}: {
  label: string
  required?: boolean
  className?: string
  children: ReactNode
}) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <Label className="text-sm font-medium text-hrms-navy">
        {label}
        {required ? <span className="ml-0.5 text-rose-600">*</span> : null}
      </Label>
      {children}
    </div>
  )
}
