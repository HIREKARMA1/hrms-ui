import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Loader2 } from 'lucide-react'

import { Button } from '@/components/ui/button'

import { useGetMyWorksheetDayQuery } from '../api/worksheetsApi'
import { WorksheetUpdateForm } from '../components/WorksheetUpdateForm'
import { formatLongDayLabel, parseDateInput } from '../utils/worksheetTime'

function worksheetBasePath(pathname: string) {
  if (pathname.startsWith('/superadmin')) return '/superadmin/worksheet'
  if (pathname.startsWith('/hradmin')) return '/hradmin/worksheet'
  if (pathname.startsWith('/manager')) return '/manager/worksheet'
  return '/employee/worksheet'
}

export function WorksheetSlotEditorPage() {
  const { date = '', slotId = '' } = useParams()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const basePath = worksheetBasePath(pathname)
  const isNew = slotId === 'new'

  const { data: day, isLoading } = useGetMyWorksheetDayQuery(date, { skip: !date })
  const slot = isNew ? null : day?.slots.find((row) => row.id === slotId) ?? null
  const nextStart =
    [...(day?.slots ?? [])]
      .filter((row) => row.kind === 'WORK')
      .sort((a, b) => b.endMinutes - a.endMinutes)[0]?.endMinutes ?? undefined

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 p-6 text-sm text-[#667085]">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading…
      </div>
    )
  }

  if (day?.access && !day.access.editable && day.status !== 'SUBMITTED') {
    return <Navigate to={`${basePath}?date=${date}`} replace />
  }

  if (!isNew && !slot) {
    return (
      <div className="space-y-3 p-6">
        <p className="text-sm text-red-600">This update was not found.</p>
        <Button type="button" variant="outline" asChild>
          <Link to={`${basePath}?date=${date}`}>Back</Link>
        </Button>
      </div>
    )
  }

  if (day?.status === 'SUBMITTED') {
    return (
      <div className="mx-auto w-full max-w-xl space-y-4 p-6 pb-10">
        <div className="rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] p-5 text-sm text-[#047857]">
          <p className="font-semibold">This day is already submitted</p>
          <p className="mt-2 text-[#065F46]">
            Worksheet updates cannot be changed after EOD is submitted.
          </p>
        </div>
        <Button type="button" variant="outline" asChild>
          <Link to={`${basePath}?date=${date}`}>Back to worksheet</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-xl space-y-4 pb-10">
      <div className="flex items-start gap-3">
        <Button type="button" variant="ghost" size="icon" asChild>
          <Link to={`${basePath}?date=${date}`} aria-label="Back">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div>
          <h1 className="text-xl font-bold text-[#17213A]">
            {isNew ? 'Add update' : 'Edit update'}
          </h1>
          <p className="text-sm text-[#667085]">
            {formatLongDayLabel(parseDateInput(date))}
          </p>
        </div>
      </div>

      <section className="rounded-2xl border border-[#E2E6EF] bg-white p-4 shadow-sm">
        <WorksheetUpdateForm
          date={date}
          slot={slot}
          defaultStartMinutes={isNew ? nextStart : undefined}
          onCancel={() => navigate(`${basePath}?date=${date}`)}
          onSuccess={() => navigate(`${basePath}?date=${date}`)}
        />
      </section>
    </div>
  )
}
