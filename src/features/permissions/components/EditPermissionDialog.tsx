/**
 * Update permission (PATCH /permissions/:id). Role assignments stay by id.
 */
import { Loader2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

import { useUpdatePermissionMutation } from '../api/permissionsApi'
import type { BackendPermission } from '../api/permissionsApi.types'
import type { ManagedPermission } from '../types/permissionManagement.types'
import {
  PERMISSION_CODE_MAX,
  PERMISSION_DESCRIPTION_MAX,
  PERMISSION_MODULE_MAX,
  type UpdatePermissionFormErrors,
} from '../utils/permissionFormValidation'
import {
  createSubmitGuard,
  submitUpdatePermission,
} from '../utils/permissionMutations'

type EditPermissionDialogProps = {
  permission: ManagedPermission | null
  onOpenChange: (open: boolean) => void
  onUpdated: (permission: BackendPermission) => void
}

function toBackendPermission(permission: ManagedPermission): BackendPermission {
  return {
    id: permission.id,
    code: permission.code,
    module: permission.module,
    description: permission.description,
    createdAt: permission.createdAt,
    updatedAt: permission.updatedAt,
    roleCount: permission.roleCount,
    relatedRoles: permission.relatedRoles,
  }
}

function EditPermissionForm({
  permission,
  onUpdated,
  onClose,
}: {
  permission: ManagedPermission
  onUpdated: (permission: BackendPermission) => void
  onClose: () => void
}) {
  const [updatePermission] = useUpdatePermissionMutation()
  const [code, setCode] = useState(permission.code)
  const [moduleName, setModuleName] = useState(permission.module)
  const [description, setDescription] = useState(permission.description ?? '')
  const [clearDescription, setClearDescription] = useState(false)
  const [errors, setErrors] = useState<UpdatePermissionFormErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [guard] = useState(() => createSubmitGuard())

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setFormError(null)
    setSubmitting(true)
    const outcome = await submitUpdatePermission({
      id: permission.id,
      code,
      module: moduleName,
      description,
      clearDescription,
      original: toBackendPermission(permission),
      guard,
      send: (arg) => updatePermission(arg),
    })
    setSubmitting(false)

    if (outcome.status === 'busy') return
    if (outcome.status === 'invalid') {
      setErrors(outcome.errors)
      return
    }
    if (outcome.status === 'error') {
      setFormError(outcome.message)
      return
    }

    onUpdated(outcome.permission)
    onClose()
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => void handleSubmit(event)}
      noValidate
    >
      <div className="space-y-2">
        <Label htmlFor="edit-permission-code">Permission code</Label>
        <Input
          id="edit-permission-code"
          value={code}
          maxLength={PERMISSION_CODE_MAX}
          autoComplete="off"
          spellCheck={false}
          disabled={submitting}
          onChange={(event) => {
            setCode(event.target.value)
            if (errors.code) setErrors((prev) => ({ ...prev, code: undefined }))
          }}
        />
        {errors.code ? <p className="text-xs text-red-500">{errors.code}</p> : null}
      </div>

      <div className="space-y-2">
        <Label htmlFor="edit-permission-module">Module</Label>
        <Input
          id="edit-permission-module"
          value={moduleName}
          maxLength={PERMISSION_MODULE_MAX}
          autoComplete="off"
          spellCheck={false}
          disabled={submitting}
          onChange={(event) => {
            setModuleName(event.target.value)
            if (errors.module) {
              setErrors((prev) => ({ ...prev, module: undefined }))
            }
          }}
        />
        {errors.module ? (
          <p className="text-xs text-red-500">{errors.module}</p>
        ) : null}
      </div>

      <div className="space-y-2">
        <Label htmlFor="edit-permission-description">Description</Label>
        <Textarea
          id="edit-permission-description"
          value={clearDescription ? '' : description}
          maxLength={PERMISSION_DESCRIPTION_MAX}
          disabled={submitting || clearDescription}
          onChange={(event) => {
            setDescription(event.target.value)
            if (errors.description) {
              setErrors((prev) => ({ ...prev, description: undefined }))
            }
          }}
          rows={3}
        />
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input
            type="checkbox"
            checked={clearDescription}
            onChange={(event) => setClearDescription(event.target.checked)}
            disabled={submitting}
          />
          Clear description
        </label>
        {errors.description ? (
          <p className="text-xs text-red-500">{errors.description}</p>
        ) : null}
      </div>

      {errors.form ? <p className="text-xs text-red-500">{errors.form}</p> : null}
      {formError ? (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600"
        >
          {formError}
        </p>
      ) : null}

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          disabled={submitting}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Saving...
            </>
          ) : (
            'Save changes'
          )}
        </Button>
      </DialogFooter>
    </form>
  )
}

export function EditPermissionDialog({
  permission,
  onOpenChange,
  onUpdated,
}: EditPermissionDialogProps) {
  const open = Boolean(permission)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit permission</DialogTitle>
          <DialogDescription>
            Update code, module, or description. Role assignments stay linked to
            this permission.
          </DialogDescription>
        </DialogHeader>
        {permission ? (
          <EditPermissionForm
            key={`${permission.id}:${permission.code}:${permission.module}:${permission.description ?? ''}`}
            permission={permission}
            onUpdated={onUpdated}
            onClose={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
