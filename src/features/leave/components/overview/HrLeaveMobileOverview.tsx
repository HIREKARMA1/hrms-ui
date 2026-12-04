/**
 * Mobile leave overview for HR Admin / Super Admin — mirrors employee leave visual language.
 */

import {
  Building2,
  CalendarCheck,
  CalendarDays,
  Clock,
  FileText,
  Users,
  WalletCards,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'

import { cn } from '@/lib/utils'

import type { HrOverviewNavigate } from '../../context/hrOverviewNavigate'
import { leavePathForTab } from '../../utils/leaveSectionRoutes'

type OverviewNavTab = Parameters<HrOverviewNavigate>[0]
import { OverviewAttentionSection } from './OverviewAttentionSection'
import type { LeaveSnapshot } from '../../services/leaveService'
import type { AttentionSummary } from '../../utils/buildAttentionSummary'

type StatItem = {
  label: string
  value: string
  detail: string
  icon: LucideIcon
  tileClass: string
  iconClass: string
  to?: string
}

type HrLeaveMobileOverviewProps = {
  leaveBase: string
  adminBase: `/hradmin` | `/superadmin` | null
  superAdmin: boolean
  stats: StatItem[]
  statsLoading?: boolean
  snapshot: LeaveSnapshot | null
  onNavigate: HrOverviewNavigate
  loading?: boolean
  error?: string | null
  onRetry?: () => void
  attentionSummary?: AttentionSummary | null
  attentionLoading?: boolean
  attentionError?: string | null
  onRetryAttention?: () => void
}

export function HrLeaveMobileOverview({
  leaveBase,
  adminBase,
  superAdmin,
  stats,
  statsLoading,
  snapshot,
  onNavigate,
  loading,
  error,
  onRetry,
  attentionSummary,
  attentionLoading,
  attentionError,
  onRetryAttention,
}: HrLeaveMobileOverviewProps) {
  const shortcuts: Array<{
    title: string
    subtitle: string
    icon: LucideIcon
    tab?: OverviewNavTab
    to?: string
  }> = [
    {
      title: 'Leave requests',
      subtitle: 'Approve and review',
      icon: FileText,
      tab: 'Requests',
    },
    {
      title: 'Calendar',
      subtitle: 'Who is away',
      icon: CalendarDays,
      tab: 'Calendar',
    },
    {
      title: 'Balances',
      subtitle: 'Team leave balances',
      icon: WalletCards,
      tab: 'Balances',
    },
    {
      title: 'Employees',
      subtitle: 'Directory',
      icon: Users,
      to: adminBase ? `${adminBase}/employees` : undefined,
    },
  ]

  return (
    <div className="space-y-4 lg:hidden">
      <section className="space-y-1">
        <h2 className="text-[20px] font-bold text-[#17213A]">
          {superAdmin ? 'Leave overview' : 'Leave management'}
        </h2>
        <p className="text-[13px] text-[#667085]">
          Track pending approvals, who is away, and organisation leave health.
        </p>
        <div className="grid grid-cols-2 gap-2 pt-2">
          <button
            type="button"
            className="inline-flex h-11 items-center justify-center rounded-xl bg-[#0F766E] px-3 text-sm font-semibold text-white"
            onClick={() => onNavigate('Requests', { segment: 'action' })}
          >
            Review requests
          </button>
          <button
            type="button"
            className="inline-flex h-11 items-center justify-center rounded-xl border border-[#99F6E4] bg-[#F0FDFA] px-3 text-sm font-semibold text-[#0F766E]"
            onClick={() => onNavigate('Calendar')}
          >
            Open calendar
          </button>
        </div>
      </section>

      <section className="space-y-2.5">
        <h3 className="text-[16px] font-bold text-[#17213A]">Today at a glance</h3>
        <div className="grid grid-cols-2 gap-3">
          {stats.map((stat) => {
            const Icon = stat.icon
            const body = (
              <div className="flex min-h-[96px] flex-col justify-between rounded-[1.25rem] border border-[#E8EBF2] bg-white p-3.5 shadow-[0_2px_8px_rgba(23,33,58,0.04)]">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[12px] font-medium text-[#667085]">{stat.label}</p>
                  <span
                    className={cn(
                      'flex h-8 w-8 items-center justify-center rounded-lg',
                      stat.tileClass,
                    )}
                  >
                    <Icon className={cn('h-4 w-4', stat.iconClass)} />
                  </span>
                </div>
                <div>
                  <p className="text-[22px] font-bold tabular-nums text-[#17213A]">
                    {statsLoading ? '—' : stat.value}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#667085]">{stat.detail}</p>
                </div>
              </div>
            )
            return stat.to ? (
              <Link key={stat.label} to={stat.to} className="no-underline">
                {body}
              </Link>
            ) : (
              <div key={stat.label}>{body}</div>
            )
          })}
        </div>
      </section>

      <section className="space-y-2.5">
        <h3 className="text-[16px] font-bold text-[#17213A]">Shortcuts</h3>
        <div className="divide-y divide-[#EEF0F6] rounded-[1.25rem] border border-[#E8EBF2] bg-white shadow-[0_2px_8px_rgba(23,33,58,0.04)]">
          {shortcuts.map((item) => {
            const Icon = item.icon
            const content = (
              <span className="flex items-center gap-3 px-4 py-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F0FDFA] text-[#0F766E]">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] font-semibold text-[#17213A]">
                    {item.title}
                  </span>
                  <span className="block text-[12px] text-[#667085]">{item.subtitle}</span>
                </span>
              </span>
            )
            if (item.tab) {
              return (
                <button
                  key={item.title}
                  type="button"
                  className="block w-full text-left"
                  onClick={() => onNavigate(item.tab!)}
                >
                  {content}
                </button>
              )
            }
            if (item.to) {
              return (
                <Link key={item.title} to={item.to} className="block no-underline">
                  {content}
                </Link>
              )
            }
            return null
          })}
        </div>
      </section>

      <section className="space-y-2.5">
        <h3 className="text-[16px] font-bold text-[#17213A]">Needs attention</h3>
        <div className="overflow-hidden rounded-[1.25rem] border border-[#E8EBF2] bg-white p-3 shadow-[0_2px_8px_rgba(23,33,58,0.04)]">
          <OverviewAttentionSection
            snapshot={snapshot}
            onNavigate={onNavigate}
            loading={loading}
            error={error}
            onRetry={onRetry}
            attentionSummary={attentionSummary}
            attentionLoading={attentionLoading}
            attentionError={attentionError}
            onRetryAttention={onRetryAttention}
          />
        </div>
        <Link
          to={leavePathForTab('Requests', leaveBase)}
          className="inline-flex text-[13px] font-semibold text-[#0F766E] no-underline"
        >
          Open all requests
        </Link>
      </section>
    </div>
  )
}

export function buildHrLeaveMobileStats(input: {
  onLeaveToday: string
  onLeaveDetail: string
  upcoming: string
  upcomingDetail: string
  pending: string
  pendingDetail: string
  active: string
  activeDetail: string
  calendarPath: string
  requestsPath: string
  employeesPath?: string
}): StatItem[] {
  return [
    {
      label: 'On leave today',
      value: input.onLeaveToday,
      detail: input.onLeaveDetail,
      icon: Users,
      tileClass: 'bg-[#CCFBF1]',
      iconClass: 'text-[#0F766E]',
      to: input.calendarPath,
    },
    {
      label: 'Upcoming (7 days)',
      value: input.upcoming,
      detail: input.upcomingDetail,
      icon: CalendarCheck,
      tileClass: 'bg-[#E7F6EC]',
      iconClass: 'text-[#16A34A]',
      to: input.calendarPath,
    },
    {
      label: 'Pending requests',
      value: input.pending,
      detail: input.pendingDetail,
      icon: Clock,
      tileClass: 'bg-[#FEF3DC]',
      iconClass: 'text-[#B45309]',
      to: input.requestsPath,
    },
    {
      label: 'Active employees',
      value: input.active,
      detail: input.activeDetail,
      icon: Building2,
      tileClass: 'bg-[#EEF0F6]',
      iconClass: 'text-[#667085]',
      to: input.employeesPath,
    },
  ]
}
