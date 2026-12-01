import type { LeaveTypeCode } from '../../constants/leaveTypeCodes'

export const OVERVIEW_CHART_COLORS = ['#0F766E', '#14B8A6'] as const

export function overviewChartColor(index: number): string {
  return OVERVIEW_CHART_COLORS[index % OVERVIEW_CHART_COLORS.length]
}

export function overviewChartColorByType(types: LeaveTypeCode[]): Record<LeaveTypeCode, string> {
  return Object.fromEntries(types.map((type, index) => [type, overviewChartColor(index)])) as Record<LeaveTypeCode, string>
}
