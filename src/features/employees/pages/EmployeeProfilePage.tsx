import { ExternalLink, RefreshCw, UserRound } from 'lucide-react'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import { ToastBanner, useToast } from '@/hooks/useToast'

import { Feature } from '@/features/rbac/components/Feature'
import { useOptionalFeatureAccess } from '@/features/rbac/hooks/useFeatureAccess'
import { useOptionalRbacSession } from '@/features/rbac/hooks/useRbacSession'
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
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

import {
  buildDeviceLinkUpdatePayload,
  buildUpdatePayload,
  deviceLinkFromServer,
  SERVER_EMPLOYMENT_STATUSES,
  toFormState,
  type EmployeeDeviceLinkFormState,
  type EmployeeRecord,
} from '../api/employeeMappers'
import {
  getEmployeeErrorMessage,
  type UpdateMyEmployeeProfileBody,
  useGetEmployeeQuery,
  useGetMyEmployeeProfileQuery,
  useSyncEmployeeDeviceMutation,
  useUpdateMyEmployeeProfileMutation,
  useUpdateEmployeeMutation,
} from '../api/employeesApi'
import type { DeviceSyncOutcome } from '../api/employeeApi.types'
import { CreateEmployeeLoginPanel } from '../components/CreateEmployeeLoginPanel'
import { EmployeeBiometricAttendanceCard } from '../components/EmployeeBiometricAttendanceCard'
import { EmployeeBiometricLinkEditor } from '../components/EmployeeBiometricLinkEditor'
import { EmployeeNotice } from '../components/EmployeeNotice'
import { EmployeeProfileForm } from '../components/EmployeeProfileForm'
import type {
  EmployeeActivityItem,
  EmployeeProfileFormState,
} from '../types/employeeProfile.types'
import { isNotFoundError } from '../utils/queryViewState'
import { validateEmployeeUpdate } from '../validation/employeeForm.schema'

type EmployeeProfilePageProps = {
  /** When set, forces own-profile mode for employee self-service. */
  ownProfile?: boolean
  employeeIdParam?: string
}

type Notice = { tone: 'success' | 'warning'; text: string }

function sessionActivity(action: string, by: string): EmployeeActivityItem {
  return {
    id: `act-${Date.now()}`,
    at: new Date().toISOString().slice(0, 10),
    action,
    by,
  }
}

function deviceSyncText(sync: DeviceSyncOutcome | null): string {
  if (!sync) return ''
  return sync.status === 'failed'
    ? ` Biometric device sync failed: ${sync.message}`
    : ` Biometric device: ${sync.message}`
}

function getOwnProfileLoadError(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'status' in error && error.status === 403) {
    return 'The server denied access to your self-service profile. Ask your HR or system administrator to enable employee access to /employees/me and confirm your login is linked to an employee record.'
  }
  return getEmployeeErrorMessage(error, 'Could not load your profile.')
}

export function EmployeeProfilePage({
  ownProfile = false,
  employeeIdParam,
}: EmployeeProfilePageProps) {
  const { employeeId: routeId } = useParams()
  const id = employeeIdParam ?? routeId
  if (ownProfile) return <OwnEmployeeProfile />
  return <ServerEmployeeProfile id={id ?? ''} />
}

// ---------------------------------------------------------------------------
// HR view: GET /employees/:id + PATCH /employees/:id
// ---------------------------------------------------------------------------

function ServerEmployeeProfile({ id }: { id: string }) {
  const navigate = useNavigate()
  const rbac = useOptionalRbacSession()
  const prefix = rbac?.routePrefix ?? '/manager'
  const { data: record, isLoading, isError, error, refetch, isFetching } =
    useGetEmployeeQuery(id, { skip: !id })

  const back = (
    <Button
      type="button"
      variant="outline"
      onClick={() => navigate(`${prefix}/employees/directory`)}
    >
      Back to Directory
    </Button>
  )

  if (!record) {
    if (!id || (isError && isNotFoundError(error))) {
      return (
        <div className="mx-auto flex w-full max-w-[1100px] flex-col items-start gap-4">
          <EmployeeNotice tone="warning">This employee could not be found.</EmployeeNotice>
          {back}
        </div>
      )
    }
    if (isError) {
      return (
        <div className="mx-auto flex w-full max-w-[1100px] flex-col items-start gap-4">
          <EmployeeNotice tone="error">
            {getEmployeeErrorMessage(error, 'Could not load this employee.')}
          </EmployeeNotice>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              className="gap-2"
              disabled={isFetching}
              onClick={() => void refetch()}
            >
              <RefreshCw className="h-4 w-4" />
              Retry
            </Button>
            {back}
          </div>
        </div>
      )
    }
    return (
      <div className="mx-auto flex w-full max-w-[1100px] flex-col gap-6" aria-busy={isLoading}>
        <div className="space-y-2">
          <Skeleton className="h-7 w-56" />
          <Skeleton className="h-4 w-72" />
        </div>
        <Skeleton className="h-[420px] w-full rounded-2xl" />
      </div>
    )
  }

  return <ServerProfileEditor key={record.server.id} record={record} back={back} />
}

