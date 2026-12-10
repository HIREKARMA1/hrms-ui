/**
 * Attendance → Work From Home Days: HR / super admin mark company WFH days (/wfh/days).
 */
import { House, Pencil, Plus, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { MonthPicker } from '@/components/ui/month-picker'
import { ToastBanner, useToast } from '@/hooks/useToast'
import { getApiErrorMessage } from '@/services/api/errors'

import {
  useCreateWfhDayMutation,
  useDeactivateWfhDayMutation,
  useListWfhDaysQuery,
  useUpdateWfhDayMutation,
} from '../api/wfhApi'
import { WfhDayDialog } from '../components/WfhDayDialog'
import type { WfhDay, WfhDayBody } from '../types/wfh.types'
import { formatWfhDate } from '../utils/wfhDisplay'

function monthRange(month: string) {
  const [y, m] = month.split('-').map(Number) as [number, number]
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate()
  return { fromDate: `${month}-01`, toDate: `${month}-${String(last).padStart(2, '0')}` }
}

function scopeLabel(day: WfhDay): string {
  if (day.scope === 'ALL') return 'All employees'
  if (day.scope === 'DEPARTMENTS') return day.departments.map((d) => d.name).join(', ')
  return day.employees.map((e) => `${e.employeeCode} ${e.name}`).join(', ')
}

export function WfhDaysPage() {
  const { message, tone, toast } = useToast()
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7))
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<WfhDay | null>(null)
  const [dialogSession, setDialogSession] = useState(0)

  const range = useMemo(() => monthRange(month), [month])
  const { data: days = [], isFetching, isError, error } = useListWfhDaysQuery(range)
  const [createDay, createState] = useCreateWfhDayMutation()
  const [updateDay, updateState] = useUpdateWfhDayMutation()
  const [deactivateDay, deactivateState] = useDeactivateWfhDayMutation()

  const openCreate = () => {
    setEditing(null)
    setDialogSession((n) => n + 1)
    setDialogOpen(true)
  }

  const submit = async (body: WfhDayBody) => {
    try {
      if (editing) await updateDay({ id: editing.id, body }).unwrap()
      else await createDay(body).unwrap()
      toast(editing ? 'WFH day updated.' : 'WFH day marked.', 'success')
      setDialogOpen(false)
    } catch (err) {
      toast(getApiErrorMessage(err, 'Could not save the WFH day.'), 'error')
    }
  }

  const remove = async (day: WfhDay) => {
    if (!window.confirm(`Remove the WFH day on ${formatWfhDate(day.date)}?`)) return
    try {
      await deactivateDay(day.id).unwrap()
      toast('WFH day removed.', 'success')
    } catch (err) {
      toast(getApiErrorMessage(err, 'Could not remove the WFH day.'), 'error')
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-6">
      <ToastBanner message={message} tone={tone} />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy">Work From Home Days</h1>
          <p className="mt-1 text-sm text-text-secondary">
            Mark days (e.g. government orders) as work from home for everyone, departments or
            selected employees. Biometric punches are ignored on these days; employees check in
            and out once from the website.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <MonthPicker value={month} onChange={setMonth} />
          <Button className="bg-teal text-white hover:bg-teal/90" onClick={openCreate}>
            <Plus className="mr-1 h-4 w-4" /> Mark WFH day
          </Button>
        </div>
      </div>

      <section className="rounded-2xl border border-border-soft bg-white shadow-sm">
        {isError ? (
          <p className="p-4 text-sm text-rose-700">
            {getApiErrorMessage(error, 'Could not load WFH days.')}
          </p>
        ) : null}
        {isFetching && days.length === 0 ? (
          <p className="p-4 text-sm text-text-secondary">Loading…</p>
        ) : null}
        {!isFetching && !isError && days.length === 0 ? (
          <div className="flex flex-col items-center gap-2 p-10 text-center text-sm text-text-secondary">
            <House className="h-8 w-8 text-teal" />
            No WFH days in this month.
          </div>
        ) : null}

        {days.length > 0 ? (
          <ul className="divide-y divide-border-soft">
            {days.map((day) => (
              <li key={day.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-teal/10 text-teal">
                    <span className="text-[10px] font-semibold uppercase">
                      {new Date(`${day.date}T00:00:00`).toLocaleDateString('en-IN', { month: 'short' })}
                    </span>
                    <span className="text-lg font-bold leading-none">{day.date.slice(8)}</span>
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-navy">{day.reason}</p>
                    <p className="mt-0.5 text-xs text-text-secondary">
                      {formatWfhDate(day.date)} · {scopeLabel(day)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-text-secondary">
                      Marked by {day.createdBy.name}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2 sm:shrink-0">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setEditing(day)
                      setDialogSession((n) => n + 1)
                      setDialogOpen(true)
                    }}
                  >
                    <Pencil className="mr-1 h-3.5 w-3.5" /> Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-rose-700"
                    disabled={deactivateState.isLoading}
                    onClick={() => void remove(day)}
                  >
                    <Trash2 className="mr-1 h-3.5 w-3.5" /> Remove
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <WfhDayDialog
        key={dialogSession}
        open={dialogOpen}
        initial={editing}
        saving={createState.isLoading || updateState.isLoading}
        onOpenChange={setDialogOpen}
        onSubmit={(body) => void submit(body)}
      />
    </div>
  )
}

export default WfhDaysPage
