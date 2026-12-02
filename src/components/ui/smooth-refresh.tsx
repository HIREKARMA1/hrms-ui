/**
 * Shared soft-refresh UX: spinning button label, teal progress sweep, content
 * stays visible (no skeleton hide/flash).
 */
import { RefreshCw } from 'lucide-react'
import { useCallback, useState, type ReactNode } from 'react'

import { Button, type ButtonProps } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const DEFAULT_MIN_ANIMATION_MS = 450

export type SmoothRefreshControls = {
  /** True while local animation or an external fetch is in flight. */
  isRefreshing: boolean
  run: (task: () => void | Promise<unknown>) => Promise<void>
}

type UseSmoothRefreshOptions = {
  /** Pass query `isFetching` (optionally gated on existing data) for soft state. */
  isFetching?: boolean
  /** Minimum time the animation stays visible. */
  minMs?: number
}

export function useSmoothRefresh(
  options: UseSmoothRefreshOptions = {},
): SmoothRefreshControls {
  const { isFetching = false, minMs = DEFAULT_MIN_ANIMATION_MS } = options
  const [refreshing, setRefreshing] = useState(false)

  const run = useCallback(
    async (task: () => void | Promise<unknown>) => {
      if (refreshing) return
      setRefreshing(true)
      const startedAt = Date.now()
      try {
        await task()
      } finally {
        const remaining = minMs - (Date.now() - startedAt)
        if (remaining > 0) {
          await new Promise((resolve) => window.setTimeout(resolve, remaining))
        }
        setRefreshing(false)
      }
    },
    [minMs, refreshing],
  )

  return {
    isRefreshing: refreshing || isFetching,
    run,
  }
}

type SmoothRefreshButtonProps = Omit<ButtonProps, 'onClick' | 'children'> & {
  isRefreshing: boolean
  onRefresh: () => void
  label?: string
  refreshingLabel?: string
}

export function SmoothRefreshButton({
  isRefreshing,
  onRefresh,
  label = 'Refresh',
  refreshingLabel = 'Refreshing…',
  className,
  disabled,
  variant = 'outline',
  type = 'button',
  ...rest
}: SmoothRefreshButtonProps) {
  return (
    <Button
      type={type}
      variant={variant}
      onClick={onRefresh}
      disabled={disabled || isRefreshing}
      aria-busy={isRefreshing}
      className={cn(
        'transition-colors',
        isRefreshing && 'border-teal/40 bg-teal-soft/40 text-teal',
        className,
      )}
      {...rest}
    >
      <RefreshCw
        className={cn('h-4 w-4', isRefreshing && 'hrms-refresh-spin')}
        aria-hidden
      />
      {isRefreshing ? refreshingLabel : label}
    </Button>
  )
}

type SmoothRefreshFrameProps = {
  refreshing: boolean
  children: ReactNode
  className?: string
}

/** Wraps list/table cards with the top progress sweep while refreshing. */
export function SmoothRefreshFrame({
  refreshing,
  children,
  className,
}: SmoothRefreshFrameProps) {
  return (
    <div className={cn('relative overflow-hidden', className)}>
      {refreshing ? (
        <div
          className="hrms-refresh-overlay pointer-events-none absolute inset-x-0 top-0 z-10 h-0.5 overflow-hidden bg-teal-soft"
          aria-hidden
        >
          <div className="hrms-refresh-progress h-full w-1/3 rounded-full bg-teal" />
        </div>
      ) : null}
      <div
        className={cn(
          'transition-[filter,opacity] duration-300 ease-out',
          refreshing ? 'opacity-[0.92]' : 'opacity-100',
        )}
      >
        {children}
      </div>
    </div>
  )
}
