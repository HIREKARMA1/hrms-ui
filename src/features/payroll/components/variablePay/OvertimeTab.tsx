/**
 * Overtime segment: summary cards, filters, table with row approvals,
 * and Import from attendance.
 */

import { CheckCircle2, Clock3, IndianRupee, Timer } from 'lucide-react'
import { useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

import type { VariableListDto } from '../../types/variablePay'
import { formatCurrency } from '../../utils/formatCurrency'
import { formatHours, VARIABLE_STATUS_FILTERS, variableStatusFilter } from '../../utils/variablePayView'
import { PayrollEmptyState } from '../shared/PayrollEmptyState'
import { PayrollStatGrid } from '../shared/PayrollStatGrid'
import { PayrollTableFilters } from '../shared/PayrollTableFilters'
import { PAYROLL_CARD_TABLE_TITLE } from '../shared/payrollUi'
import { OvertimeTable } from './OvertimeTable'
import { RejectReasonDialog } from './RejectReasonDialog'
import { useVariableReview } from '../../hooks/useVariableReview'

type Props = {
  data: VariableListDto | undefined
  loading: boolean
  errorText: string | null
  importing: boolean
  onAdd: () => void
  onImport: () => void
  showToast: (message: string) => void
}

export function OvertimeTab({ data, loading, errorText, importing, onAdd, onImport, showToast }: Props) {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const review = useVariableReview(showToast, 'Overtime')

  const rows = useMemo(() => data?.items ?? [], [data])
  const visible = useMemo(() => variableStatusFilter(rows, { search, status }), [rows, search, status])
  const summary = data?.summary

  return (
    <div className="flex flex-col gap-4">
      <PayrollStatGrid
        items={[
          { label: 'Total hours', value: formatHours(summary?.totalHours ?? 0), icon: Timer, tone: 'primary' },
          {
            label: 'Total amount',
            value: formatCurrency(summary?.totalAmount ?? 0),
            icon: IndianRupee,
            tone: 'neutral',
          },
          { label: 'Pending approval', value: String(summary?.pending ?? 0), icon: Clock3, tone: 'warning' },
          { label: 'Approved', value: String(summary?.approved ?? 0), icon: CheckCircle2, tone: 'success' },
        ]}
      />
      <Card>
        <CardHeader className="gap-3 border-b border-hrms-border pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className={PAYROLL_CARD_TABLE_TITLE}>Overtime entries</CardTitle>
            <Button type="button" variant="outline" size="sm" disabled={importing} onClick={onImport}>
              {importing ? 'Importing…' : 'Import from attendance'}
            </Button>
          </div>
          <PayrollTableFilters
            searchId="ot-search"
            searchLabel="Search overtime"
            searchPlaceholder="Name or employee code"
            searchValue={search}
            onSearchChange={setSearch}
            statusId="ot-status"
            statusValue={status}
            statusOptions={[...VARIABLE_STATUS_FILTERS]}
            onStatusChange={setStatus}
            showing={visible.length}
            total={rows.length}
          />
        </CardHeader>
        <CardContent className="overflow-x-auto p-0">
          {loading ? (
            <p className="px-6 py-10 text-center text-hrms-text-secondary">Loading overtime…</p>
          ) : errorText ? (
            <p className="px-6 py-10 text-center text-rose-600">{errorText}</p>
          ) : visible.length === 0 ? (
            <PayrollEmptyState
              message={rows.length ? 'No overtime matches these filters.' : 'No overtime for this month yet.'}
              action={
                rows.length ? null : (
                  <Button type="button" onClick={onAdd}>
                    Add overtime
                  </Button>
                )
              }
            />
          ) : (
            <OvertimeTable
              rows={visible}
              busyId={review.busyId}
              onApprove={review.approve}
              onReject={review.askReject}
            />
          )}
        </CardContent>
      </Card>
      {review.rejecting ? (
        <RejectReasonDialog
          title="Reject overtime"
          description={`${review.rejecting.employeeName} · ${formatHours(review.rejecting.hours)} · ${formatCurrency(review.rejecting.amount)}`}
          busy={review.rejectBusy}
          onClose={review.cancelReject}
          onConfirm={review.confirmReject}
        />
      ) : null}
    </div>
  )
}
