import { Loader2 } from 'lucide-react'
import { useState } from 'react'
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'

import { AppPageHeader } from '@/components/design/AppPageHeader'
import { APP_BANNER_ERROR, APP_BANNER_INFO, APP_PAGE_SHELL } from '@/components/design/appUi'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { LEADS_SECONDARY_BUTTON } from '@/features/leads/components/shared/leadsUi'
import {
  PayrollDialogBody,
  PayrollDialogContent,
  PayrollDialogFooter,
  PayrollDialogHeader,
  PayrollDialogOverlay,
  PayrollDialogPortal,
  PayrollDialogRoot,
} from '@/features/payroll/components/shared/PayrollDialog'
import { ToastBanner, useToast } from '@/hooks/useToast'
import { getApiErrorMessage } from '@/services/api/errors'

import { useDeleteSalesLeadMutation, useGetSalesLeadMetaQuery } from '../api/salesLeadsApi'
import type { SalesLead, SalesLeadMeta } from '../api/salesLeadsApi.types'
import { SalesLeadAssignDialog } from '../components/SalesLeadAssignDialog'
import { SalesLeadClaimDialog } from '../components/SalesLeadClaimDialog'
import { SalesLeadDetailSheet } from '../components/SalesLeadDetailSheet'
import { SalesLeadFormDialog } from '../components/SalesLeadFormDialog'
import { SalesLeadsDashboard } from '../components/SalesLeadsDashboard'
import { SalesLeadsEmployeeActivity } from '../components/SalesLeadsEmployeeActivity'
import { SalesLeadsListView } from '../components/SalesLeadsListView'
import { SalesLeadStatusDialog } from '../components/SalesLeadStatusDialog'
import { SalesLeadsTeamPerformance } from '../components/SalesLeadsTeamPerformance'
import { SalesLeadUploadDialog } from '../components/SalesLeadUploadDialog'
import { SalesLeadUploadHistory } from '../components/SalesLeadUploadHistory'

type Section = 'dashboard' | 'team' | 'employee' | 'all' | 'my' | 'uploads'

const SECTION_COPY: Record<Section, { title: string; description: string }> = {
  dashboard: {
    title: 'Sales Leads',
    description: 'Pipeline health, team workload and follow-up activity.',
  },
  team: {
    title: 'Team Performance',
    description: 'Lead status counts for every employee in your scope.',
  },
  employee: {
    title: 'Employee Activity',
    description: 'What one employee worked on for a day or date range, with the leads they touched.',
  },
  all: {
    title: 'All Sales Leads',
    description: 'Create, upload, assign and track every lead in your scope.',
  },
  my: {
    title: 'My Leads',
    description: 'Leads assigned to you and leads you added. Call them, record outcomes and schedule follow-ups.',
  },
  uploads: {
    title: 'Sales Lead Uploads',
    description: 'Bulk imports with their duplicate and error reports.',
  },
}

function availableSections(meta: SalesLeadMeta): Section[] {
  const sections: Section[] = []
  if (meta.capabilities.viewAll) sections.push('all')
  if (meta.capabilities.reports) sections.push('team')
  if (meta.capabilities.reports && meta.capabilities.viewAll) sections.push('employee')
  if (meta.capabilities.reports) sections.push('dashboard')
  if (meta.capabilities.viewAssigned) sections.push('my')
  if (meta.capabilities.bulkUpload) sections.push('uploads')
  return sections
}

