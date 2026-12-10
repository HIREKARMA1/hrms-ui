import { Loader2 } from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

import { getUserErrorMessage, useActivateUserMutation } from '../api/usersApi'
import type { BackendUser } from '../api/usersApi.types'
import { createSubmitGuard } from '../utils/registerUser'

type ActivateUserDialogProps = {
  user: BackendUser | null
  onOpenChange: (open: boolean) => void
  onActivated: (user: BackendUser, message: string) => void
}

export function ActivateUserDialog({
  user,
  onOpenChange,
  onActivated,
}: ActivateUserDialogProps) {
  const [activateUser] = useActivateUserMutation()
  const [guard] = useState(createSubmitGuard)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleConfirm = async () => {
    if (!user) return
    if (!guard.tryEnter()) return
    setBusy(true)
    setError(null)
    try {
      const updated = await activateUser(user.id).unwrap()
      onActivated(
        updated,
        updated.isActive
          ? !user.isActive
            ? 'User activated. They can sign in again.'
            : 'User was already active.'
          : 'User status unchanged.',
      )
      onOpenChange(false)
    } catch (err) {
      setError(getUserErrorMessage(err, 'Could not activate this user.'))
    } finally {
      setBusy(false)
      guard.leave()
    }
  }

  return (
    <Dialog open={Boolean(user)} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Activate user?</DialogTitle>
          <DialogDescription>
            {user ? (
              <>
                This sets <span className="font-medium text-navy">{user.email}</span> to active.
                They will need to sign in again; previous sessions are not restored automatically.
              </>
            ) : null}
          </DialogDescription>
        </DialogHeader>

        {user && user.isActive ? (
          <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            This user is already active. Confirming will keep them active (idempotent).
          </p>
        ) : null}

        {error ? (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
            {error}
          </p>
        ) : null}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
            Cancel
          </Button>
          <Button type="button" onClick={() => void handleConfirm()} disabled={busy || !user}>
            {busy ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Activating...
              </>
            ) : (
              'Activate'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}