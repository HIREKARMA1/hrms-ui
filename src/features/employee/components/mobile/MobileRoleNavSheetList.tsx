import { useMemo } from 'react'

import type { RoleNavItem } from '@/features/rbac/types/roles'
import { resolveNavIcon } from '@/features/rbac/utils/navIcons'

import { EmployeeMobileSheetRow } from './EmployeeMobileSheetRow'
import { MobileNavExpandableGroup } from './MobileNavExpandableGroup'

type MobileRoleNavSheetListProps = {
  items: RoleNavItem[]
  onNavigate?: () => void
  pathname?: string
}

function childSubtitle(count: number): string {
  return count === 1 ? '1 page' : `${count} pages`
}

function shouldAutoExpand(
  pathname: string,
  itemPath: string,
  childPaths: string[],
): boolean {
  if (!pathname) return false
  if (pathname === itemPath || pathname.startsWith(`${itemPath}/`)) return true
  return childPaths.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  )
}

export function MobileRoleNavSheetList({
  items,
  onNavigate,
  pathname = '',
}: MobileRoleNavSheetListProps) {
  const prepared = useMemo(
    () =>
      items.map((item) => ({
        item,
        children: (item.children ?? []).filter((child) => !child.isSectionLabel),
      })),
    [items],
  )

  return (
    <div className="space-y-2">
      {prepared.map(({ item, children }) => {
        const Icon = resolveNavIcon(item.iconName)
        if (children.length > 0) {
          return (
            <MobileNavExpandableGroup
              key={`${item.path}:${item.title}`}
              title={item.title}
              subtitle={childSubtitle(children.length)}
              icon={Icon}
              children={children}
              defaultOpen={shouldAutoExpand(
                pathname,
                item.path,
                children.map((child) => child.path),
              )}
              onNavigate={onNavigate}
            />
          )
        }

        return (
          <EmployeeMobileSheetRow
            key={`${item.path}:${item.title}`}
            to={item.path}
            title={item.title}
            subtitle="Open page"
            icon={Icon}
            onNavigate={onNavigate}
          />
        )
      })}
    </div>
  )
}