export function SalesLeadsPage() {
  const { section: sectionParam } = useParams<{ section?: string }>()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const basePath = pathname.slice(0, pathname.indexOf('/sales-leads') + '/sales-leads'.length)

  const { data: meta, isLoading, isError, error } = useGetSalesLeadMetaQuery()
  const { message, tone, toast } = useToast()

  const [detailId, setDetailId] = useState<string | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editingLead, setEditingLead] = useState<SalesLead | null>(null)
  const [uploadOpen, setUploadOpen] = useState(false)
  const [claimOpen, setClaimOpen] = useState(false)
  const [assignTarget, setAssignTarget] = useState<{ ids: string[]; anyAssigned: boolean } | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<SalesLead | null>(null)
  const [statusTarget, setStatusTarget] = useState<SalesLead | null>(null)
  const [selectionResetKey, setSelectionResetKey] = useState(0)
  const [deleteLead, deleteState] = useDeleteSalesLeadMutation()

  if (isLoading) {
    return (
      <div className={APP_PAGE_SHELL}>
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-16 w-full rounded-xl" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    )
  }

  if (isError || !meta) {
    return (
      <div className={APP_PAGE_SHELL}>
        <AppPageHeader title="Sales Leads" />
        <p className={APP_BANNER_ERROR}>{getApiErrorMessage(error, 'Could not load Sales Leads.')}</p>
      </div>
    )
  }

  const sections = availableSections(meta)
  const fallback: Section = sections[0] ?? 'my'
  const section = (sectionParam ?? fallback) as Section
  if (sectionParam && !sections.includes(section)) return <Navigate to={basePath} replace />

  const notify = (text: string, nextTone: 'success' | 'error' | 'default' = 'success') => toast(text, nextTone)
  const canManageLead = (lead: SalesLead) =>
    meta.scope === 'all' || (meta.scope === 'department' && lead.department?.id === meta.departmentId)
  // Employees may edit any lead they can see (their assigned leads and their own waiting ones).
  const canEditLead = (lead: SalesLead) => meta.scope === 'assigned' || canManageLead(lead)

  // Section navigation lives in the sidebar (Sales Leads submenu).
  const copy =
    section === 'my' && meta.scope !== 'assigned'
      ? {
          title: 'My Assigned Leads',
          description: 'Leads you assigned to your team and leads assigned to you. Filter by employee and assigned date.',
        }
      : SECTION_COPY[section]

  return (
    <div className={APP_PAGE_SHELL}>
      <AppPageHeader title={copy.title} description={copy.description} />

      {section === 'dashboard' ? (
        <SalesLeadsDashboard meta={meta} basePath={basePath} onOpenLead={setDetailId} />
      ) : section === 'team' ? (
        <SalesLeadsTeamPerformance meta={meta} basePath={basePath} />
      ) : section === 'employee' ? (
        <SalesLeadsEmployeeActivity
          meta={meta}
          renderList={(activityQuery) => (
            <SalesLeadsListView
              key="employee"
              mode="all"
              meta={meta}
              selectionResetKey={selectionResetKey}
              extraQuery={activityQuery}
              onOpenLead={setDetailId}
              onAssign={(ids, anyAssigned) => setAssignTarget({ ids, anyAssigned })}
              onEditLead={(lead) => {
                setEditingLead(lead)
                setFormOpen(true)
              }}
              onDeleteLead={setDeleteTarget}
              onChangeStatus={setStatusTarget}
              canManageLead={canManageLead}
              canEditLead={canEditLead}
              onNotify={notify}
            />
          )}
        />
      ) : section === 'all' ? (
        <SalesLeadsListView
          key="all"
          mode="all"
          meta={meta}
          selectionResetKey={selectionResetKey}
          onOpenLead={setDetailId}
          onCreate={() => {
            setEditingLead(null)
            setFormOpen(true)
          }}
          onUpload={() => setUploadOpen(true)}
          onAssign={(ids, anyAssigned) => setAssignTarget({ ids, anyAssigned })}
          onEditLead={(lead) => {
            setEditingLead(lead)
            setFormOpen(true)
          }}
          onDeleteLead={setDeleteTarget}
          onChangeStatus={setStatusTarget}
          canManageLead={canManageLead}
          canEditLead={canEditLead}
          onNotify={notify}
        />
      ) : section === 'my' ? (
        meta.capabilities.viewAssigned ? (
          <SalesLeadsListView
            key="my"
            mode="my"
            meta={meta}
            selectionResetKey={selectionResetKey}
            onOpenLead={setDetailId}
            onCreate={
              meta.scope === 'assigned'
                ? () => {
                    setEditingLead(null)
                    setFormOpen(true)
                  }
                : undefined
            }
            onUpload={meta.scope === 'assigned' ? () => setUploadOpen(true) : undefined}
            onClaim={() => setClaimOpen(true)}
            onEditLead={(lead) => {
              setEditingLead(lead)
              setFormOpen(true)
            }}
            onChangeStatus={setStatusTarget}
            canEditLead={canEditLead}
            onNotify={notify}
          />
        ) : (
          <p className={APP_BANNER_INFO}>
            Your account is not linked to an employee record, so no leads can be assigned to you.
          </p>
        )
      ) : (
        <SalesLeadUploadHistory
          meta={meta}
          basePath={basePath}
          onUpload={() => setUploadOpen(true)}
          onNotify={notify}
        />
      )}

      <SalesLeadDetailSheet
        key={detailId ?? 'closed'}
        leadId={detailId}
        meta={meta}
        onOpenChange={(open) => (!open ? setDetailId(null) : null)}
        onNotify={notify}
        canManageLead={canManageLead}
        canEditLead={canEditLead}
        onAssign={
          meta.capabilities.assign
            ? (lead) => setAssignTarget({ ids: [lead.id], anyAssigned: Boolean(lead.assignedEmployee) })
            : undefined
        }
        onEdit={
          meta.capabilities.update
            ? (lead) => {
                setEditingLead(lead)
                setFormOpen(true)
              }
            : undefined
        }
        onDelete={meta.capabilities.delete ? (lead) => setDeleteTarget(lead) : undefined}
      />

      {formOpen ? (
        <SalesLeadFormDialog
          open
          onOpenChange={(open) => {
            setFormOpen(open)
            if (!open) setEditingLead(null)
          }}
          meta={meta}
          lead={editingLead}
          onSaved={(text, leadId) => {
            notify(text)
            if (!editingLead) setDetailId(leadId)
          }}
        />
      ) : null}

      {uploadOpen ? (
        <SalesLeadUploadDialog
          open
          onOpenChange={setUploadOpen}
          meta={meta}
          onImported={(result) =>
            notify(
              `Imported ${result.created} new lead${result.created === 1 ? '' : 's'}${
                result.updated ? ` and updated ${result.updated}` : ''
              }.`,
            )
          }
          onViewBatch={(batchId) =>
            navigate(
              meta.capabilities.viewAll
                ? `${basePath}/all?batch=${encodeURIComponent(batchId)}`
                : `${basePath}/my`,
            )
          }
        />
      ) : null}

      {claimOpen ? <SalesLeadClaimDialog onClose={() => setClaimOpen(false)} onNotify={notify} /> : null}

      {statusTarget ? (
        <SalesLeadStatusDialog lead={statusTarget} onClose={() => setStatusTarget(null)} onNotify={notify} />
      ) : null}

      {assignTarget ? (
        <SalesLeadAssignDialog
          open
          onOpenChange={(open) => (!open ? setAssignTarget(null) : null)}
          meta={meta}
          leadIds={assignTarget.ids}
          anyAssigned={assignTarget.anyAssigned}
          onDone={(text) => {
            notify(text)
            setSelectionResetKey((value) => value + 1)
          }}
        />
      ) : null}

      <PayrollDialogRoot open={Boolean(deleteTarget)} onOpenChange={(open) => (!open ? setDeleteTarget(null) : null)}>
        <PayrollDialogPortal>
          <PayrollDialogOverlay />
          <PayrollDialogContent size="sm">
            <PayrollDialogHeader
              title="Delete this lead?"
              description={`${deleteTarget?.fullName ?? 'This lead'} and its full activity and assignment history will be permanently removed.`}
            />
            <PayrollDialogBody className="py-2">
              <p className="text-xs text-hrms-text-muted">
                Prefer marking the lead as Lost or Not Interested if you only want it out of the pipeline.
              </p>
            </PayrollDialogBody>
            <PayrollDialogFooter className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                className={LEADS_SECONDARY_BUTTON}
                onClick={() => setDeleteTarget(null)}
                disabled={deleteState.isLoading}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="danger"
                disabled={deleteState.isLoading}
                onClick={async () => {
                  if (!deleteTarget) return
                  try {
                    await deleteLead(deleteTarget.id).unwrap()
                    notify('Lead deleted.')
                    setDeleteTarget(null)
                    setDetailId(null)
                  } catch (err) {
                    notify(getApiErrorMessage(err, 'Could not delete the lead.'), 'error')
                  }
                }}
              >
                {deleteState.isLoading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
                Delete lead
              </Button>
            </PayrollDialogFooter>
          </PayrollDialogContent>
        </PayrollDialogPortal>
      </PayrollDialogRoot>

      <ToastBanner message={message} tone={tone} />
    </div>
  )
}
