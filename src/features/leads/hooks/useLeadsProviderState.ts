/**
 * Provider state for LeadsProvider — wired to RTK Query leads API.
 */

import { useCallback, useMemo, useState } from 'react'

import { useAuthenticatedUser } from '@/features/auth/hooks/useAuthenticatedUser'
import { EMPLOYEE_MAX_TAKE, useListEmployeesQuery } from '@/features/employees/api/employeesApi'

import {
  LEADS_PAGE_SIZE,
  getLeadErrorMessage,
  useAddLeadNoteMutation,
  useAssignLeadMutation,
  useCheckLeadDuplicatesMutation,
  useCreateLeadMutation,
  useDeleteLeadMutation,
  useGetLeadAnalyticsQuery,
  useLazyGetLeadQuery,
  useListLeadsQuery,
  useUpdateLeadMutation,
  useUpdateLeadPriorityMutation,
  useUpdateLeadStatusMutation,
} from '../api/leadsApi'
import type { LeadsListQuery } from '../context/leadsContext'
import type { Lead, LeadDuplicateMatch, LeadInput, LeadPriority, LeadStatus } from '../types/lead'
import {
  buildCreateLeadBody,
  buildUpdateLeadBody,
  leadPriorityToApi,
  leadStatusToApi,
  mapBackendLeadToUi,
} from '../utils/mapLeadFromApi'
import { summarizeLeads } from '../utils/summarizeLeads'

const DEFAULT_QUERY: LeadsListQuery = {
  page: 1,
  limit: LEADS_PAGE_SIZE,
  search: '',
  status: 'All',
  priority: 'All',
}

