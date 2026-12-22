import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

import {
  PayrollDialogBody,
  PayrollDialogCloseButton,
  PayrollDialogContent,
  PayrollDialogFooter,
  PayrollDialogHeader,
  PayrollDialogOverlay,
  PayrollDialogPortal,
  PayrollDialogRoot,
} from '../shared/PayrollDialog'

export function RecordDialog({
  title,
  description,
  size = 'md',
  header,
  footer,
  onClose,
  children,
}: {
  title: string
  description: string
  size?: 'sm' | 'md' | 'lg'
  header?: ReactNode
  footer?: ReactNode
  onClose: () => void
  children: ReactNode
}) {
  return (
    <PayrollDialogRoot open onOpenChange={(open) => (open ? undefined : onClose())}>
      <PayrollDialogPortal>
        <PayrollDialogOverlay />
        <PayrollDialogContent size={size} className="flex max-h-[min(92vh,860px)] flex-col p-0">
          <PayrollDialogHeader title={title} description={description}>
            {header}
          </PayrollDialogHeader>
          <PayrollDialogBody>{children}</PayrollDialogBody>
          {footer ? <PayrollDialogFooter>{footer}</PayrollDialogFooter> : null}
          <PayrollDialogCloseButton />
        </PayrollDialogContent>
      </PayrollDialogPortal>
    </PayrollDialogRoot>
  )
}

export function Notice({
  tone,
  children,
}: {
  tone: 'info' | 'warning' | 'danger'
  children: ReactNode
}) {
  return (
    <div
      role={tone === 'info' ? 'status' : 'alert'}
      className={cn(
        'rounded-xl px-3 py-2.5 text-sm',
        tone === 'info' && 'bg-emerald-50 text-emerald-900',
        tone === 'warning' && 'bg-amber-50 text-amber-900',
        tone === 'danger' && 'bg-rose-50 text-rose-900',
      )}
    >
      {children}
    </div>
  )
}

export function MetricTile({
  label,
  value,
  emphasize,
}: {
  label: string
  value: string
  emphasize?: boolean
}) {
  return (
    <div
      className={cn(
        'rounded-xl px-3 py-2.5',
        emphasize ? 'bg-emerald-100/70' : 'bg-hrms-muted-bg',
      )}
    >
      <p className="text-xs text-hrms-text-secondary">{label}</p>
      <p className="mt-0.5 text-lg font-bold tabular-nums text-hrms-navy">{value}</p>
    </div>
  )
}

export type TrackerStep = { label: string; state: 'done' | 'current' | 'todo' }

export function StepTracker({ steps }: { steps: TrackerStep[] }) {
  return (
    <ol className="mt-3 flex flex-wrap gap-1.5">
      {steps.map((step, index) => (
        <li
          key={step.label}
          className={cn(
            'rounded-md px-2.5 py-1 text-xs font-semibold',
            step.state === 'done' && 'bg-hrms-primary text-white',
            step.state === 'current' && 'bg-hrms-lavender text-hrms-primary',
            step.state === 'todo' && 'bg-slate-100 text-hrms-text-muted',
          )}
        >
          {index + 1}. {step.label}
        </li>
      ))}
    </ol>
  )
}