function ServerProfileEditor({
  record,
  back,
}: {
  record: EmployeeRecord
  back: ReactNode
}) {
  const { canAccess } = useOptionalFeatureAccess()
  const canEdit = canAccess('employee.manage')
  const { message, tone, toast } = useToast(6000)
  const [form, setForm] = useState<EmployeeProfileFormState>(() => toFormState(record.profile))
  const [notice, setNotice] = useState<Notice | null>(null)
  const [activity, setActivity] = useState<EmployeeActivityItem[]>([])
  const [updateEmployee, updateState] = useUpdateEmployeeMutation()
  const [syncDevice, syncState] = useSyncEmployeeDeviceMutation()
  const { profile } = record
  const [serverView, setServerView] = useState(record.server)
  const [deviceLink, setDeviceLink] = useState<EmployeeDeviceLinkFormState>(() =>
    deviceLinkFromServer(record.server),
  )
  const [deviceSaveState, setDeviceSaveState] = useState(false)
  const updateValidation = useMemo(() => validateEmployeeUpdate(form), [form])
  const canSubmit = updateValidation.ok

  const save = async () => {
    if (!canEdit) return
    const validation = validateEmployeeUpdate(form)
    if (!validation.ok) {
      toast(validation.errors.join(' · '), 'error')
      return
    }
    const result = buildUpdatePayload(form, record)
    if (result.errors.length > 0) {
      toast(result.errors.join(' · '), 'error')
      return
    }
    if (Object.keys(result.body).length === 0) {
      const emptyMessage = 'No changes to save.'
      toast(emptyMessage, 'default')
      setNotice({ tone: 'success', text: emptyMessage })
      return
    }
    setNotice(null)
    try {
      const { deviceSync, record: updated } = await updateEmployee({
        id: serverView.id,
        body: result.body,
      }).unwrap()
      setServerView(updated.server)
      setDeviceLink(deviceLinkFromServer(updated.server))
      setActivity((prev) => [sessionActivity('Profile saved', 'You (this session)'), ...prev])
      const savedText = `Profile saved.${deviceSyncText(deviceSync)}`
      setNotice({
        tone: deviceSync?.status === 'failed' ? 'warning' : 'success',
        text: savedText,
      })
      toast(savedText, deviceSync?.status === 'failed' ? 'warning' : 'success')
    } catch (error) {
      toast(getEmployeeErrorMessage(error, 'Could not save the profile.'), 'error')
    }
  }

  const saveDeviceLink = async () => {
    if (!canEdit) return
    const result = buildDeviceLinkUpdatePayload(deviceLink, serverView)
    if (result.errors.length > 0) {
      toast(result.errors.join(' · '), 'error')
      return
    }
    if (Object.keys(result.body).length === 0) {
      toast('No changes to the biometric link.', 'default')
      return
    }
    setNotice(null)
    setDeviceSaveState(true)
    try {
      const { record: updated, deviceSync } = await updateEmployee({
        id: serverView.id,
        body: result.body,
      }).unwrap()
      setServerView(updated.server)
      setDeviceLink(deviceLinkFromServer(updated.server))
      setActivity((prev) => [sessionActivity('Biometric link saved', 'You (this session)'), ...prev])
      const savedText = `Biometric link saved.${deviceSyncText(deviceSync)}`
      setNotice({
        tone: deviceSync?.status === 'failed' ? 'warning' : 'success',
        text: savedText,
      })
      toast(savedText, deviceSync?.status === 'failed' ? 'warning' : 'success')
    } catch (error) {
      toast(getEmployeeErrorMessage(error, 'Could not save biometric link.'), 'error')
    } finally {
      setDeviceSaveState(false)
    }
  }

  const sync = async () => {
    setNotice(null)
    try {
      const { deviceSync, record: updated } = await syncDevice({ id: serverView.id, mode: 'push' }).unwrap()
      setServerView(updated.server)
      setDeviceLink(deviceLinkFromServer(updated.server))
      setActivity((prev) => [sessionActivity('Synced to biometric device', 'You (this session)'), ...prev])
      const syncText = deviceSync?.message ?? 'Device sync requested.'
      setNotice({
        tone: deviceSync?.status === 'failed' ? 'warning' : 'success',
        text: syncText,
      })
      toast(syncText, deviceSync?.status === 'failed' ? 'warning' : 'success')
    } catch (error) {
      toast(getEmployeeErrorMessage(error, 'Could not sync the device.'), 'error')
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-[1100px] flex-col gap-6">
      <ToastBanner message={message} tone={tone} />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-2 flex flex-wrap gap-2">
            <Badge variant="secondary">{profile.employmentStatus}</Badge>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-navy">Employee Profile</h1>
          <p className="mt-1 text-sm text-text-secondary">
            {profile.firstName} {profile.lastName} · {profile.employeeCode}
            {profile.department ? ` · ${profile.department}` : ''}
          </p>
        </div>
        {back}
      </div>

      {notice ? <EmployeeNotice tone={notice.tone}>{notice.text}</EmployeeNotice> : null}

      {!serverView.hasLoginAccount ? (
        <CreateEmployeeLoginPanel
          employeeId={serverView.id}
          defaultEmail={profile.workEmail}
          employeeLabel={`${profile.firstName} ${profile.lastName}`}
          onCreated={() =>
            setServerView((prev) => ({ ...prev, hasLoginAccount: true }))
          }
        />
      ) : null}

      <Tabs defaultValue="details">
        <TabsList>
          <TabsTrigger value="details">Profile details</TabsTrigger>
          <TabsTrigger value="documents">Documents ({serverView.documents.length})</TabsTrigger>
          <TabsTrigger value="device">Biometric device</TabsTrigger>
          <TabsTrigger value="activity">Activity history</TabsTrigger>
        </TabsList>
        <TabsContent value="details" className="mt-4">
          <Card className="border-border-soft shadow-sm">
            <CardHeader>
              <CardTitle>Profile information</CardTitle>
              <CardDescription>
                {canEdit
                  ? 'Fields marked with * are required. Designation cannot be changed after registration.'
                  : 'View-only access for your role.'}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <EmployeeProfileForm
                value={form}
                onChange={setForm}
                readOnly={!canEdit || updateState.isLoading}
                mode="update"
                statusOptions={SERVER_EMPLOYMENT_STATUSES}
              />
              {canEdit ? (
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    disabled={updateState.isLoading || !canSubmit}
                    onClick={() => void save()}
                  >
                    {updateState.isLoading ? 'Saving…' : 'Save Profile'}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={updateState.isLoading}
                    onClick={() => {
                      setForm(toFormState(record.profile))
                      setNotice(null)
                    }}
                  >
                    Discard changes
                  </Button>
                  {!canSubmit ? (
                    <p className="text-xs text-text-secondary">
                      Fill all required fields (*) to enable Save.
                    </p>
                  ) : null}
                </div>
              ) : (
                <Feature name="employee.registration.view">
                  <p className="text-sm text-text-secondary">
                    Editing is disabled for your role.
                  </p>
                </Feature>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="documents" className="mt-4">
          <Card className="border-border-soft shadow-sm">
            <CardHeader>
              <CardTitle>Employee documents</CardTitle>
              <CardDescription>
                Documents uploaded at registration. Adding or replacing documents later is not
                supported by the server yet.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {serverView.documents.length === 0 ? (
                <p className="text-sm text-text-secondary">No documents were uploaded.</p>
              ) : (
                <ul className="space-y-2">
                  {serverView.documents.map((doc) => (
                    <li
                      key={doc.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-border-soft px-4 py-3 text-sm"
                    >
                      <div>
                        <p className="font-medium text-navy">{doc.label}</p>
                        <p className="text-xs text-text-secondary">
                          {doc.fileName}
                          {doc.uploadedAt ? ` · ${doc.uploadedAt}` : ''}
                        </p>
                      </div>
                      <Button asChild size="sm" variant="outline" className="gap-1">
                        <a href={doc.url} target="_blank" rel="noreferrer">
                          <ExternalLink className="h-4 w-4" />
                          Open
                        </a>
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="device" className="mt-4 space-y-4">
          <Card className="border-border-soft shadow-sm">
            <CardHeader>
              <CardTitle>Biometric device</CardTitle>
              <CardDescription>TimeWatch attendance device link for this employee.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              {canEdit ? (
                <EmployeeBiometricLinkEditor
                  value={deviceLink}
                  onChange={setDeviceLink}
                  disabled={deviceSaveState || updateState.isLoading}
                  saving={deviceSaveState}
                  onSave={() => void saveDeviceLink()}
                />
              ) : (
                <dl className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <dt className="text-xs text-text-secondary">Device ID</dt>
                    <dd className="font-medium text-navy">{serverView.deviceId ?? 'Not linked'}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-text-secondary">Device user ID</dt>
                    <dd className="font-medium text-navy">{serverView.deviceUserId ?? '—'}</dd>
                  </div>
                </dl>
              )}
              <dl className="grid gap-3 sm:grid-cols-2 border-t border-border-soft pt-4">
                <div>
                  <dt className="text-xs text-text-secondary">Sync status</dt>
                  <dd className="font-medium text-navy">{serverView.deviceSyncStatus}</dd>
                </div>
                <div>
                  <dt className="text-xs text-text-secondary">Last synced</dt>
                  <dd className="font-medium text-navy">
                    {serverView.deviceSyncedAt
                      ? new Date(serverView.deviceSyncedAt).toLocaleString()
                      : '—'}
                  </dd>
                </div>
              </dl>
              {serverView.deviceSyncError ? (
                <EmployeeNotice tone="warning">Last error: {serverView.deviceSyncError}</EmployeeNotice>
              ) : null}
              <Feature name="employee.syncDevice">
                <Button
                  type="button"
                  variant="outline"
                  className="gap-2"
                  disabled={!serverView.deviceId || syncState.isLoading}
                  title={serverView.deviceId ? undefined : 'Save a device ID first'}
                  onClick={() => void sync()}
                >
                  <RefreshCw className="h-4 w-4" />
                  {syncState.isLoading ? 'Syncing…' : 'Sync to device'}
                </Button>
              </Feature>
            </CardContent>
          </Card>
          <Feature name="attendance.biometric.attendanceRead">
            <EmployeeBiometricAttendanceCard employeeId={serverView.id} />
          </Feature>
        </TabsContent>
        <TabsContent value="activity" className="mt-4">
          <Card className="border-border-soft shadow-sm">
            <CardHeader>
              <CardTitle>Employee activity history</CardTitle>
              <CardDescription>
                Changes made in this session. The server does not provide an audit trail yet.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ActivityList items={activity} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

function ActivityList({ items }: { items: EmployeeActivityItem[] }) {
  if (items.length === 0) {
    return <p className="text-sm text-text-secondary">No activity recorded yet.</p>
  }
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item.id} className="rounded-xl border border-border-soft px-4 py-3 text-sm">
          <p className="font-medium text-navy">{item.action}</p>
          <p className="mt-1 text-xs text-text-secondary">
            {item.at} · {item.by}
          </p>
        </li>
      ))}
    </ul>
  )
}

// ---------------------------------------------------------------------------
// Employee self-service: GET/PATCH /employees/me.
// ---------------------------------------------------------------------------

function OwnEmployeeProfile() {
  const { canAccess } = useOptionalFeatureAccess()
  const { data: record, isLoading, isFetching, isError, error, refetch } = useGetMyEmployeeProfileQuery()
  const [updateMyProfile, updateState] = useUpdateMyEmployeeProfileMutation()
  const { message, tone, toast } = useToast(6000)
  const [form, setForm] = useState<EmployeeProfileFormState | null>(null)
  const [notice, setNotice] = useState<Notice | null>(null)
  const canEdit = canAccess('employee.profile.own')

  useEffect(() => {
    if (record) setForm(toFormState(record.profile))
  }, [record])

  const save = async () => {
    if (!canEdit || !record || !form) return
    const original = toFormState(record.profile)
    const body: UpdateMyEmployeeProfileBody = {}
    const text = (key: keyof EmployeeProfileFormState) => String(form[key] ?? '').trim()
    if (text('firstName') !== original.firstName) body.firstName = text('firstName')
    if (text('lastName') !== original.lastName) body.lastName = text('lastName')
    if (text('personalMobile') !== original.personalMobile) {
      if (text('personalMobile').length < 8) {
        toast('Mobile number must have at least 8 characters.', 'error')
        return
      }
      body.phone = text('personalMobile')
    }
    if (text('bloodGroup') !== original.bloodGroup) {
      if (!text('bloodGroup')) {
        toast('Blood group cannot be cleared from this profile.', 'error')
        return
      }
      body.bloodGroup = text('bloodGroup')
    }
    if (text('dateOfBirth') !== original.dateOfBirth) {
      if (!text('dateOfBirth')) {
        toast('Date of birth cannot be cleared from this profile.', 'error')
        return
      }
      body.dateOfBirth = text('dateOfBirth')
    }
    if (text('gender') !== original.gender) body.gender = text('gender') || undefined
    if (text('maritalStatus') !== original.maritalStatus) body.maritalStatus = text('maritalStatus') || undefined
    if (text('nationality') !== original.nationality) body.nationality = text('nationality') || undefined
    if (!text('firstName') || !text('lastName')) {
      toast('First name and last name are required.', 'error')
      return
    }
    if (Object.keys(body).length === 0) {
      setNotice({ tone: 'success', text: 'Your profile is up to date.' })
      return
    }
    setNotice(null)
    try {
      await updateMyProfile(body).unwrap()
      setNotice({ tone: 'success', text: 'Your profile has been saved.' })
      toast('Your profile has been saved.', 'success')
    } catch (saveError) {
      const message = getEmployeeErrorMessage(saveError, 'Could not save your profile.')
      setNotice({ tone: 'warning', text: message })
      toast(message, 'error')
    }
  }

  if (!record && isLoading) {
    return <div className="mx-auto flex w-full max-w-[1100px] flex-col gap-6" aria-busy="true">
      <Skeleton className="h-8 w-56" /><Skeleton className="h-4 w-72" /><Skeleton className="h-[420px] w-full rounded-2xl" />
    </div>
  }
  if (!record && isError) {
    return <div className="mx-auto flex w-full max-w-[1100px] flex-col items-start gap-4">
      <EmployeeNotice tone="error">{getOwnProfileLoadError(error)}</EmployeeNotice>
      <Button type="button" variant="outline" className="gap-2" disabled={isFetching} onClick={() => void refetch()}>
        <RefreshCw className="h-4 w-4" />Try again
      </Button>
    </div>
  }
  if (!record || !form) return null

  const profile = record.profile
  const initials = `${profile.firstName[0] ?? ''}${profile.lastName[0] ?? ''}`.toUpperCase()
  const set = (key: keyof EmployeeProfileFormState, value: string) => setForm((prev) => prev ? { ...prev, [key]: value } : prev)

  return (
    <div className="mx-auto flex w-full max-w-[1100px] flex-col gap-6">
      <ToastBanner message={message} tone={tone} />
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-teal-100 text-xl font-semibold text-teal-800">
          {profile.profilePictureUrl ? <img className="h-full w-full object-cover" src={profile.profilePictureUrl} alt="Profile" /> : initials || <UserRound />}
        </div>
        <div className="flex-1">
          <div className="mb-1 flex flex-wrap items-center gap-2"><Badge variant="secondary">{profile.employmentStatus}</Badge></div>
          <h1 className="text-2xl font-bold tracking-tight text-navy">My Profile</h1>
          <p className="mt-1 text-sm text-text-secondary">{profile.firstName} {profile.lastName} · {profile.employeeCode}{profile.department ? ` · ${profile.department}` : ''}</p>
        </div>
        <Button type="button" variant="outline" className="gap-2" disabled={isFetching} onClick={() => void refetch()}>
          <RefreshCw className="h-4 w-4" />Refresh
        </Button>
      </div>

      {notice ? <EmployeeNotice tone={notice.tone}>{notice.text}</EmployeeNotice> : null}
      <Card className="border-border-soft shadow-sm">
        <CardHeader className="border-b border-border-soft bg-slate-50/70">
          <CardTitle>Personal information</CardTitle>
          <CardDescription>{canEdit ? 'Keep your contact and personal details current. Changes are saved to your employee profile.' : 'Your profile details. Editing is disabled for your account.'}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-7 p-5 sm:p-7">
          <section className="space-y-4">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-text-secondary">Basic details</h2>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <div className="space-y-2"><Label htmlFor="own-first-name">First name</Label><Input id="own-first-name" value={form.firstName} onChange={(e) => set('firstName', e.target.value)} disabled={!canEdit || updateState.isLoading} /></div>
              <div className="space-y-2"><Label htmlFor="own-last-name">Last name</Label><Input id="own-last-name" value={form.lastName} onChange={(e) => set('lastName', e.target.value)} disabled={!canEdit || updateState.isLoading} /></div>
              <div className="space-y-2"><Label htmlFor="own-employee-code">Employee code</Label><Input id="own-employee-code" value={profile.employeeCode} disabled /></div>
              <div className="space-y-2"><Label htmlFor="own-dob">Date of birth</Label><DatePicker id="own-dob" value={form.dateOfBirth} onChange={(v) => set('dateOfBirth', v)} disabled={!canEdit || updateState.isLoading} maxDate={new Date().toISOString().slice(0, 10)} /></div>
              <div className="space-y-2"><Label htmlFor="own-gender">Gender</Label><Input id="own-gender" value={form.gender} onChange={(e) => set('gender', e.target.value)} disabled={!canEdit || updateState.isLoading} placeholder="Add gender" /></div>
              <div className="space-y-2"><Label htmlFor="own-marital">Marital status</Label><Input id="own-marital" value={form.maritalStatus} onChange={(e) => set('maritalStatus', e.target.value)} disabled={!canEdit || updateState.isLoading} placeholder="Add marital status" /></div>
            </div>
          </section>
          <section className="space-y-4 border-t border-border-soft pt-6">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-text-secondary">Contact and other details</h2>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <div className="space-y-2"><Label htmlFor="own-phone">Mobile number</Label><Input id="own-phone" type="tel" value={form.personalMobile} onChange={(e) => set('personalMobile', e.target.value)} disabled={!canEdit || updateState.isLoading} placeholder="Add mobile number" /></div>
              <div className="space-y-2"><Label htmlFor="own-work-email">Work email</Label><Input id="own-work-email" value={profile.workEmail || 'Not provided'} disabled /></div>
              <div className="space-y-2"><Label htmlFor="own-blood">Blood group</Label><Input id="own-blood" value={form.bloodGroup} onChange={(e) => set('bloodGroup', e.target.value)} disabled={!canEdit || updateState.isLoading} placeholder="e.g. O+" /></div>
              <div className="space-y-2"><Label htmlFor="own-nationality">Nationality</Label><Input id="own-nationality" value={form.nationality} onChange={(e) => set('nationality', e.target.value)} disabled={!canEdit || updateState.isLoading} placeholder="Add nationality" /></div>
              <div className="space-y-2"><Label htmlFor="own-department">Department</Label><Input id="own-department" value={profile.department || 'Not assigned'} disabled /></div>
              <div className="space-y-2"><Label htmlFor="own-designation">Designation</Label><Input id="own-designation" value={profile.designation || 'Not provided'} disabled /></div>
            </div>
          </section>
          {canEdit ? <div className="flex flex-wrap items-center gap-3 border-t border-border-soft pt-5">
            <Button type="button" disabled={updateState.isLoading} onClick={() => void save()}>{updateState.isLoading ? 'Saving…' : 'Save changes'}</Button>
            <Button type="button" variant="outline" disabled={updateState.isLoading} onClick={() => setForm(toFormState(record.profile))}>Discard changes</Button>
            <span className="text-xs text-text-secondary">Your employee code and job details are managed by HR.</span>
          </div> : <Feature name="employee.registration.view"><p className="text-sm text-text-secondary">Editing is disabled for your role.</p></Feature>}
        </CardContent>
      </Card>
    </div>
  )
}

export function MyEmployeeProfilePage() {
  return <EmployeeProfilePage ownProfile />
}
