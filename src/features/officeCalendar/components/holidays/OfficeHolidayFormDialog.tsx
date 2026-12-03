import { useAppSelector } from '@/app/store/hooks'
import { selectAccessToken } from '@/features/auth/store/authSlice'
import { Button } from '@/components/ui/button'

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

import { useOfficeHolidayFormDialog } from '../../hooks/useOfficeHolidayFormDialog'
import type { OfficeHoliday, OfficeHolidayInput } from '../../types/officeCalendar'
import { CALENDAR_DIALOG_HEADER_BAND, CALENDAR_DIALOG_SHELL } from '../shared/officeCalendarUi'
import { OfficeHolidayFormFields } from './OfficeHolidayFormFields'

type OfficeHolidayFormDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  mode: 'create' | 'edit'
  initial?: OfficeHoliday | null
  onSave: (input: OfficeHolidayInput, id?: string) => Promise<OfficeHoliday>
  /** Edit + API list: fetch GET /holidays/{id} while open. */
  useLiveApi?: boolean
}

export function OfficeHolidayFormDialog({
  open,
  onOpenChange,
  mode,
  initial,
  onSave,
  useLiveApi = false,
}: OfficeHolidayFormDialogProps) {
  const signedIn = Boolean(useAppSelector(selectAccessToken))
  const {
    draft,
    setDraft,
    error,
    saving,
    handleSubmit,
    detailFetching,
    detailErrorMessage,
  } = useOfficeHolidayFormDialog({
    open,
    mode,
    initial,
    onSave,
    onOpenChange,
    useLiveApi,
  })

  return (
    <PayrollDialogRoot open={open} onOpenChange={onOpenChange}>
      <PayrollDialogPortal>
        <PayrollDialogOverlay />
        <PayrollDialogContent
          size="md"
          className={`flex max-h-[min(90vh,640px)] flex-col p-0 ${CALENDAR_DIALOG_SHELL}`}
          aria-describedby={undefined}
        >
          <form className="flex min-h-0 flex-1 flex-col" onSubmit={handleSubmit}>
            <div className={`relative ${CALENDAR_DIALOG_HEADER_BAND}`}>
              <PayrollDialogHeader
                title={mode === 'create' ? 'Add holiday' : 'Edit holiday'}
                description={
                  useLiveApi
                    ? mode === 'create'
                      ? 'Add a company holiday for the selected year.'
                      : 'View or update this holiday’s details.'
                    : signedIn
                      ? 'You need holiday read/write permission to save holidays to the server.'
                      : 'Local preview only until holiday API access is configured.'
                }
              />
              <PayrollDialogCloseButton />
            </div>
            <PayrollDialogBody className="grid gap-3 sm:grid-cols-2">
              {detailErrorMessage ? (
                <p
                  className="sm:col-span-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900"
                  role="alert"
                >
                  {detailErrorMessage}
                </p>
              ) : null}
              {detailFetching ? (
                <p className="sm:col-span-2 text-xs text-hrms-text-muted">Loading holiday details…</p>
              ) : null}
              <OfficeHolidayFormFields draft={draft} setDraft={setDraft} />
              {error ? (
                <p className="sm:col-span-2 text-sm text-hrms-danger" role="alert">
                  {error}
                </p>
              ) : null}
            </PayrollDialogBody>
            <PayrollDialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving} className="bg-hrms-primary text-white">
                {saving ? 'Saving…' : mode === 'create' ? 'Add holiday' : 'Save changes'}
              </Button>
            </PayrollDialogFooter>
          </form>
        </PayrollDialogContent>
      </PayrollDialogPortal>
    </PayrollDialogRoot>
  )
}