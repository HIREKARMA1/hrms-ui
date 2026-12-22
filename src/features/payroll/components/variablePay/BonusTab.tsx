/**
 * Bonus segment: summary cards and the bonus runs table with
 * draft (edit / submit / delete) and pending (approve / reject) actions.
 */

import { FileClock, Gift, IndianRupee, Users } from 'lucide-react'
import { useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { getApiErrorMessage } from '@/services/api/errors'

import { useDeleteBonusRunMutation, useMoveBonusRunMutation } from '../../api/payrollApi'
import type { BonusRunDto, BonusRunListDto } from '../../types/variablePay'
import { formatCurrency } from '../../utils/formatCurrency'
import { PayrollEmptyState } from '../shared/PayrollEmptyState'
import { PayrollStatGrid } from '../shared/PayrollStatGrid'
import { PayrollTableFilters } from '../shared/PayrollTableFilters'
import { PAYROLL_CARD_TABLE_TITLE } from '../shared/payrollUi'
import { BonusRunsTable } from './BonusRunsTable'
import { RejectReasonDialog } from './RejectReasonDialog'

type Props = {
  data: BonusRunListDto | undefined
  loading: boolean
  errorText: string | null
  onAdd: () => void
  onEdit: (run: BonusRunDto) => void
  showToast: (message: string) => void
}

const STATUS_FILTERS = [
  { value: 'all', label: 'All statuses' },
  { value: 'DRAFT', label: 'Draft' },
  { value: 'PENDING', label: 'Pending approval' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
]

export function BonusTab({ data, loading, errorText, onAdd, onEdit, showToast }: Props) {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [busyId, setBusyId] = useState<string | null>(null)
  const [rejecting, setRejecting] = useState<BonusRunDto | null>(null)
  const [move, moveState] = useMoveBonusRunMutation()
  const [remove] = useDeleteBonusRunMutation()

  const rows = useMemo(() => data?.items ?? [], [data])
  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase()
    return rows.filter(
      (r) =>
        (status === 'all' || r.status === status) &&
        (!needle || `${r.name} ${r.bonusType}`.toLowerCase().includes(needle)),
    )
  }, [rows, search, status])
  const summary = data?.summary

  async function act(run: BonusRunDto, action: 'submit' | 'approve' | 'reject', reason?: string) {
    setBusyId(run.id)
    try {
      await move({ id: run.id, action, reason }).unwrap()
      showToast(
        action === 'submit'
          ? `${run.name} sent for approval.`
          : action === 'approve'
            ? `${run.name} approved · ${formatCurrency(run.total)} added to ${run.employees} salary(ies).`
            : `${run.name} rejected.`,
      )
      setRejecting(null)
    } catch (error) {
      showToast(getApiErrorMessage(error, 'Could not update the bonus run.'))
    } finally {
      setBusyId(null)
    }
  }

  async function deleteRun(run: BonusRunDto) {
    if (!window.confirm(`Delete the draft "${run.name}"?`)) return
    setBusyId(run.id)
    try {
      await remove(run.id).unwrap()
      showToast('Draft bonus run deleted.')
    } catch (error) {
      showToast(getApiErrorMessage(error, 'Could not delete the bonus run.'))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <PayrollStatGrid
        items={[
          { label: 'Bonus runs', value: String(summary?.runs ?? 0), icon: Gift, tone: 'primary' },
          {
            label: 'Total amount',
            value: formatCurrency(summary?.totalAmount ?? 0),
            icon: IndianRupee,
            tone: 'neutral',
          },
          { label: 'Employees covered', value: String(summary?.employees ?? 0), icon: Users, tone: 'success' },
          { label: 'Drafts', value: String(summary?.drafts ?? 0), icon: FileClock, tone: 'warning' },
        ]}
      />
      <Card>
        <CardHeader className="gap-3 border-b border-hrms-border pb-4">
          <CardTitle className={PAYROLL_CARD_TABLE_TITLE}>Bonus runs</CardTitle>
          <PayrollTableFilters
            searchId="bonus-search"
            searchLabel="Search bonus runs"
            searchPlaceholder="Run name or type"
            searchValue={search}
            onSearchChange={setSearch}
            statusId="bonus-status"
            statusValue={status}
            statusOptions={STATUS_FILTERS}
            onStatusChange={setStatus}
            showing={visible.length}
            total={rows.length}
          />
        </CardHeader>
        <CardContent className="overflow-x-auto p-0">
          {loading ? (
            <p className="px-6 py-10 text-center text-hrms-text-secondary">Loading bonus runs…</p>
          ) : errorText ? (
            <p className="px-6 py-10 text-center text-rose-600">{errorText}</p>
          ) : visible.length === 0 ? (
            <PayrollEmptyState
              message={rows.length ? 'No bonus runs match these filters.' : 'No bonus runs for this month yet.'}
              action={
                rows.length ? null : (
                  <Button type="button" onClick={onAdd}>
                    New bonus run
                  </Button>
                )
              }
            />
          ) : (
            <BonusRunsTable
              rows={visible}
              busyId={busyId}
              onEdit={onEdit}
              onSubmit={(run) => void act(run, 'submit')}
              onDelete={(run) => void deleteRun(run)}
              onApprove={(run) => void act(run, 'approve')}
              onReject={setRejecting}
            />
          )}
        </CardContent>
      </Card>
      {rejecting ? (
        <RejectReasonDialog
          title="Reject bonus run"
          description={`${rejecting.name} · ${rejecting.employees} employee(s) · ${formatCurrency(rejecting.total)}`}
          busy={moveState.isLoading}
          onClose={() => setRejecting(null)}
          onConfirm={(reason) => void act(rejecting, 'reject', reason)}
        />
      ) : null}
    </div>
  )
}
