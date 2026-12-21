import { useMemo, useState } from 'react'

/**
 * Row selection for a lead table. Selection clears when `resetKey` changes (page, filters)
 * and only ever contains ids from `selectableIds`.
 */
export function useLeadSelection(resetKey: string, selectableIds: readonly string[]) {
  const [state, setState] = useState<{ key: string; ids: ReadonlySet<string> }>(() => ({
    key: resetKey,
    ids: new Set(),
  }))

  const selected = useMemo(() => {
    if (state.key !== resetKey) return new Set<string>()
    const allowed = new Set(selectableIds)
    return new Set([...state.ids].filter((id) => allowed.has(id)))
  }, [state, resetKey, selectableIds])

  const replace = (ids: Iterable<string>) => setState({ key: resetKey, ids: new Set(ids) })

  const allChecked: boolean | 'indeterminate' =
    selectableIds.length > 0 && selected.size === selectableIds.length
      ? true
      : selected.size > 0
        ? 'indeterminate'
        : false

  return {
    selected,
    selectedIds: [...selected],
    allChecked,
    toggle(id: string, checked: boolean) {
      const next = new Set(selected)
      if (checked) next.add(id)
      else next.delete(id)
      replace(next)
    },
    setAll(checked: boolean) {
      replace(checked ? selectableIds : [])
    },
    /** Select the first `count` rows in table order (oldest first in the pool). */
    selectFirst(count: number) {
      replace(selectableIds.slice(0, count))
    },
    clear() {
      replace([])
    },
  }
}
