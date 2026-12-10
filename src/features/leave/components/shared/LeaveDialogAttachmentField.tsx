/**
 * File attach control for leave dialogs — hidden native input, no "No file chosen" chrome.
 */

import { Paperclip } from 'lucide-react'
import { useRef } from 'react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type LeaveDialogAttachmentFieldProps = {
  id?: string
  attachmentName: string
  onAttachmentNameChange: (name: string) => void
  /** Compact row with outline button (email compose). */
  compact?: boolean
  needCert?: boolean
  chooseLabel?: string
}

export function LeaveDialogAttachmentField({
  id = 'leave-file',
  attachmentName,
  onAttachmentNameChange,
  compact = false,
  needCert = false,
  chooseLabel = 'Attach',
}: LeaveDialogAttachmentFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  const openPicker = () => {
    inputRef.current?.click()
  }

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    onAttachmentNameChange(event.target.files?.[0]?.name ?? '')
    event.target.value = ''
  }

  const hiddenInput = (
    <input
      ref={inputRef}
      id={id}
      type="file"
      tabIndex={-1}
      className="hidden"
      aria-hidden
      onChange={handleChange}
    />
  )

  if (compact) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        {hiddenInput}
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 gap-1.5 border-hrms-border"
          onClick={openPicker}
        >
          <Paperclip className="h-3.5 w-3.5" aria-hidden />
          {chooseLabel}
        </Button>
        {attachmentName ? (
          <span className="max-w-[min(100%,14rem)] truncate text-sm font-medium text-hrms-navy">
            {attachmentName}
          </span>
        ) : (
          <span className="text-xs text-hrms-text-muted">Optional</span>
        )}
        <p className={cn('w-full text-xs', needCert ? 'text-hrms-danger' : 'sr-only')}>
          {needCert ? 'Medical certificate required' : 'Optional attachment'}
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {hiddenInput}
      <Button
        type="button"
        variant="outline"
        className="w-full gap-2 border-dashed border-hrms-border py-6"
        onClick={openPicker}
      >
        <Paperclip className="h-4 w-4" aria-hidden />
        Click to attach a file
      </Button>
      {attachmentName ? (
        <p className="text-center text-xs font-medium text-hrms-navy">{attachmentName}</p>
      ) : null}
      <p className={cn('text-center text-xs', needCert ? 'text-hrms-danger' : 'text-hrms-text-muted')}>
        {needCert ? 'Medical certificate required' : 'Optional'}
      </p>
    </div>
  )
}