/**
 * Leads Management — Admin, Super Admin, Manager, and Employee panels.
 */

import { useEffect, useMemo, useState } from 'react'

import { useAuthenticatedUser } from '@/features/auth/hooks/useAuthenticatedUser'
import {
  isEmployeeExperience,
  isHrAdminExperience,
  isManagerExperience,
  isSuperAdminExperience,
  type UserRole,
} from '@/features/leave/constants/userRoles'
import { useRbacSession } from '@/features/rbac/hooks/useRbacSession'

import { useGetLeadQuery } from '../api/leadsApi'
import { LeadsActivityTab } from '../components/activity/LeadsActivityTab'
import { LeadsDuplicatesTab } from '../components/duplicates/LeadsDuplicatesTab'
import { LeadDeleteConfirmDialog } from '../components/LeadDeleteConfirmDialog'
import { LeadDetailDialog } from '../components/LeadDetailDialog'
import { LeadFormDialog } from '../components/LeadFormDialog'
import { AllLeadsTab } from '../components/list/AllLeadsTab'
import { ScopedLeadsListTab } from '../components/list/ScopedLeadsListTab'
import { LeadsCreateFab } from '../components/mobile/LeadsCreateFab'
import {
  LeadsMobileSectionToggle,
  type LeadsMobileSection,
} from '../components/mobile/LeadsMobileSectionToggle'
import { EmployeeLeadsOverviewTab } from '../components/overview/employee/EmployeeLeadsOverviewTab'
import { LeadsOverviewTab } from '../components/overview/LeadsOverviewTab'
import { LeadsTeamPerformanceTab } from '../components/performance/LeadsTeamPerformanceTab'
import { LeadsDateRangeFilter } from '../components/LeadsDateRangeFilter'
import { LeadsPageHeader } from '../components/LeadsPageHeader'
import { LeadsPipelineTab } from '../components/pipeline/LeadsPipelineTab'
import { LeadsProvider } from '../context/LeadsProvider'
import { useLeads } from '../hooks/useLeads'
import type { LeadsPageTabId } from '../hooks/useLeadsPageTabs'
import { useLeadsRoute } from '../hooks/useLeadsRoute'
import { useLeadsScope } from '../hooks/useLeadsScope'
import type { Lead } from '../types/lead'
import { LEADS_DATE_RANGE_TABS, listQueryForTab } from '../utils/leadsTabListQuery'
import { mapBackendLeadToUi } from '../utils/mapLeadFromApi'
import { visibleLeadsForRole } from '../utils/visibleLeadsForRole'

