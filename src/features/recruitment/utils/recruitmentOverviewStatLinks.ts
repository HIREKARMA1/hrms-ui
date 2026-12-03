import type { LucideIcon } from 'lucide-react'
import {
  Briefcase,
  CalendarClock,
  CheckCircle2,
  FileCheck2,
  Handshake,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react'

import { recruitmentWorkspacePrefix } from './recruitmentRoutes'

export type RecruitmentOverviewStat = {
  label: string
  value: number | string
  icon: LucideIcon
  to: string
}

type OverviewCounts = {
  openJobs: number
  totalCandidates: number
  totalApplications: number
  shortlisted: number
  interviewsScheduled: number
  offersReleased: number
  joined: number
  pendingOffers: number
}

export function recruitmentOverviewStatsFromData(
  pathname: string,
  data: OverviewCounts,
): RecruitmentOverviewStat[] {
  const workspace = recruitmentWorkspacePrefix(pathname)
  const recruitmentPath = `/${workspace}/recruitment`
  return [
    { label: 'Total Open Jobs', value: data.openJobs, icon: Briefcase, to: `${recruitmentPath}/jobs` },
    { label: 'Total Candidates', value: data.totalCandidates, icon: Users, to: `${recruitmentPath}/candidates` },
    { label: 'Applications Received', value: data.totalApplications, icon: FileCheck2, to: `${recruitmentPath}/pipeline` },
    {
      label: 'Candidates Shortlisted',
      value: data.shortlisted,
      icon: UserCheck,
      to: `${recruitmentPath}/pipeline?status=SHORTLISTED`,
    },
    {
      label: 'Interviews Scheduled',
      value: data.interviewsScheduled,
      icon: CalendarClock,
      to: `${recruitmentPath}/interviews`,
    },
    { label: 'Offers Released', value: data.offersReleased, icon: Handshake, to: `${recruitmentPath}/offers` },
    {
      label: 'Candidates Joined',
      value: data.joined,
      icon: CheckCircle2,
      to: `${recruitmentPath}/pipeline?status=JOINED`,
    },
    { label: 'Pending Offers', value: data.pendingOffers, icon: Wallet, to: `${recruitmentPath}/offers` },
  ]
}

/** Compact dashboard tiles (no pending offers). */
export function recruitmentDashboardMiniStats(
  base: `/hradmin` | `/superadmin`,
  data: Pick<
    OverviewCounts,
    'openJobs' | 'totalCandidates' | 'totalApplications' | 'interviewsScheduled' | 'offersReleased' | 'joined'
  >,
): Array<{ label: string; value: number; to: string }> {
  const recruitmentPath = `${base}/recruitment`
  return [
    { label: 'Open Jobs', value: data.openJobs, to: `${recruitmentPath}/jobs` },
    { label: 'Candidates', value: data.totalCandidates, to: `${recruitmentPath}/candidates` },
    { label: 'Applications', value: data.totalApplications, to: `${recruitmentPath}/pipeline` },
    { label: 'Interviews', value: data.interviewsScheduled, to: `${recruitmentPath}/interviews` },
    { label: 'Offers', value: data.offersReleased, to: `${recruitmentPath}/offers` },
    { label: 'Joined', value: data.joined, to: `${recruitmentPath}/pipeline?status=JOINED` },
  ]
}