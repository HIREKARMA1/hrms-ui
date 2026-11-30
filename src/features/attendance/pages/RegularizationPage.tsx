/**
 * Attendance regularization — APIs #7–#9 (create, list, revoke).
 */
import { ToastBanner, useToast } from '@/hooks/useToast'

import { AttendanceRegularizationForm } from '../components/regularization/AttendanceRegularizationForm'
import { AttendanceRegularizationList } from '../components/regularization/AttendanceRegularizationList'
import { RevokeRegularizationDialog } from '../components/regularization/RevokeRegularizationDialog'
import { AttendanceRegularizationRequestList } from '../components/regularization/AttendanceRegularizationRequestList'
import { useAttendanceRegularizationPage } from '../hooks/useAttendanceRegularizationPage'

export function RegularizationPage() {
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

  const handleReview = async (id: string, decision: 'APPROVE' | 'REJECT', reason?: string) => {
    const outcome = await page.submitReview(id, decision, reason)
    toast(outcome.message)
  }

  return (
    <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-6">
      <ToastBanner message={message} />
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-navy">Attendance Regularization</h1>
      </div>

      {!page.canSubmitRequest ? (
        <p className="text-sm text-text-secondary">Your account cannot submit attendance regularisation requests.</p>
      ) : null}

      {page.isEmployeeWorkspace && !page.linkedEmployeeId ? (
        <p className="text-sm text-amber-700">
          Your account has no linked employeeId — POST regularizations requires an employee record on
          login.
        </p>
      ) : null}

      {page.canSubmitRequest ? (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,420px)_1fr]">
        <AttendanceRegularizationForm
          showEmployeeIdField={!page.isEmployeeWorkspace}
          defaultEmployeeId=""
          disabled={!page.canSubmitRequest || (page.isEmployeeWorkspace && !page.linkedEmployeeId) || page.isCreating}
          isEmployeeWorkspace={page.isEmployeeWorkspace}
          linkedEmployeeId={page.linkedEmployeeId}
          onSubmit={handleCreate}
        />

          {page.canRegularize ? (
            <AttendanceRegularizationRequestList
              title="Regularisation requests for approval"
              items={page.pendingRequests.data?.items ?? []}
              loading={page.pendingRequests.isLoading}
              error={page.pendingRequests.isError ? 'Could not load approval requests.' : null}
              canReview
              busyId={page.reviewRequestId}
              onReview={(id, decision, reason) => void handleReview(id, decision, reason)}
              onRefresh={() => void page.pendingRequests.refetch()}
            />
          ) : null}
        </div>
      ) : null}

      {page.linkedEmployeeId ? (
        <AttendanceRegularizationRequestList
          title="My regularisation requests"
          items={page.myRequests.data?.items ?? []}
          loading={page.myRequests.isLoading}
          error={page.myRequests.isError ? 'Could not load your requests.' : null}
          onRefresh={() => void page.myRequests.refetch()}
        />
      ) : null}

      {page.canRegularize ? (
        <AttendanceRegularizationList
          items={page.items}
          isLoading={page.list.isLoading}
          isFetching={page.list.isFetching}
          isError={page.list.isError}
          error={page.list.error}
          canRevoke={page.canRegularize}
          onRevoke={(id) => page.setRevokeTargetId(id)}
          onRefresh={() => void page.list.refetch()}
        />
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

export default RegularizationPage
