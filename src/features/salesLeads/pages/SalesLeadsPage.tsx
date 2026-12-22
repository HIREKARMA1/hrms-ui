import { BarChart3, FileSpreadsheet, ListChecks, Loader2, UserRound, Users } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'

import { AppPageHeader } from '@/components/design/AppPageHeader'
import { APP_BANNER_ERROR, APP_BANNER_INFO, APP_PAGE_SHELL } from '@/components/design/appUi'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  LEADS_DIALOG_TAB_ACTIVE,
  LEADS_DIALOG_TAB_IDLE,
  LEADS_SECONDARY_BUTTON,
} from '@/features/leads/components/shared/leadsUi'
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
import { cn } from '@/lib/utils'

import { useDeleteSalesLeadMutation, useGetSalesLeadMetaQuery } from '../api/salesLeadsApi'
import type { SalesLead, SalesLeadMeta } from '../api/salesLeadsApi.types'
import { SalesLeadAssignDialog } from '../components/SalesLeadAssignDialog'
import { SalesLeadDetailSheet } from '../components/SalesLeadDetailSheet'
import { SalesLeadFormDialog } from '../components/SalesLeadFormDialog'
import { SalesLeadsDashboard } from '../components/SalesLeadsDashboard'
import { SalesLeadsListView } from '../components/SalesLeadsListView'
import { SalesLeadStatusDialog } from '../components/SalesLeadStatusDialog'
import { SalesLeadsTeamPerformance } from '../components/SalesLeadsTeamPerformance'
import { SalesLeadUploadDialog } from '../components/SalesLeadUploadDialog'
import { SalesLeadUploadHistory } from '../components/SalesLeadUploadHistory'

type Section = 'dashboard' | 'team' | 'all' | 'my' | 'uploads'

const SECTION_COPY: Record<Section, { title: string; description: string }> = {
  dashboard: {
    title: 'Sales Leads',
    description: 'Pipeline health, team workload and follow-up activity.',
  },
  team: {
    title: 'Team Performance',
    description: 'Lead status counts for every employee in your scope.',
  },
  all: {
    title: 'All Sales Leads',
    description: 'Create, upload, assign and track every lead in your scope.',
  },
  my: {
    title: 'My Assigned Leads',
    description: 'Call your leads, record outcomes and schedule follow-ups.',
  },
  uploads: {
    title: 'Sales Lead Uploads',
    description: 'Bulk imports with their duplicate and error reports.',
  },
}

function availableSections(meta: SalesLeadMeta): Section[] {
  const sections: Section[] = []
  if (meta.capabilities.reports) sections.push('dashboard', 'team')
  if (meta.capabilities.viewAll) sections.push('all')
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

  const copy = SECTION_COPY[section]
  const sectionTabs: Array<{ id: Section; label: string; icon: typeof BarChart3 }> = [
    { id: 'dashboard', label: 'Overview', icon: BarChart3 },
    { id: 'team', label: 'Team Performance', icon: Users },
    { id: 'all', label: 'All Leads', icon: ListChecks },
    { id: 'my', label: 'My Assigned Leads', icon: UserRound },
    { id: 'uploads', label: 'Uploads', icon: FileSpreadsheet },
  ]
  const visibleTabs = sectionTabs.filter((tab) => sections.includes(tab.id))

  return (
    <div className={APP_PAGE_SHELL}>
      <AppPageHeader title={copy.title} description={copy.description} />

      {visibleTabs.length > 1 ? (
        <nav className="flex flex-wrap gap-1.5" aria-label="Sales lead sections">
          {visibleTabs.map((tab) => {
            const Icon = tab.icon
            const to = `${basePath}/${tab.id}`
            return (
              <Link
                key={tab.id}
                to={to}
                className={cn(
                  'inline-flex items-center gap-1.5',
                  section === tab.id ? cn(LEADS_DIALOG_TAB_ACTIVE, 'bg-white shadow-sm') : LEADS_DIALOG_TAB_IDLE,
                )}
                aria-current={section === tab.id ? 'page' : undefined}
              >
                <Icon className="size-4" aria-hidden />
                {tab.label}
              </Link>
            )
          })}
        </nav>
      ) : null}

      {section === 'dashboard' ? (
        <SalesLeadsDashboard meta={meta} basePath={basePath} onOpenLead={setDetailId} />
      ) : section === 'team' ? (
        <SalesLeadsTeamPerformance meta={meta} basePath={basePath} />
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
            notify(`Imported ${result.created} lead${result.created === 1 ? '' : 's'}.`)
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
