import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'

import { Button } from '@/components/ui/button'

import {
  getWorksheetErrorMessage,
  useCreateMyWorksheetSlotMutation,
  useDeleteMyWorksheetSlotMutation,
  useGetWorksheetSettingsQuery,
  useListWorksheetCategoriesQuery,
  useUpdateMyWorksheetSlotMutation,
} from '../api/worksheetsApi'
import type { WorksheetItemStatus, WorksheetSlot } from '../api/worksheetsApi.types'

function minutesToInput(value: number) {
  const h = String(Math.floor(value / 60)).padStart(2, '0')
  const m = String(value % 60).padStart(2, '0')
  return `${h}:${m}`
}

function inputToMinutes(value: string) {
  const [h, m] = value.split(':').map(Number)
  return (h || 0) * 60 + (m || 0)
}

const STATUS_OPTIONS: Array<{ value: WorksheetItemStatus; label: string }> = [
  { value: 'DONE', label: 'Done' },
  { value: 'IN_PROGRESS', label: 'In progress' },
  { value: 'BLOCKED', label: 'Blocked' },
]

const QUICK_FILLS = [
  { label: 'Lunch', minutes: 30, title: 'Lunch' },
  { label: 'Tea break', minutes: 15, title: 'Tea break' },
  { label: 'Meeting', minutes: 60, title: 'Meeting' },
] as const

type WorksheetUpdateFormProps = {
  date: string
  slot?: WorksheetSlot | null
  defaultStartMinutes?: number
  onSuccess: () => void
  onCancel: () => void
}