export function useLeadsProviderState() {
  const { user } = useAuthenticatedUser()
  const [listQuery, setListQueryState] = useState<LeadsListQuery>(DEFAULT_QUERY)
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null)

  const listArgs = useMemo(
    () => ({
      page: listQuery.page,
      limit: listQuery.limit,
      search: listQuery.search.trim() || undefined,
      status: listQuery.status === 'All' ? undefined : leadStatusToApi(listQuery.status),
      priority:
        listQuery.priority === 'All' ? undefined : leadPriorityToApi(listQuery.priority),
      assignedEmployeeId: listQuery.assignedEmployeeId,
      view: listQuery.view,
      sortOrder: listQuery.sortOrder,
      createdByEmployeeId: listQuery.createdByEmployeeId,
      createdFrom: listQuery.createdFrom,
      createdTo: listQuery.createdTo,
      calledOn: listQuery.calledOn,
      calledByEmployeeId: listQuery.calledByEmployeeId,
      needsAction: listQuery.needsAction || listQuery.assignment === 'needsCall' || undefined,
      assigned: listQuery.assignment === 'assigned' || undefined,
      unassigned: listQuery.assignment === 'unassigned' || undefined,
    }),
    [listQuery],
  )

  const {
    data: page,
    isLoading,
    isFetching,
    error: listError,
    refetch,
  } = useListLeadsQuery(listArgs)

  const canViewAnalytics = Boolean(user?.permissions?.includes('leads:analytics'))
  const { data: analytics, isLoading: analyticsLoading } = useGetLeadAnalyticsQuery(
    undefined,
    { skip: !canViewAnalytics },
  )

  const [createLeadMutation] = useCreateLeadMutation()
  const [updateLeadMutation] = useUpdateLeadMutation()
  const [deleteLeadMutation] = useDeleteLeadMutation()
  const [assignLeadMutation] = useAssignLeadMutation()
  const [updateStatusMutation] = useUpdateLeadStatusMutation()
  const [updatePriorityMutation] = useUpdateLeadPriorityMutation()
  const [addNoteMutation] = useAddLeadNoteMutation()
  const [checkDuplicatesMutation] = useCheckLeadDuplicatesMutation()
  const [fetchLead] = useLazyGetLeadQuery()

  // Prefetch employees for assignee labels when the viewer can list them.
  useListEmployeesQuery(
    { skip: 0, take: EMPLOYEE_MAX_TAKE },
    { skip: !user?.permissions?.includes('employees:read') },
  )

  const leads = useMemo(
    () => (page?.items ?? []).map(mapBackendLeadToUi),
    [page?.items],
  )

  const summary = useMemo(() => summarizeLeads(leads), [leads])

  const pagination = page?.pagination ?? {
    page: listQuery.page,
    limit: listQuery.limit,
    total: 0,
    totalPages: 0,
  }

  const setListQuery = useCallback((patch: Partial<LeadsListQuery>) => {
    setListQueryState((current) => {
      const next = { ...current, ...patch }
      const unchanged = (Object.keys(patch) as Array<keyof LeadsListQuery>).every(
        (key) => current[key] === next[key],
      )
      if (unchanged) return current
      const filterChanged = Object.keys(patch).some((key) => key !== 'page')
      return { ...next, page: patch.page ?? (filterChanged ? 1 : current.page) }
    })
  }, [])

  const createLead = useCallback(
    async (input: LeadInput) => {
      const created = await createLeadMutation(buildCreateLeadBody(input)).unwrap()
      let result = created
      if (
        input.assignedEmployeeId &&
        input.assignedEmployeeId !== created.assignedEmployee?.id
      ) {
        result = await assignLeadMutation({
          id: created.id,
          body: { employeeId: input.assignedEmployeeId },
        }).unwrap()
      }
      return mapBackendLeadToUi(result)
    },
    [assignLeadMutation, createLeadMutation],
  )

  const updateLead = useCallback(
    async (id: string, input: LeadInput) => {
      let result = await updateLeadMutation({
        id,
        body: buildUpdateLeadBody(input),
      }).unwrap()

      const current = mapBackendLeadToUi(result)
      if (input.priority !== current.priority) {
        result = await updatePriorityMutation({
          id,
          body: { priority: leadPriorityToApi(input.priority) },
        }).unwrap()
      }
      if (input.status !== current.status) {
        result = await updateStatusMutation({
          id,
          body: { status: leadStatusToApi(input.status) },
        }).unwrap()
      }
      if (
        input.assignedEmployeeId &&
        input.assignedEmployeeId !== result.assignedEmployee?.id
      ) {
        result = await assignLeadMutation({
          id,
          body: { employeeId: input.assignedEmployeeId },
        }).unwrap()
      }
      return mapBackendLeadToUi(result)
    },
    [assignLeadMutation, updateLeadMutation, updatePriorityMutation, updateStatusMutation],
  )

  const updateLeadStatus = useCallback(
    async (id: string, status: LeadStatus) => {
      const result = await updateStatusMutation({
        id,
        body: { status: leadStatusToApi(status) },
      }).unwrap()
      return mapBackendLeadToUi(result)
    },
    [updateStatusMutation],
  )

  const updateLeadPriority = useCallback(
    async (id: string, priority: LeadPriority) => {
      const result = await updatePriorityMutation({
        id,
        body: { priority: leadPriorityToApi(priority) },
      }).unwrap()
      return mapBackendLeadToUi(result)
    },
    [updatePriorityMutation],
  )

  const assignLead = useCallback(
    async (id: string, employeeId: string) => {
      const result = await assignLeadMutation({
        id,
        body: { employeeId },
      }).unwrap()
      return mapBackendLeadToUi(result)
    },
    [assignLeadMutation],
  )

  const deleteLead = useCallback(
    async (id: string) => {
      await deleteLeadMutation(id).unwrap()
      setSelectedLeadId((current) => (current === id ? null : current))
    },
    [deleteLeadMutation],
  )

  const addNote = useCallback(
    async (leadId: string, text: string) => {
      const result = await addNoteMutation({
        id: leadId,
        body: { body: text.trim() },
      }).unwrap()
      return mapBackendLeadToUi(result)
    },
    [addNoteMutation],
  )

  const checkDuplicates = useCallback(
    async (
      input: Pick<Lead, 'email' | 'phone' | 'companyName' | 'position'>,
      excludeId?: string,
    ): Promise<LeadDuplicateMatch[]> => {
      const email = input.email.trim()
      const phone = input.phone.trim()
      const companyName = input.companyName.trim()
      const position = input.position.trim()
      if (!email && !phone && !(companyName && position)) return []
      const result = await checkDuplicatesMutation({
        ...(email ? { email: email.toLowerCase() } : {}),
        ...(phone ? { phone } : {}),
        ...(companyName ? { companyName } : {}),
        ...(position ? { position } : {}),
      }).unwrap()
      return result.matches
        .filter((match) => match.id !== excludeId)
        .map((match) => ({
          lead: {
            id: match.id,
            leadName: match.fullName,
            companyName: match.companyName ?? '',
            contactPerson: match.fullName,
            email: match.email,
            phone: match.phone,
            website: '',
            industry: '',
            companySize: '',
            position: match.position ?? '',
            vacancy: '',
            remarks: '',
            leadDate: null,
            callStatusId: null,
            callStatusName: null,
            sheetSource: null,
            source: '',
            sourceId: '',
            category: '',
            categoryId: null,
            priority: 'Medium' as LeadPriority,
            status: 'New' as LeadStatus,
            estimatedValue: null,
            attachmentUrl: null,
            assignedEmployeeId: match.assignedEmployeeId,
            assignedEmployeeName: null,
            assignedByEmployeeId: null,
            assignedByEmployeeName: null,
            createdByEmployeeId: null,
            createdByEmployeeName: null,
            description: '',
            requirements: '',
            notes: [],
            activities: [],
            attachments: [],
            createdAt: '',
            updatedAt: '',
          },
          reasons: [
            ...(match.matchReasons ?? []),
            match.isOwnedByOther ? 'owned by another user' : null,
          ].filter(Boolean) as string[],
        }))
    },
    [checkDuplicatesMutation],
  )

  const getLeadDetail = useCallback(
    async (id: string) => {
      const result = await fetchLead(id).unwrap()
      return mapBackendLeadToUi(result)
    },
    [fetchLead],
  )

  const error = listError
    ? getLeadErrorMessage(listError, 'Failed to load leads')
    : null

  return {
    leads,
    loading: isLoading || (isFetching && !page),
    error,
    summary,
    analytics: analytics ?? null,
    analyticsLoading,
    pagination,
    listQuery,
    setListQuery,
    reload: () => {
      void refetch()
    },
    createLead,
    updateLead,
    updateLeadStatus,
    updateLeadPriority,
    assignLead,
    deleteLead,
    addNote,
    checkDuplicates,
    selectedLeadId,
    setSelectedLeadId,
    getLeadDetail,
  }
}
