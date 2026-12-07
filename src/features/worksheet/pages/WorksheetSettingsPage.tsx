import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'

import { Button } from '@/components/ui/button'

import {
  getWorksheetErrorMessage,
  useCreateWorksheetCategoryMutation,
  useGetWorksheetSettingsQuery,
  useListWorksheetCategoriesQuery,
  usePatchWorksheetSettingsMutation,
  useUpdateWorksheetCategoryMutation,
} from '../api/worksheetsApi'

function minutesToInput(value: number) {
  const h = String(Math.floor(value / 60)).padStart(2, '0')
  const m = String(value % 60).padStart(2, '0')
  return `${h}:${m}`
}

function inputToMinutes(value: string) {
  const [h, m] = value.split(':').map(Number)
  return (h || 0) * 60 + (m || 0)
}

export function WorksheetSettingsPage() {
  const { data: settings, isLoading } = useGetWorksheetSettingsQuery()
  const { data: categoriesData } = useListWorksheetCategoriesQuery()
  const [patchSettings, patchState] = usePatchWorksheetSettingsMutation()
  const [createCategory, createState] = useCreateWorksheetCategoryMutation()
  const [updateCategory] = useUpdateWorksheetCategoryMutation()

  const [workdayStart, setWorkdayStart] = useState('10:00')
  const [workdayEnd, setWorkdayEnd] = useState('18:00')
  const [targetHours, setTargetHours] = useState(8)
  const [breakMinutes, setBreakMinutes] = useState(60)
  const [newCategory, setNewCategory] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!settings) return
    setWorkdayStart(minutesToInput(settings.workdayStartMinutes))
    setWorkdayEnd(minutesToInput(settings.workdayEndMinutes))
    setTargetHours(Math.round(settings.targetMinutes / 60))
    setBreakMinutes(settings.dailyBreakMinutes ?? 60)
  }, [settings])

  const handleSave = async () => {
    setMessage(null)
    setError(null)
    try {
      await patchSettings({
        workdayStartMinutes: inputToMinutes(workdayStart),
        workdayEndMinutes: inputToMinutes(workdayEnd),
        targetMinutes: targetHours * 60,
        dailyBreakMinutes: breakMinutes,
      }).unwrap()
      setMessage('Worksheet settings saved.')
    } catch (err) {
      setError(getWorksheetErrorMessage(err, 'Could not save settings'))
    }
  }

  const handleAddCategory = async () => {
    if (!newCategory.trim()) return
    try {
      await createCategory({ name: newCategory.trim() }).unwrap()
      setNewCategory('')
    } catch (err) {
      setError(getWorksheetErrorMessage(err, 'Could not create category'))
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 p-6 text-sm text-[#667085]">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading settings…
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5">
      <header>
        <h1 className="text-2xl font-bold text-[#17213A]">Worksheet settings</h1>
        <p className="text-sm text-[#667085]">
          Employees log dynamic From–To updates. Daily break is an allowance only and is not shown
          as a timed row on the worksheet.
        </p>
      </header>

      {message ? (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          {message}
        </p>
      ) : null}
      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      <section className="space-y-4 rounded-2xl border border-[#E2E6EF] bg-white p-4 shadow-sm">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#667085]">Workday start</label>
            <input
              type="time"
              className="w-full rounded-xl border border-[#E2E6EF] px-3 py-2 text-sm"
              value={workdayStart}
              onChange={(event) => setWorkdayStart(event.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#667085]">Workday end</label>
            <input
              type="time"
              className="w-full rounded-xl border border-[#E2E6EF] px-3 py-2 text-sm"
              value={workdayEnd}
              onChange={(event) => setWorkdayEnd(event.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#667085]">Target work hours</label>
            <input
              type="number"
              min={1}
              max={16}
              className="w-full rounded-xl border border-[#E2E6EF] px-3 py-2 text-sm"
              value={targetHours}
              onChange={(event) => setTargetHours(Number(event.target.value) || 8)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#667085]">
              Daily break (minutes)
            </label>
            <input
              type="number"
              min={0}
              max={240}
              step={15}
              className="w-full rounded-xl border border-[#E2E6EF] px-3 py-2 text-sm"
              value={breakMinutes}
              onChange={(event) => setBreakMinutes(Number(event.target.value) || 0)}
            />
            <p className="mt-1 text-xs text-[#98A2B3]">Not shown on the employee timeline.</p>
          </div>
        </div>

        <Button
          type="button"
          className="bg-[#0F766E] hover:bg-[#115E59]"
          disabled={patchState.isLoading}
          onClick={() => void handleSave()}
        >
          {patchState.isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Save settings
        </Button>
      </section>

      <section className="space-y-3 rounded-2xl border border-[#E2E6EF] bg-white p-4 shadow-sm">
        <h2 className="text-sm font-semibold text-[#17213A]">Categories</h2>
        <div className="flex gap-2">
          <input
            className="flex-1 rounded-xl border border-[#E2E6EF] px-3 py-2 text-sm"
            placeholder="New category name"
            value={newCategory}
            onChange={(event) => setNewCategory(event.target.value)}
          />
          <Button
            type="button"
            variant="outline"
            disabled={createState.isLoading}
            onClick={() => void handleAddCategory()}
          >
            Add
          </Button>
        </div>
        <ul className="space-y-2">
          {(categoriesData?.items ?? []).map((category) => (
            <li
              key={category.id}
              className="flex items-center justify-between rounded-xl border border-[#E2E6EF] px-3 py-2 text-sm"
            >
              <span className={category.isActive ? 'text-[#17213A]' : 'text-[#98A2B3] line-through'}>
                {category.name}
              </span>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() =>
                  void updateCategory({ id: category.id, isActive: !category.isActive })
                }
              >
                {category.isActive ? 'Disable' : 'Enable'}
              </Button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