export function WorksheetUpdateForm({
  date,
  slot,
  defaultStartMinutes,
  onSuccess,
  onCancel,
}: WorksheetUpdateFormProps) {
  const isNew = !slot
  const { data: settings } = useGetWorksheetSettingsQuery()
  const { data: categoriesData } = useListWorksheetCategoriesQuery()
  const [createSlot, createState] = useCreateMyWorksheetSlotMutation()
  const [updateSlot, updateState] = useUpdateMyWorksheetSlotMutation()
  const [deleteSlot, deleteState] = useDeleteMyWorksheetSlotMutation()

  const [fromTime, setFromTime] = useState('11:00')
  const [toTime, setToTime] = useState('15:00')
  const [categoryId, setCategoryId] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [itemStatus, setItemStatus] = useState<WorksheetItemStatus>('DONE')
  const [error, setError] = useState<string | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (slot) {
      setFromTime(minutesToInput(slot.startMinutes))
      setToTime(minutesToInput(slot.endMinutes))
      setCategoryId(slot.categoryId ?? '')
      setTitle(slot.title ?? '')
      setDescription(slot.description ?? '')
      setItemStatus(slot.itemStatus === 'EMPTY' ? 'DONE' : slot.itemStatus)
    } else {
      const start =
        defaultStartMinutes ?? settings?.workdayStartMinutes ?? 600
      const end = Math.min(start + 60, settings?.workdayEndMinutes ?? 1080)
      setFromTime(minutesToInput(start))
      setToTime(minutesToInput(end > start ? end : start + 60))
      setCategoryId('')
      setTitle('')
      setDescription('')
      setItemStatus('DONE')
    }
    setReady(true)
  }, [slot, defaultStartMinutes, settings])

  const categories = (categoriesData?.items ?? []).filter((item) => item.isActive)
  const saving = createState.isLoading || updateState.isLoading || deleteState.isLoading

  const applyQuickFill = (fill: (typeof QUICK_FILLS)[number]) => {
    const start = inputToMinutes(fromTime)
    setToTime(minutesToInput(start + fill.minutes))
    setTitle(fill.title)
    setItemStatus('DONE')
  }

  const handleSave = async () => {
    if (!title.trim()) {
      setError('Add what you worked on')
      return
    }
    const startMinutes = inputToMinutes(fromTime)
    const endMinutes = inputToMinutes(toTime)
    if (endMinutes <= startMinutes) {
      setError('End time must be after start time')
      return
    }
    try {
      if (isNew) {
        await createSlot({
          date,
          body: {
            startMinutes,
            endMinutes,
            categoryId: categoryId || null,
            title: title.trim(),
            description: description.trim() || null,
            itemStatus,
          },
        }).unwrap()
      } else if (slot) {
        await updateSlot({
          date,
          slotId: slot.id,
          body: {
            startMinutes,
            endMinutes,
            categoryId: categoryId || null,
            title: title.trim(),
            description: description.trim() || null,
            itemStatus,
          },
        }).unwrap()
      }
      onSuccess()
    } catch (err) {
      setError(getWorksheetErrorMessage(err, 'Could not save update'))
    }
  }

  const handleDelete = async () => {
    if (!slot) return
    try {
      await deleteSlot({ date, slotId: slot.id }).unwrap()
      onSuccess()
    } catch (err) {
      setError(getWorksheetErrorMessage(err, 'Could not delete update'))
    }
  }

  if (!ready) {
    return (
      <div className="flex items-center gap-2 py-8 text-sm text-[#667085]">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading…
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block text-xs font-medium text-[#667085]" htmlFor="ws-from">
            From
          </label>
          <input
            id="ws-from"
            type="time"
            className="w-full rounded-xl border border-[#E2E6EF] px-3 py-2.5 text-sm font-semibold"
            value={fromTime}
            onChange={(event) => setFromTime(event.target.value)}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[#667085]" htmlFor="ws-to">
            To
          </label>
          <input
            id="ws-to"
            type="time"
            className="w-full rounded-xl border border-[#E2E6EF] px-3 py-2.5 text-sm font-semibold"
            value={toTime}
            onChange={(event) => setToTime(event.target.value)}
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {QUICK_FILLS.map((fill) => (
          <button
            key={fill.label}
            type="button"
            onClick={() => applyQuickFill(fill)}
            className="rounded-full border border-[#E2E6EF] bg-white px-3 py-1.5 text-xs font-semibold text-[#344054] hover:border-[#99F6E4]"
          >
            {fill.label}
          </button>
        ))}
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-[#17213A]" htmlFor="ws-project">
          Project / category
        </label>
        <select
          id="ws-project"
          className="w-full rounded-xl border border-[#E2E6EF] px-3 py-2.5 text-sm"
          value={categoryId}
          onChange={(event) => setCategoryId(event.target.value)}
        >
          <option value="">Select project</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-[#17213A]" htmlFor="ws-task">
          What did you work on?
        </label>
        <textarea
          id="ws-task"
          className="min-h-24 w-full rounded-xl border border-[#E2E6EF] px-3 py-2 text-sm"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Describe the task and what you completed in this time range."
        />
      </div>

      <div>
        <p className="mb-2 text-sm font-medium text-[#17213A]">Status</p>
        <div className="flex flex-wrap gap-2">
          {STATUS_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setItemStatus(option.value)}
              className={
                itemStatus === option.value
                  ? option.value === 'DONE'
                    ? 'rounded-full bg-[#DCFCE7] px-3 py-1.5 text-xs font-semibold text-[#15803D]'
                    : option.value === 'IN_PROGRESS'
                      ? 'rounded-full bg-[#FFEDD5] px-3 py-1.5 text-xs font-semibold text-[#C2410C]'
                      : 'rounded-full bg-[#FEE2E2] px-3 py-1.5 text-xs font-semibold text-[#B91C1C]'
                  : 'rounded-full border border-[#E2E6EF] bg-white px-3 py-1.5 text-xs font-semibold text-[#344054]'
              }
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-[#17213A]" htmlFor="ws-note">
          Blocker or note (optional)
        </label>
        <textarea
          id="ws-note"
          className="min-h-20 w-full rounded-xl border border-[#E2E6EF] px-3 py-2 text-sm"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Anything that stopped or slowed you?"
        />
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {!isNew ? (
          <Button
            type="button"
            variant="outline"
            className="border-red-200 text-red-700 sm:mr-auto"
            disabled={saving}
            onClick={() => void handleDelete()}
          >
            Delete
          </Button>
        ) : null}
        <Button type="button" variant="outline" disabled={saving} onClick={onCancel}>
          Cancel
        </Button>
        <Button
          type="button"
          className="bg-[#0F766E] hover:bg-[#115E59]"
          disabled={saving}
          onClick={() => void handleSave()}
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Save update
        </Button>
      </div>
    </div>
  )
}