function LeadsPagePanels() {
  const session = useRbacSession()
  const { user } = useAuthenticatedUser()
  const role = (session.roleCode ?? 'HR_ADMIN') as UserRole
  const { activeTab, goToTab } = useLeadsRoute(role)
  const {
    loading,
    error,
    reload,
    leads,
    selectedLeadId,
    setSelectedLeadId,
    deleteLead,
    setListQuery,
  } = useLeads()
  const {
    canEditLead,
    canDeleteLeads,
    canCreateLeads,
    canAssignLeads,
    actorId,
  } = useLeadsScope(role, 'org')
  const [formState, setFormState] = useState<{
    open: boolean
    mode: 'create' | 'edit'
    lead: Lead | null
  }>({ open: false, mode: 'create', lead: null })
  const [deleteTarget, setDeleteTarget] = useState<Lead | null>(null)
  const [deleting, setDeleting] = useState(false)

  const visibleLeads = useMemo(
    () => visibleLeadsForRole(leads, role, user?.employeeId ?? actorId),
    [leads, role, user?.employeeId, actorId],
  )

  const listedLead = visibleLeads.find((item) => item.id === selectedLeadId) ?? null
  const { data: fetchedLead } = useGetLeadQuery(selectedLeadId ?? '', {
    skip: !selectedLeadId || Boolean(listedLead),
  })
  const selectedLead =
    listedLead ??
    (fetchedLead && fetchedLead.id === selectedLeadId ? mapBackendLeadToUi(fetchedLead) : null)

  useEffect(() => {
    const patch = listQueryForTab(activeTab, role)
    if (patch) setListQuery(patch)
  }, [activeTab, role, setListQuery])

  if (loading) {
    return <p className="text-sm text-hrms-text-muted">Loading leads…</p>
  }
  if (error) {
    return (
      <div className="rounded-xl border border-hrms-danger/30 bg-red-50 p-4 text-sm text-hrms-danger">
        {error}{' '}
        <button type="button" className="underline" onClick={reload}>
          Retry
        </button>
      </div>
    )
  }

  function openEdit(lead: Lead) {
    setFormState({ open: true, mode: 'edit', lead })
  }

  function requestDeleteFromDetail() {
    if (!selectedLead || !canDeleteLeads) return
    setDeleteTarget(selectedLead)
  }

  const showAdminPanels = isHrAdminExperience(role) || isSuperAdminExperience(role)
  const showManagerPanels = isManagerExperience(role)
  const isEmployee = isEmployeeExperience(role)

  const showMobileMyPipelineToggle = isEmployee || showManagerPanels
  const mobileSection: LeadsMobileSection =
    activeTab === 'Pipeline' ? 'pipeline' : 'my'

  function handleMobileSection(section: LeadsMobileSection) {
    const tab: LeadsPageTabId = section === 'pipeline' ? 'Pipeline' : 'My Leads'
    goToTab(tab)
  }

  const openCreate = canCreateLeads
    ? () => setFormState({ open: true, mode: 'create', lead: null })
    : undefined

  const showCreateFab =
    Boolean(openCreate) &&
    (activeTab === 'Pipeline' ||
      activeTab === 'My Leads' ||
      activeTab === 'Unassigned pool' ||
      activeTab === 'All Leads' ||
      activeTab === 'Team Leads')

  const showDateRange = !isEmployee && LEADS_DATE_RANGE_TABS.includes(activeTab)

  return (
    <div className="relative mx-auto flex w-full max-w-[1400px] flex-col gap-4 px-4 pb-20 lg:px-0 lg:pb-0">
      <header className="hidden border-b border-hrms-border pb-3 pt-1 lg:block">
        <LeadsPageHeader
          activeSection={activeTab}
          actions={showDateRange ? <LeadsDateRangeFilter /> : null}
        />
      </header>

      {/* Mobile header + My leads / Pipeline toggle (employee & manager) */}
      <div className="space-y-3 lg:hidden">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight text-[#17213A]">
            {activeTab === 'Pipeline'
              ? 'Pipeline'
              : activeTab === 'My Leads'
                ? 'My leads'
                : activeTab === 'Unassigned pool'
                  ? 'Unassigned pool'
                  : activeTab === 'Overview' && isEmployee
                    ? 'Leads overview'
                    : 'Leads'}
          </h1>
          <p className="mt-1 text-[13px] text-[#667085]">
            {activeTab === 'Pipeline'
              ? 'See every lead by stage and move it forward.'
              : 'Capture prospects, assign owners, and track conversion.'}
          </p>
        </div>
        {showDateRange ? <LeadsDateRangeFilter /> : null}
        {showMobileMyPipelineToggle &&
        (activeTab === 'My Leads' || activeTab === 'Pipeline') ? (
          <LeadsMobileSectionToggle
            value={mobileSection}
            onChange={handleMobileSection}
          />
        ) : null}
        {showAdminPanels &&
        (activeTab === 'Pipeline' || activeTab === 'All Leads') ? (
          <LeadsMobileSectionToggle
            value={activeTab === 'Pipeline' ? 'pipeline' : 'my'}
            onChange={(section) =>
              goToTab(section === 'pipeline' ? 'Pipeline' : 'All Leads')
            }
            tabs={[
              { id: 'my', label: 'All leads' },
              { id: 'pipeline', label: 'Pipeline' },
            ]}
          />
        ) : null}
      </div>

      <section
        aria-label={activeTab}
        className={
          activeTab === 'Overview'
            ? 'min-h-0 w-full -mx-2 rounded-none bg-transparent px-2 sm:-mx-0 sm:px-0'
            : 'min-h-0 w-full rounded-xl bg-transparent'
        }
      >
        {activeTab === 'Overview' && (showAdminPanels || showManagerPanels) ? (
          <LeadsOverviewTab
            role={role}
            onNavigate={goToTab}
            onOpenCreate={openCreate}
            onOpenLead={setSelectedLeadId}
          />
        ) : null}
        {activeTab === 'Overview' && isEmployee ? (
          <EmployeeLeadsOverviewTab onNavigate={goToTab} onOpenLead={setSelectedLeadId} />
        ) : null}
        {activeTab === 'All Leads' && showAdminPanels ? (
          <AllLeadsTab
            onOpenCreate={openCreate}
            onOpenEdit={openEdit}
            canEditLead={canEditLead}
            canDeleteLeads={canDeleteLeads}
            canAssignLeads={canAssignLeads}
          />
        ) : null}
        {activeTab === 'Team Performance' && showAdminPanels ? (
          <LeadsTeamPerformanceTab onNavigate={goToTab} />
        ) : null}
        {activeTab === 'Lead activity' && (showAdminPanels || showManagerPanels) ? (
          <LeadsActivityTab
            listTab={showAdminPanels ? 'All Leads' : 'Team Leads'}
            onNavigate={goToTab}
          />
        ) : null}
        {activeTab === 'My Leads' ? (
          <ScopedLeadsListTab
            role={role}
            scope="my"
            title=""
            description=""
            onOpenCreate={openCreate}
            onOpenEdit={openEdit}
          />
        ) : null}
        {activeTab === 'Unassigned pool' && isEmployee ? (
          <ScopedLeadsListTab
            role={role}
            scope="pool"
            title=""
            description=""
            onOpenCreate={openCreate}
            onOpenEdit={openEdit}
          />
        ) : null}
        {activeTab === 'Team Leads' && showManagerPanels ? (
          <ScopedLeadsListTab
            role={role}
            scope="team"
            title="Team pipeline (assigned sales owners)"
            onOpenCreate={openCreate}
            onOpenEdit={openEdit}
          />
        ) : null}
        {activeTab === 'Pipeline' &&
        (showAdminPanels || showManagerPanels || isEmployeeExperience(role)) ? (
          <LeadsPipelineTab role={role} onOpenEdit={openEdit} />
        ) : null}
        {activeTab === 'Duplicates' && showAdminPanels ? <LeadsDuplicatesTab /> : null}
      </section>
      {canCreateLeads || canEditLead ? (
        <LeadFormDialog
          open={
            formState.open &&
            (formState.mode === 'create' ? canCreateLeads : canEditLead)
          }
          onOpenChange={(open) => setFormState((state) => ({ ...state, open }))}
          mode={formState.mode}
          initial={formState.lead}
          onSaved={(saved) => {
            // After create, stay on the list — do not open detail/edit.
            if (formState.mode === 'edit') setSelectedLeadId(saved.id)
          }}
        />
      ) : null}
      <LeadDetailDialog
        lead={selectedLead}
        open={Boolean(selectedLead)}
        onOpenChange={(open) => {
          if (!open) setSelectedLeadId(null)
        }}
        onEdit={() => selectedLead && openEdit(selectedLead)}
        onDelete={requestDeleteFromDetail}
        canEdit={canEditLead}
        canDelete={canDeleteLeads}
      />
      <LeadDeleteConfirmDialog
        lead={deleteTarget}
        open={Boolean(deleteTarget)}
        loading={deleting}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeleteTarget(null)
        }}
        onConfirm={async () => {
          if (!deleteTarget || !canDeleteLeads) return
          setDeleting(true)
          try {
            await deleteLead(deleteTarget.id)
            if (selectedLeadId === deleteTarget.id) setSelectedLeadId(null)
            setDeleteTarget(null)
          } finally {
            setDeleting(false)
          }
        }}
      />

      {showCreateFab && openCreate ? <LeadsCreateFab onClick={openCreate} /> : null}
    </div>
  )
}

export function LeadsPage() {
  return (
    <LeadsProvider>
      <LeadsPagePanels />
    </LeadsProvider>
  )
}

export default LeadsPage
