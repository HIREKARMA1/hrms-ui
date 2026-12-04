/**
 * Form state and submit handler for ApiLeaveTypeDialog.
 */

import { useEffect, useState } from 'react'

import type { BackendLeavePolicyDefault, CreateLeaveTypeBody, UpdateLeavePolicyDefaultBody, UpdateLeaveTypeBody } from '../../../api/leaveApi.types'
import type { LeaveTypeOption } from '../../../api/leaveMappers'
import {
  buildLeaveTypeCreateBody,
  buildLeaveTypeUpdateBody,
  maxDaysFieldError,
  parseLeaveTypeMaxDays,
} from '../../../utils/buildLeaveTypeApiBody'
import {
  emptyEntitlementFormForLeaveType,
  entitlementFormFromDefault,
  validateEntitlementDefaultForm,
  type EntitlementDefaultFormState,
} from '../../../utils/validateEntitlementDefaultForm'
import {
  EMPTY_LEAVE_TYPE_FORM,
  leaveTypeCodeError,
  leaveTypeFormFromOption,
  normalizeLeaveTypeCode,
  type ApiLeaveTypeDialogMode,
  type LeaveTypeFormState,
} from './leaveTypeDialogForm'

export type LeaveTypeDialogSubmitPayload = {
  mode: ApiLeaveTypeDialogMode
  id?: string
  body: CreateLeaveTypeBody | UpdateLeaveTypeBody
  entitlement?: { id: string; body: UpdateLeavePolicyDefaultBody }
  /** Create flow: PATCH after the new type exists (server must expose a default row). */
  entitlementBody?: UpdateLeavePolicyDefaultBody
  /** Entitlement form was shown but the server has no default row to PATCH yet. */
  entitlementUnsaved?: boolean
}

const EMPTY_ENTITLEMENT_FORM: EntitlementDefaultFormState = {
  grantMode: 'MONTHLY_ACCRUAL',
  annualEntitlement: '',
  monthlyAccrualAmount: '',
  isActive: true,
}

export function useApiLeaveTypeDialogState(
  open: boolean,
  mode: ApiLeaveTypeDialogMode,
  initial: LeaveTypeOption | null,
  entitlementDefault: BackendLeavePolicyDefault | null,
  canEditEntitlement: boolean,
  onSubmit: (payload: LeaveTypeDialogSubmitPayload) => void,
) {
  const [form, setForm] = useState<LeaveTypeFormState>(EMPTY_LEAVE_TYPE_FORM)
  const [entitlementForm, setEntitlementForm] = useState<EntitlementDefaultFormState>(EMPTY_ENTITLEMENT_FORM)
  const [touched, setTouched] = useState({ code: false, name: false, max: false })
  const [entitlementTouched, setEntitlementTouched] = useState(false)
  const [maxError, setMaxError] = useState<string | null>(null)
  const [entitlementError, setEntitlementError] = useState<string | null>(null)

  const showEntitlementFields = canEditEntitlement
  const hasServerEntitlementDefault = mode === 'edit' && entitlementDefault != null

  useEffect(() => {
    if (!open) return
    setMaxError(null)
    setEntitlementError(null)
    setTouched({ code: false, name: false, max: false })
    setEntitlementTouched(false)
  }, [open])

  useEffect(() => {
    if (!open) {
      setForm(EMPTY_LEAVE_TYPE_FORM)
      setEntitlementForm(EMPTY_ENTITLEMENT_FORM)
      return
    }
    setForm(mode === 'edit' && initial ? leaveTypeFormFromOption(initial) : EMPTY_LEAVE_TYPE_FORM)
    if (mode === 'edit' && initial) {
      setEntitlementForm(
        entitlementDefault ? entitlementFormFromDefault(entitlementDefault) : emptyEntitlementFormForLeaveType(initial),
      )
    } else if (mode === 'create') {
      setEntitlementForm(emptyEntitlementFormForLeaveType({ isPaid: EMPTY_LEAVE_TYPE_FORM.isPaid }))
    } else {
      setEntitlementForm(EMPTY_ENTITLEMENT_FORM)
    }
  }, [open, mode, initial, entitlementDefault])

  useEffect(() => {
    if (!open || mode !== 'create' || entitlementTouched) return
    setEntitlementForm(emptyEntitlementFormForLeaveType({ isPaid: form.isPaid }))
  }, [open, mode, form.isPaid, entitlementTouched])

  const patch = (patchForm: Partial<LeaveTypeFormState>) => setForm((prev) => ({ ...prev, ...patchForm }))
  const patchEntitlement = (patchForm: Partial<EntitlementDefaultFormState>) => {
    setEntitlementTouched(true)
    setEntitlementForm((prev) => ({ ...prev, ...patchForm }))
  }
  const touch = (key: 'code' | 'name' | 'max') => setTouched((t) => ({ ...t, [key]: true }))

  const codeErr = mode === 'create' && touched.code ? leaveTypeCodeError(form.code, mode) : null
  const nameErr = touched.name && !form.name.trim() ? 'Name is required.' : null

  function handleSubmit() {
    setTouched({ code: true, name: true, max: true })
    if (showEntitlementFields) setEntitlementTouched(true)

    const maxParsed = parseLeaveTypeMaxDays(form.maxAllowedDays)
    const maxFieldErr = maxDaysFieldError(maxParsed)
    if (maxFieldErr) {
      setMaxError(maxFieldErr)
      return
    }
    setMaxError(null)
    if (mode === 'create' && leaveTypeCodeError(form.code, mode)) return
    if (!form.name.trim()) return

    let entitlementPayload: LeaveTypeDialogSubmitPayload['entitlement'] | undefined
    let entitlementUnsaved = false
    let entitlementBody: UpdateLeavePolicyDefaultBody | undefined
    if (showEntitlementFields) {
      const validated = validateEntitlementDefaultForm(entitlementForm)
      if (!validated.ok) {
        setEntitlementError(validated.error)
        return
      }
      setEntitlementError(null)
      entitlementBody = validated.body
      if (mode === 'edit' && entitlementDefault) {
        entitlementPayload = { id: entitlementDefault.id, body: validated.body }
      } else if (mode === 'edit') {
        entitlementUnsaved = true
      }
    }

    const slice = { ...form, code: normalizeLeaveTypeCode(form.code) }

    if (mode === 'create') {
      const body = buildLeaveTypeCreateBody(slice)
      if (!body) return
      onSubmit({
        mode: 'create',
        body,
        entitlementBody: showEntitlementFields ? entitlementBody : undefined,
      })
      return
    }
    if (!initial) return
    const body = buildLeaveTypeUpdateBody(slice)
    if (!body) return
    onSubmit({
      mode: 'edit',
      id: initial.id,
      body,
      entitlement: entitlementPayload,
      entitlementBody:
        showEntitlementFields && !entitlementDefault && entitlementBody ? entitlementBody : undefined,
      entitlementUnsaved: entitlementUnsaved || undefined,
    })
  }

  const previewCode = mode === 'create' ? normalizeLeaveTypeCode(form.code) || '—' : form.code
  const previewName = form.name.trim() || 'Leave type name'
  const canSave =
    mode === 'create'
      ? Boolean(normalizeLeaveTypeCode(form.code).length >= 2 && form.name.trim())
      : Boolean(form.name.trim())

  return {
    form,
    entitlementForm,
    patch,
    patchEntitlement,
    touch,
    codeErr,
    nameErr,
    maxError,
    entitlementError,
    touched,
    entitlementTouched,
    setMaxError,
    handleSubmit,
    previewCode,
    previewName,
    canSave,
    showEntitlementFields,
    hasServerEntitlementDefault,
  }
}