import { Loader2, RefreshCw } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { getApiErrorMessage } from '@/services/api/errors'

import {
  useGetEmployeeSheetColumnsQuery,
  useGetEmployeeSheetRowCandidatesQuery,
  useImportEmployeeSheetMutation,
} from '../api/employeesApi'

type EmployeeSheetImportDialogProps = {
  employeeId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onSaved?: () => void
}

export function EmployeeSheetImportDialog({
  employeeId,
  open,
  onOpenChange,
  onSaved,
}: EmployeeSheetImportDialogProps) {
  const [refreshKey, setRefreshKey] = useState(0)
  const [selectedRow, setSelectedRow] = useState<string>('')
  const [selectedIndices, setSelectedIndices] = useState<Set<number>>(new Set())
  const [error, setError] = useState<string | null>(null)
  const [columnFilter, setColumnFilter] = useState('')

  const sheetRowNumber = selectedRow ? Number(selectedRow) : undefined

  const columnsQuery = useGetEmployeeSheetColumnsQuery(
    { refresh: refreshKey > 0 },
    { skip: !open },
  )
  const candidatesQuery = useGetEmployeeSheetRowCandidatesQuery(
    {
      employeeId,
      refresh: refreshKey > 0,
      sheetRowNumber:
        sheetRowNumber && Number.isFinite(sheetRowNumber) ? sheetRowNumber : undefined,
    },
    { skip: !open },
  )
  const [importSheet, importState] = useImportEmployeeSheetMutation()

  const columns =
    columnsQuery.data?.columns?.length
      ? columnsQuery.data.columns
      : (candidatesQuery.data?.columns ?? [])
  const matches = candidatesQuery.data?.matches ?? []

  const filteredColumns = useMemo(() => {
    const q = columnFilter.trim().toLowerCase()
    if (!q) return columns
    return columns.filter((col) => col.label.toLowerCase().includes(q))
  }, [columnFilter, columns])

  useEffect(() => {
    if (!open) return
    if (selectedRow) return
    const top = matches[0]
    if (top) setSelectedRow(String(top.sheetRowNumber))
  }, [open, matches, selectedRow])

  useEffect(() => {
    if (!open) {
      setSelectedIndices(new Set())
      setSelectedRow('')
      setRefreshKey(0)
      setError(null)
      setColumnFilter('')
    }
  }, [open])

  const previewByIndex = useMemo(() => {
    const map = new Map<number, string>()
    if (!sheetRowNumber || !candidatesQuery.data?.previewRow) return map
    candidatesQuery.data.previewRow.forEach((cell, index) => {
      map.set(index, cell)
    })
    return map
  }, [candidatesQuery.data?.previewRow, sheetRowNumber])

  function toggleColumn(index: number, checked: boolean) {
    setSelectedIndices((prev) => {
      const next = new Set(prev)
      if (checked) next.add(index)
      else next.delete(index)
      return next
    })
  }

  function selectAllColumns() {
    const visible = filteredColumns.map((c) => c.index)
    setSelectedIndices((prev) => new Set([...prev, ...visible]))
  }

  function clearColumns() {
    setSelectedIndices(new Set())
  }

  async function handleRefresh() {
    setRefreshKey((k) => k + 1)
    setError(null)
    await Promise.all([columnsQuery.refetch(), candidatesQuery.refetch()])
  }

  async function handleSave() {
    setError(null)
    if (!sheetRowNumber || !Number.isFinite(sheetRowNumber)) {
      setError('Choose a sheet row to import.')
      return
    }
    if (selectedIndices.size === 0) {
      setError('Select at least one column.')
      return
    }
    try {
      await importSheet({
        id: employeeId,
        body: {
          sheetRowNumber,
          columnIndices: [...selectedIndices].sort((a, b) => a - b),
        },
      }).unwrap()
      onSaved?.()
      onOpenChange(false)
    } catch (err) {
      setError(getApiErrorMessage(err, 'Import failed.'))
    }
  }

  const loading = columnsQuery.isLoading || candidatesQuery.isLoading
  const loadError =
    columnsQuery.isError || candidatesQuery.isError
      ? getApiErrorMessage(
          columnsQuery.error ?? candidatesQuery.error,
          'Could not load the onboarding sheet.',
        )
      : null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[min(92vh,800px)] max-w-lg flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
        <DialogHeader className="border-b border-border-soft px-5 py-4">
          <DialogTitle>Import from Google Form responses</DialogTitle>
          <DialogDescription>
            Choose the form response row, then tick the sheet columns to copy onto this employee
            profile. Refresh after you change the spreadsheet.
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={loading || importState.isLoading}
              onClick={() => void handleRefresh()}
            >
              <RefreshCw className={cnRefresh(loading)} />
              Refresh from sheet
            </Button>
            {columnsQuery.data ? (
              <span className="text-xs text-text-secondary">
                {columns.length} sheet columns · {columnsQuery.data.rowCount} form responses
              </span>
            ) : null}
          </div>

          {loadError ? (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {loadError}
            </p>
          ) : null}

          <div>
            <Label>Sheet row</Label>
            <Select value={selectedRow} onValueChange={setSelectedRow} disabled={loading}>
              <SelectTrigger className="mt-1.5">
                <SelectValue placeholder="Select response row" />
              </SelectTrigger>
              <SelectContent>
                {matches.map((match) => (
                  <SelectItem key={match.sheetRowNumber} value={String(match.sheetRowNumber)}>
                    Row {match.sheetRowNumber}
                    {match.previewName ? ` · ${match.previewName}` : ''}
                    {match.previewEmail ? ` · ${match.previewEmail}` : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Label className="text-sm font-medium">Form fields to import</Label>
              <div className="flex gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={selectAllColumns}>
                  All visible
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={clearColumns}>
                  Clear
                </Button>
              </div>
            </div>
            <Input
              placeholder="Search columns…"
              value={columnFilter}
              onChange={(e) => setColumnFilter(e.target.value)}
              disabled={loading}
              className="h-9"
            />
          </div>

          {loading ? (
            <SheetImportLoading />
          ) : (
            <ul className="max-h-[min(42vh,360px)] space-y-2 overflow-y-auto rounded-xl border border-border-soft p-3">
              {filteredColumns.map((col) => {
                const checked = selectedIndices.has(col.index)
                const preview = previewByIndex.get(col.index)
                return (
                  <li key={col.key} className="flex items-start gap-3">
                    <Checkbox
                      id={`emp-col-${col.index}`}
                      checked={checked}
                      onCheckedChange={(value) =>
                        toggleColumn(col.index, value === true)
                      }
                    />
                    <label
                      htmlFor={`emp-col-${col.index}`}
                      className="flex-1 cursor-pointer text-sm leading-snug"
                    >
                      <span className="font-medium text-navy">{col.label}</span>
                      {preview?.trim() ? (
                        <span className="mt-0.5 block text-xs text-text-secondary line-clamp-2">
                          {preview.trim()}
                        </span>
                      ) : null}
                    </label>
                  </li>
                )
              })}
              {filteredColumns.length === 0 ? (
                <li className="py-6 text-center text-sm text-text-secondary">
                  No columns match your search.
                </li>
              ) : null}
            </ul>
          )}

          {error ? (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          ) : null}
        </div>

        <DialogFooter className="border-t border-border-soft px-5 py-4">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() => void handleSave()}
            disabled={importState.isLoading || loading}
          >
            {importState.isLoading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : null}
            Save import
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function SheetImportLoading() {
  return (
    <div className="flex items-center justify-center rounded-xl border border-dashed border-border-soft py-10">
      <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
    </div>
  )
}

function cnRefresh(loading: boolean) {
  return `mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`
}