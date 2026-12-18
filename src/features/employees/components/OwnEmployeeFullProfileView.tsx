/**
 * Employee self-service profile (GET /employees/me). View-only for employees;
 * HR edits the full record (including photo) elsewhere.
 */
import { RefreshCw } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { DatePicker } from '@/components/ui/date-picker'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { cn } from '@/lib/utils'

import { toFormState, type EmployeeRecord } from '../api/employeeMappers'
import type { EmployeeProfileFormState } from '../types/employeeProfile.types'
import { profileDisplayName } from '../utils/employeeProfileDisplay'
import { SheetImportedFieldsSection } from '@/features/organisation-onboarding/components/SheetImportedFieldsSection'

import { EmployeeNotice } from './EmployeeNotice'
import { EmployeeProfilePhotoEditor } from './EmployeeProfilePhotoEditor'

type OwnEmployeeFullProfileViewProps = {
  record: EmployeeRecord
  isFetching: boolean
  onRefresh: () => void
  /** When false, profile loaded via GET /employees/{id} fallback. */
  allowSelfSave?: boolean
}

export function OwnEmployeeFullProfileView({
  record,
  isFetching,
  onRefresh,
  allowSelfSave = true,
}: OwnEmployeeFullProfileViewProps) {
  const [form, setForm] = useState<EmployeeProfileFormState | null>(null)

  useEffect(() => {
    setForm(toFormState(record.profile))
  }, [record])

  if (!form) return null

  const profile = record.profile
  const displayName = profileDisplayName(profile)

  const workMeta = [
    { label: 'Code', value: profile.employeeCode || '—' },
    { label: 'Department', value: profile.department || 'Not assigned' },
    { label: 'Designation', value: profile.designation || '—' },
    { label: 'Joined', value: profile.dateOfJoining || '—' },
    { label: 'Work email', value: profile.workEmail || '—' },
    { label: 'Status', value: profile.employmentStatus || '—' },
  ]

  return (
    <div className="mx-auto flex w-full max-w-[960px] flex-col gap-4">
      <Card className="border-border-soft shadow-sm">
        <CardContent className="relative p-4 sm:p-5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="absolute right-3 top-3 gap-2 sm:right-4 sm:top-4"
            disabled={isFetching}
            onClick={onRefresh}
          >
            <RefreshCw className={cn('h-4 w-4', isFetching && 'animate-spin')} />
            <span className="hidden sm:inline">Refresh</span>
          </Button>

          <div className="flex flex-col gap-4 pr-14 sm:flex-row sm:items-center sm:gap-5 sm:pr-28">
            <EmployeeProfilePhotoEditor
              variant="compact"
              hero
              avatarShape="rounded"
              employeeId={profile.employeeCode || record.server.id}
              firstName={form.firstName}
              lastName={form.lastName}
              pictureName={form.profilePictureName}
              pictureUrl={form.profilePictureUrl}
              readOnly
              onPhotoChange={() => undefined}
            />
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-text-secondary">My profile</p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-navy sm:text-2xl">{displayName}</h1>
                <Badge variant="secondary" className="shrink-0">
                  {profile.employmentStatus || 'Active'}
                </Badge>
              </div>
              <p className="mt-1 text-sm text-text-secondary">
                {[profile.designation, profile.department].filter(Boolean).join(' · ') || '—'}
              </p>
              {profile.workEmail ? (
                <p className="mt-0.5 truncate text-xs text-text-secondary">{profile.workEmail}</p>
              ) : null}
              <p className="mt-2 text-xs text-text-secondary">
                This page is read-only. Contact HR to update your photo or personal details.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {!allowSelfSave ? (
        <EmployeeNotice tone="warning">
          Profile shown from your employee record. Contact HR if something looks wrong.
        </EmployeeNotice>
      ) : null}

      <Card className="border-border-soft shadow-sm">
        <CardHeader className="border-b border-border-soft bg-slate-50/70 px-4 py-3">
          <CardTitle className="text-sm font-semibold text-navy">Work details</CardTitle>
          <CardDescription className="text-xs">Managed by HR — contact them to change job information</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
          {workMeta.map((item) => (
            <WorkFact key={item.label} label={item.label} value={item.value} />
          ))}
        </CardContent>
      </Card>

      <Card className="border-border-soft shadow-sm">
        <CardHeader className="border-b border-border-soft bg-slate-50/70 px-4 py-3">
          <CardTitle className="text-sm font-semibold text-navy">Personal information</CardTitle>
          <CardDescription className="text-xs">
            Read-only. Contact your HR team to request changes to name, contact, or other personal details.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5 p-4 sm:p-5">
          <section className="space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-text-secondary">Identity</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <FieldGroup label="First name" id="own-first-name">
                <Input id="own-first-name" value={form.firstName} disabled readOnly />
              </FieldGroup>
              <FieldGroup label="Last name" id="own-last-name">
                <Input id="own-last-name" value={form.lastName} disabled readOnly />
              </FieldGroup>
              <FieldGroup label="Date of birth" id="own-dob">
                <DatePicker
                  id="own-dob"
                  birthDate
                  value={form.dateOfBirth}
                  onChange={() => undefined}
                  disabled
                  maxDate={new Date().toISOString().slice(0, 10)}
                />
              </FieldGroup>
              <FieldGroup label="Gender" id="own-gender">
                <Input id="own-gender" value={form.gender || '—'} disabled readOnly />
              </FieldGroup>
              <FieldGroup label="Marital status" id="own-marital">
                <Input id="own-marital" value={form.maritalStatus || '—'} disabled readOnly />
              </FieldGroup>
              <FieldGroup label="Nationality" id="own-nationality">
                <Input id="own-nationality" value={form.nationality || '—'} disabled readOnly />
              </FieldGroup>
            </div>
          </section>

          <section className="space-y-3 border-t border-border-soft pt-4">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
              Contact &amp; health
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <FieldGroup label="Mobile number" id="own-phone">
                <Input id="own-phone" type="tel" value={form.personalMobile || '—'} disabled readOnly />
              </FieldGroup>
              <FieldGroup label="Blood group" id="own-blood" className="sm:max-lg:col-span-1">
                <Input id="own-blood" value={form.bloodGroup || '—'} disabled readOnly />
              </FieldGroup>
            </div>
          </section>
        </CardContent>
      </Card>

      <SheetImportedFieldsSection data={record.server.sheetImportedFields} />
    </div>
  )
}

function WorkFact({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-lg border border-border-soft/80 bg-slate-50/50 px-3 py-2">
      <p className="text-[11px] font-medium uppercase tracking-wide text-text-secondary">{label}</p>
      <p className="mt-0.5 truncate text-sm font-medium text-navy" title={value}>
        {value}
      </p>
    </div>
  )
}

function FieldGroup({
  label,
  id,
  children,
  className,
}: {
  label: string
  id: string
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <Label htmlFor={id} className="text-xs font-medium">
        {label}
      </Label>
      {children}
    </div>
  )
}