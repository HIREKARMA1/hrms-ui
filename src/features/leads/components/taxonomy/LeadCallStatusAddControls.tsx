import { Plus } from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ToastBanner, useToast } from '@/hooks/useToast'
import { useOptionalFeatureAccess } from '@/features/rbac/hooks/useFeatureAccess'
import { cn } from '@/lib/utils'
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

import {
  getLeadCallStatusErrorMessage,
  useCreateLeadCallStatusMutation,
} from '../../api/leadCallStatusesApi'
import {
  LEADS_DIALOG_HEADER_BAND,
  LEADS_DIALOG_SHELL,
  LEADS_TOOLBAR_BTN,
} from '../shared/leadsUi'

const OVERVIEW_BTN =
  'inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-[10px] border border-[#E2E6EF] bg-white px-3 text-sm font-semibold text-[#17213A] transition-colors duration-150 hover:bg-[#F3F4F8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2 sm:w-auto sm:px-4'

type LeadCallStatusAddControlsProps = {
  variant?: 'default' | 'overview' | 'toolbar'
  className?: string
}

export function LeadCallStatusAddControls({
  variant = 'default',
  className,
}: LeadCallStatusAddControlsProps) {
  const { canAccess } = useOptionalFeatureAccess()
  const canManage = canAccess('leads.statuses.manage')
  const { message, toast } = useToast()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [createStatus, { isLoading }] = useCreateLeadCallStatusMutation()

  if (!canManage) return null

  return (
    <>
      <ToastBanner message={message} />
      <span className={cn(variant === 'toolbar' ? 'block w-full sm:inline-block sm:w-auto' : undefined, className)}>
        {variant === 'overview' ? (
          <button type="button" className={OVERVIEW_BTN} onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" aria-hidden />
            Add call status
          </button>
        ) : variant === 'toolbar' ? (
          <button type="button" className={LEADS_TOOLBAR_BTN} onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" aria-hidden />
            Add call status
          </button>
        ) : (
          <Button type="button" variant="outline" className="h-10 gap-2" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" />
            Add call status
          </Button>
        )}
      </span>

      <PayrollDialogRoot
        open={open}
        onOpenChange={(next) => {
          setOpen(next)
          if (!next) {
            setName('')
            setCode('')
            setError(null)
          }
        }}
      >
        <PayrollDialogPortal>
          <PayrollDialogOverlay />
          <PayrollDialogContent size="sm" className={cn('p-0', LEADS_DIALOG_SHELL)}>
            <div className={LEADS_DIALOG_HEADER_BAND}>
              <PayrollDialogHeader
                title="Add call status"
                description="Configurable response status used after calling a lead."
              />
            </div>
            <PayrollDialogBody className="space-y-3">
              {error ? <p className="text-sm text-hrms-danger">{error}</p> : null}
              <div>
                <Label htmlFor="call-status-name">Name</Label>
                <Input
                  id="call-status-name"
                  className="mt-1"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value)
                    if (!code) {
                      setCode(
                        e.target.value
                          .trim()
                          .toUpperCase()
                          .replace(/\s+/g, '_'),
                      )
                    }
                  }}
                />
              </div>
              <div>
                <Label htmlFor="call-status-code">Code</Label>
                <Input
                  id="call-status-code"
                  className="mt-1"
                  value={code}
                  onChange={(e) =>
                    setCode(e.target.value.toUpperCase().replace(/\s+/g, '_'))
                  }
                />
              </div>
            </PayrollDialogBody>
            <PayrollDialogFooter>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <Button
                  type="button"
                  disabled={isLoading || !name.trim() || !code.trim()}
                  onClick={() => {
                    void (async () => {
                      setError(null)
                      try {
                        await createStatus({
                          code: code.trim(),
                          name: name.trim(),
                          isActive: true,
                        }).unwrap()
                        toast('Call status created.')
                        setOpen(false)
                      } catch (cause) {
                        const msg = getLeadCallStatusErrorMessage(
                          cause,
                          'Could not create call status.',
                        )
                        setError(msg)
                        toast(msg)
                      }
                    })()
                  }}
                >
                  Create
                </Button>
              </div>
            </PayrollDialogFooter>
            <PayrollDialogCloseButton />
          </PayrollDialogContent>
        </PayrollDialogPortal>
      </PayrollDialogRoot>
    </>
  )
}
