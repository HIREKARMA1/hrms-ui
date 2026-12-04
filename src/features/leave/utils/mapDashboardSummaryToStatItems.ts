import type { LucideIcon } from 'lucide-react'
import { CalendarDays, CalendarRange, ClipboardList, History, PiggyBank, Stethoscope, TrendingDown } from 'lucide-react'

import type { LeaveStatItem, LeaveStatTone } from '../components/LeaveStatGrid'
import type { EmployeeLeaveDashboardSummaryCard } from '../types/api/employeeLeavePolicyDashboard.types'
import { formatDashboardSummaryLabel } from './formatLeaveBalanceDisplay'

function normalizedLabel(raw: string): string {
  return formatDashboardSummaryLabel(raw).toLowerCase()
}

function toneForLabel(label: string): LeaveStatTone {
  const l = normalizedLabel(label)
  if (l.includes('lop') || l.includes('loss of pay')) return 'danger'
  if (l.includes('used')) return 'neutral'
  if (l.includes('available')) return 'success'
  if (l.includes('pending')) return 'warning'
  if (l.includes('sick')) return 'warning'
  if (l.includes('annual') || l.includes('entitlement') || l.includes('paid leave')) return 'primary'
  return 'primary'
}

function iconForLabel(label: string): LucideIcon {
  const l = normalizedLabel(label)
  if (l.includes('lop') || l.includes('loss')) return TrendingDown
  if (l.includes('sick')) return Stethoscope
  if (l.includes('entitlement') || l.includes('annual')) return CalendarRange
  if (l.includes('accrual')) return PiggyBank
  if (l.includes('application') || l.includes('request')) return ClipboardList
  if (l.includes('history')) return History
  return CalendarDays
}

export function mapDashboardSummaryCardsToStatItems(
  cards: EmployeeLeaveDashboardSummaryCard[],
): LeaveStatItem[] {
  return cards.map((card) => ({
    label: formatDashboardSummaryLabel(card.label),
    value: card.value,
    icon: iconForLabel(card.label),
    tone: toneForLabel(card.label),
    valueVariant: 'number',
  }))
}