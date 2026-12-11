/**
 * Debounced GET /worksheets/employees for team worksheet employee combobox.
 */
import { useEffect, useState } from 'react'

import { useListWorksheetEmployeesQuery } from '../api/worksheetsApi'

const WORKSHEET_TEAM_SEARCH_DEBOUNCE_MS = 350

export function useWorksheetTeamEmployeePicker() {
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')

  useEffect(() => {
    const timer = window.setTimeout(
      () => setQuery(search.trim()),
      WORKSHEET_TEAM_SEARCH_DEBOUNCE_MS,
    )
    return () => window.clearTimeout(timer)
  }, [search])

  const result = useListWorksheetEmployeesQuery(
    query ? { search: query } : undefined,
  )

  return {
    search,
    setSearch,
    rows: result.data?.items ?? [],
    isFetching: result.isFetching,
    isLoading: result.isLoading,
    isError: result.isError,
  }
}