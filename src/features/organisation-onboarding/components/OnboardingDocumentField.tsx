import {
  Download,
  ExternalLink,
  Eye,
  FileText,
  FileType2,
  Image as ImageIcon,
  Loader2,
} from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

import {
  canInlinePreview,
  getOnboardingDocumentFileName,
  getOnboardingDocumentKind,
  normalizeOnboardingDocumentUrls,
  resolveOnboardingDocumentUrl,
  type OnboardingDocumentKind,
} from '../utils/onboardingDocumentUrl'

type OnboardingDocumentFieldProps = {
  label: string
  urls: string | null | undefined | Array<string | null | undefined>
  className?: string
}

function KindIcon({ kind, className }: { kind: OnboardingDocumentKind; className?: string }) {
  if (kind === 'image') return <ImageIcon className={className} aria-hidden />
  if (kind === 'pdf') return <FileText className={className} aria-hidden />
  return <FileType2 className={className} aria-hidden />
}

function kindLabel(kind: OnboardingDocumentKind) {
  if (kind === 'image') return 'Image'
  if (kind === 'pdf') return 'PDF'
  if (kind === 'office') return 'Office document'
  return 'File'
}

function openInNewTab(url: string) {
  window.open(url, '_blank', 'noopener,noreferrer')
}

function triggerDownload(url: string, fileName: string) {
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.target = '_blank'
  anchor.rel = 'noopener noreferrer'
  anchor.download = fileName
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
}

export function OnboardingDocumentField({
  label,
  urls,
  className,
}: OnboardingDocumentFieldProps) {
  const items = useMemo(() => normalizeOnboardingDocumentUrls(urls), [urls])

  return (
    <div className={cn('min-w-0', className)}>
      <p className="text-xs font-medium text-slate-500">{label}</p>
      {items.length === 0 ? (
        <p className="mt-0.5 text-sm text-navy">Not uploaded</p>
      ) : (
        <ul className="mt-2 space-y-2">
          {items.map((rawUrl, index) => (
            <OnboardingDocumentRow
              key={`${rawUrl}-${index}`}
              rawUrl={rawUrl}
              label={items.length > 1 ? `${label} ${index + 1}` : label}
            />
          ))}
        </ul>
      )}
    </div>
  )
}

type OnboardingDocumentRowProps = {
  rawUrl: string
  label: string
  /** Display name; defaults to the last URL path segment. */
  fileName?: string
  /** Extra actions rendered after Preview / Download (e.g. replace, remove). */
  actions?: ReactNode
  /** Show the "Open" (new tab) action. */
  allowOpen?: boolean
}

export function OnboardingDocumentRow({
  rawUrl,
  label,
  fileName: fileNameOverride,
  actions,
  allowOpen = true,
}: OnboardingDocumentRowProps) {
  const resolvedUrl = resolveOnboardingDocumentUrl(rawUrl)
  const kind = getOnboardingDocumentKind(resolvedUrl)
  const fileName = fileNameOverride?.trim() || getOnboardingDocumentFileName(resolvedUrl, label)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [imageLoading, setImageLoading] = useState(kind === 'image')
  const [thumbFailed, setThumbFailed] = useState(false)

  const openPreview = () => {
    setLoadError(null)
    setImageLoading(kind === 'image')
    setPreviewOpen(true)
  }

  return (
    <>
      <li className="flex flex-col gap-2 rounded-xl border border-border-soft bg-[#F7F8FC] px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-2.5">
          {kind === 'image' && !thumbFailed ? (
            <button
              type="button"
              className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-border-soft bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]"
              onClick={openPreview}
              aria-label={`Preview ${label}`}
            >
              <img
                src={resolvedUrl}
                alt=""
                className="h-full w-full object-cover"
                onError={() => setThumbFailed(true)}
              />
            </button>
          ) : (
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-border-soft bg-white text-[#0F766E]">
              <KindIcon kind={kind} className="h-4 w-4" />
            </div>
          )}
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-navy" title={fileName}>
              {fileName}
            </p>
            <p className="text-xs text-text-secondary">
              {thumbFailed
                ? 'Preview unavailable — the link may have expired or is inaccessible'
                : kindLabel(kind)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 self-end sm:self-center">
          {canInlinePreview(kind) ? (
            <Button type="button" size="sm" variant="outline" className="h-8" onClick={openPreview}>
              <Eye className="mr-1.5 h-3.5 w-3.5" />
              Preview
            </Button>
          ) : null}
          {allowOpen ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8"
              onClick={() => openInNewTab(resolvedUrl)}
            >
              <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
              Open
            </Button>
          ) : null}
          <Button
            type="button"
            size="sm"
            className="h-8 bg-[#0F766E] hover:bg-[#115E59]"
            onClick={() => triggerDownload(resolvedUrl, fileName)}
          >
            <Download className="mr-1.5 h-3.5 w-3.5" />
            Download
          </Button>
          {actions}
        </div>
      </li>

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-hidden">
          <DialogHeader>
            <DialogTitle>{label}</DialogTitle>
            <DialogDescription className="truncate">{fileName}</DialogDescription>
          </DialogHeader>

          {loadError ? (
            <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {loadError}
            </p>
          ) : kind === 'image' ? (
            <div className="relative flex max-h-[65vh] items-center justify-center overflow-auto rounded-xl border border-border-soft bg-[#F7F8FC] p-3">
              {imageLoading ? (
                <div className="absolute inset-0 flex items-center justify-center text-sm text-text-secondary">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Loading preview…
                </div>
              ) : null}
              <img
                src={resolvedUrl}
                alt={label}
                className="max-h-[65vh] w-auto max-w-full object-contain"
                onLoad={() => setImageLoading(false)}
                onError={() => {
                  setImageLoading(false)
                  setLoadError(
                    'This image could not be loaded. The link may have expired or is inaccessible.',
                  )
                }}
              />
            </div>
          ) : kind === 'pdf' ? (
            <div className="space-y-2">
              <div className="overflow-hidden rounded-xl border border-border-soft bg-[#F7F8FC]">
                <iframe title={label} src={resolvedUrl} className="h-[65vh] w-full bg-white" />
              </div>
              <p className="text-xs text-text-secondary">
                If the preview stays blank, the link may have expired or is inaccessible. Use
                Download instead.
              </p>
            </div>
          ) : (
            <p className="rounded-xl border border-dashed border-border-soft px-4 py-8 text-center text-sm text-text-secondary">
              Inline preview is not available for this file type. Use Download instead.
            </p>
          )}

          <div className="flex flex-wrap justify-end gap-2">
            {allowOpen ? (
              <Button type="button" variant="outline" onClick={() => openInNewTab(resolvedUrl)}>
                <ExternalLink className="mr-1.5 h-4 w-4" />
                Open original
              </Button>
            ) : null}
            <Button
              type="button"
              className="bg-[#0F766E] hover:bg-[#115E59]"
              onClick={() => triggerDownload(resolvedUrl, fileName)}
            >
              <Download className="mr-1.5 h-4 w-4" />
              Download
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
