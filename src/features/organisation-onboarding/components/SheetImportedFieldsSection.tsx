import { ExternalLink, Loader2, Trash2 } from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

import type {
  SheetImportedFieldEntry,
  SheetImportedFieldsPayload,
} from '../api/organisationOnboardingApi.types'

export type { SheetImportedFieldEntry, SheetImportedFieldsPayload } from '../api/organisationOnboardingApi.types'

function isUrl(value: string): boolean {
  return /^https?:\/\//i.test(value.trim())
}

type SheetImportedFieldsSectionProps = {
  data: SheetImportedFieldsPayload | null | undefined
  className?: string
  title?: string
  /** HR edit: show remove control per field. */
  allowRemove?: boolean
  removingColumnIndex?: number | null
  onRemoveField?: (field: SheetImportedFieldEntry) => void | Promise<void>
}

export function SheetImportedFieldsSection({
  data,
  className,
  title = 'Imported from Google Form',
  allowRemove = false,
  removingColumnIndex = null,
  onRemoveField,
}: SheetImportedFieldsSectionProps) {
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [pendingRemove, setPendingRemove] = useState<SheetImportedFieldEntry | null>(null)

  if (!data?.fields?.length) return null

  async function handleConfirmRemove() {
    if (!pendingRemove || !onRemoveField) return
    try {
      await onRemoveField(pendingRemove)
      setConfirmOpen(false)
      setPendingRemove(null)
    } catch {
      setConfirmOpen(false)
    }
  }

  function openRemoveConfirm(field: SheetImportedFieldEntry) {
    setPendingRemove(field)
    setConfirmOpen(true)
  }

  return (
    <section
      className={cn(
        'rounded-2xl border border-border-soft bg-white p-5 shadow-sm',
        className,
      )}
    >
      <header className="border-b border-border-soft/80 pb-4">
        <h2 className="text-base font-semibold text-navy">{title}</h2>
        <p className="mt-1 text-xs text-text-secondary">
          Response row {data.sheetRowNumber} in the spreadsheet · Last updated{' '}
          {new Date(data.importedAt).toLocaleString()}
        </p>
        {allowRemove ? (
          <p className="mt-2 text-xs text-text-secondary">
            Use Remove to drop a field from this block only. Values on the main profile form are
            not changed automatically.
          </p>
        ) : null}
      </header>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {data.fields.map((field) => (
          <ImportedFieldCard
            key={`${field.columnIndex}-${field.label}`}
            field={field}
            allowRemove={allowRemove}
            isRemoving={removingColumnIndex === field.columnIndex}
            onRemove={allowRemove && onRemoveField ? openRemoveConfirm : undefined}
          />
        ))}
      </div>

      <Dialog
        open={confirmOpen}
        onOpenChange={(open) => {
          setConfirmOpen(open)
          if (!open) setPendingRemove(null)
        }}
      >
        <DialogContent className="max-w-md gap-0 p-0">
          <DialogHeader className="border-b border-border-soft px-5 py-4">
            <DialogTitle>Remove imported field?</DialogTitle>
            <DialogDescription className="pt-1">
              {pendingRemove ? (
                <>
                  <span className="font-medium text-navy">{pendingRemove.label}</span> will be
                  removed from this employee&apos;s Google Form import block. Values on the main
                  profile form are not changed.
                </>
              ) : (
                'This field will be removed from the import block only.'
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 px-5 py-4">
            <Button
              type="button"
              variant="outline"
              disabled={
                pendingRemove !== null && removingColumnIndex === pendingRemove.columnIndex
              }
              onClick={() => {
                setConfirmOpen(false)
                setPendingRemove(null)
              }}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              disabled={
                !pendingRemove ||
                removingColumnIndex === pendingRemove.columnIndex
              }
              onClick={() => void handleConfirmRemove()}
            >
              {pendingRemove && removingColumnIndex === pendingRemove.columnIndex ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : null}
              Remove field
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  )
}

function ImportedFieldCard({
  field,
  allowRemove,
  isRemoving,
  onRemove,
}: {
  field: SheetImportedFieldEntry
  allowRemove: boolean
  isRemoving: boolean
  onRemove?: (field: SheetImportedFieldEntry) => void
}) {
  const url = isUrl(field.value)

  return (
    <article className="flex min-h-[88px] flex-col rounded-xl border border-border-soft bg-gradient-to-b from-slate-50/90 to-slate-50/40 p-3.5">
      <div className="flex items-start justify-between gap-3">
        <p className="min-w-0 flex-1 text-[11px] font-semibold uppercase leading-snug tracking-wide text-slate-500">
          {field.label}
        </p>
        {allowRemove && onRemove ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 shrink-0 gap-1.5 border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-600 shadow-sm hover:border-red-200 hover:bg-red-50 hover:text-red-700"
            disabled={isRemoving}
            onClick={() => void onRemove(field)}
          >
            {isRemoving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Trash2 className="h-3.5 w-3.5" aria-hidden />
            )}
            Remove
          </Button>
        ) : null}
      </div>

      {url ? (
        <a
          href={field.value.trim()}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex w-fit items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-sm font-medium text-brand-600 ring-1 ring-slate-200/80 transition-colors hover:bg-brand-50 hover:ring-brand-200"
        >
          View document
          <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-75" aria-hidden />
        </a>
      ) : (
        <p className="mt-3 text-sm font-medium leading-relaxed text-navy whitespace-pre-wrap break-words">
          {field.value.trim() || '—'}
        </p>
      )}
    </article>
  )
}