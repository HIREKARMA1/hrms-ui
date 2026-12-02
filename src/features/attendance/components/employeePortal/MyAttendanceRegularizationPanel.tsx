/**
 * Employee-portal tab content for regularization (reuses existing form/list hooks).
 */
import { ToastBanner, useToast } from '@/hooks/useToast'

import { useAttendanceRegularizationPage } from '../../hooks/useAttendanceRegularizationPage'
import { AttendanceRegularizationForm } from '../regularization/AttendanceRegularizationForm'
import { AttendanceRegularizationRequestList } from '../regularization/AttendanceRegularizationRequestList'
import { RevokeRegularizationDialog } from '../regularization/RevokeRegularizationDialog'

export function MyAttendanceRegularizationPanel() {
  const { message, toast } = useToast()
  const page = useAttendanceRegularizationPage()

  const handleCreate = async (values: Parameters<typeof page.submitCreate>[0]) => {
    const outcome = await page.submitCreate(values)
    toast(outcome.message)
  }

  const handleRevoke = async (reason: string) => {
    const outcome = await page.confirmRevoke(reason)
    toast(outcome.message)
  }

  return (
    <div className="space-y-5">
      <ToastBanner message={message} />

      {!page.canSubmitRequest ? (
        <p className="text-sm text-text-secondary">
          Your account cannot submit attendance regularisation requests.
        </p>
      ) : null}

      {page.isEmployeeWorkspace && !page.linkedEmployeeId ? (
        <p className="text-sm text-amber-700">
          Your account has no linked employeeId — regularisation requires an employee record on
          login.
        </p>
      ) : null}

      {page.canSubmitRequest ? (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,420px)_1fr]">
          <AttendanceRegularizationForm
            showEmployeeIdField={false}
            defaultEmployeeId=""
            disabled={
              !page.canSubmitRequest ||
              (page.isEmployeeWorkspace && !page.linkedEmployeeId) ||
              page.isCreating
            }
            isEmployeeWorkspace
            linkedEmployeeId={page.linkedEmployeeId}
            onSubmit={handleCreate}
          />
          {page.linkedEmployeeId ? (
            <AttendanceRegularizationRequestList
              title="My regularisation requests"
              items={page.myRequests.data?.items ?? []}
              loading={page.myRequests.isLoading}
              error={page.myRequests.isError ? 'Could not load your requests.' : null}
              onRefresh={() => void page.myRequests.refetch()}
            />
          ) : null}
        </div>
      ) : null}

      <RevokeRegularizationDialog
        open={Boolean(page.revokeTargetId)}
        saving={page.isRevoking}
        onOpenChange={(open) => {
          if (!open) page.setRevokeTargetId(null)
        }}
        onConfirm={handleRevoke}
      />
    </div>
  )
}
