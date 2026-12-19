import { Paperclip, X } from 'lucide-react'
import { useRef } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

import type { LeadJdDraft } from '../../api/leadsApi.types'
import { formatJdFileSize, JD_MAX_FILES, JD_MAX_FILE_BYTES } from './leadJdUtils'

type LeadJdFieldsProps = {
  value: LeadJdDraft
  onChange: (next: LeadJdDraft) => void
  onError: (message: string | null) => void
  disabled?: boolean
  idPrefix: string
}

/** Title, JD text and any number of files (PDF, images, documents…). */
export function LeadJdFields({ value, onChange, onError, disabled, idPrefix }: LeadJdFieldsProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  const addFiles = (list: FileList | null) => {
    if (!list?.length) return
    const incoming = Array.from(list)
    const tooBig = incoming.find((file) => file.size > JD_MAX_FILE_BYTES)
    if (tooBig) {
      onError(`${tooBig.name} is larger than 10 MB.`)
      return
    }
    const files = [...value.files, ...incoming]
    if (files.length > JD_MAX_FILES) {
      onError(`Attach at most ${JD_MAX_FILES} files at a time.`)
      return
    }
    onError(null)
    onChange({ ...value, files })
  }

  return (
    <div className="space-y-3">
      <div>
        <Label htmlFor={`${idPrefix}-title`}>JD title (optional)</Label>
        <Input
          id={`${idPrefix}-title`}
          className="mt-1"
          value={value.title}
          maxLength={200}
          disabled={disabled}
          placeholder="e.g. Senior React Developer"
          onChange={(event) => onChange({ ...value, title: event.target.value })}
        />
      </div>
      <div>
        <Label htmlFor={`${idPrefix}-text`}>JD text</Label>
        <Textarea
          id={`${idPrefix}-text`}
          className="mt-1 min-h-[110px]"
          value={value.text}
          maxLength={20000}
          disabled={disabled}
          placeholder="Paste the JD here if it came as text…"
          onChange={(event) => onChange({ ...value, text: event.target.value })}
        />
      </div>
      <div>
        <div className="flex items-center justify-between gap-2">
          <Label>JD files</Label>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5"
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
          >
            <Paperclip className="h-3.5 w-3.5" />
            Add files
          </Button>
        </div>
        <input
          ref={inputRef}
          type="file"
          multiple
          className="hidden"
          onChange={(event) => {
            addFiles(event.target.files)
            event.target.value = ''
          }}
        />
        {value.files.length > 0 ? (
          <ul className="mt-2 flex flex-wrap gap-2">
            {value.files.map((file, index) => (
              <li
                key={`${file.name}-${index}`}
                className="flex max-w-full items-center gap-1.5 rounded-lg border border-hrms-border bg-slate-50 px-2 py-1 text-xs text-hrms-navy"
              >
                <span className="max-w-[14rem] truncate" title={file.name}>
                  {file.name}
                </span>
                <span className="text-hrms-text-muted">{formatJdFileSize(file.size)}</span>
                <button
                  type="button"
                  className="rounded p-0.5 text-hrms-text-muted hover:bg-slate-200 hover:text-hrms-navy"
                  aria-label={`Remove ${file.name}`}
                  disabled={disabled}
                  onClick={() =>
                    onChange({ ...value, files: value.files.filter((_, i) => i !== index) })
                  }
                >
                  <X className="h-3 w-3" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-xs text-hrms-text-muted">
            PDF, images, Word or any other file, up to 10 MB each.
          </p>
        )}
      </div>
    </div>
  )
}
