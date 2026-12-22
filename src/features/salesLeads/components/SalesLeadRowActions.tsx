import { Eye, ListChecks, MoreVertical, Pencil, Trash2, UserCog } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

import type { SalesLead } from '../api/salesLeadsApi.types'

type Props = {
  lead: SalesLead
  /** False for leads outside the caller's department (view and status only). */
  manageable: boolean
  /** Edit details; defaults to `manageable`. */
  editable?: boolean
  canWork: boolean
  canAssign: boolean
  onView: () => void
  onEdit?: (lead: SalesLead) => void
  onDelete?: (lead: SalesLead) => void
  onChangeStatus?: (lead: SalesLead) => void
  onAssign?: () => void
}

/** Edit button plus a 3-dot menu (View, Update status, Assign, Delete) for a sales lead row. */
export function SalesLeadRowActions({
  lead,
  manageable,
  editable = manageable,
  canWork,
  canAssign,
  onView,
  onEdit,
  onDelete,
  onChangeStatus,
  onAssign,
}: Props) {
  const canEdit = editable && Boolean(onEdit)
  const canDelete = manageable && Boolean(onDelete)
  const showStatus = canWork && Boolean(onChangeStatus)
  const showAssign = manageable && canAssign && Boolean(onAssign)

  return (
    <div className="flex items-center justify-end gap-1">
      {canEdit ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-hrms-text-secondary"
          onClick={() => onEdit?.(lead)}
          aria-label={`Edit ${lead.fullName}`}
          title="Edit"
        >
          <Pencil className="h-4 w-4" />
        </Button>
      ) : null}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-hrms-text-secondary"
            aria-label={`More actions for ${lead.fullName}`}
            title="More actions"
          >
            <MoreVertical className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem className="gap-2 text-sm" onSelect={onView}>
            <Eye className="h-4 w-4" />
            View details
          </DropdownMenuItem>
          {showStatus ? (
            <DropdownMenuItem className="gap-2 text-sm" onSelect={() => onChangeStatus?.(lead)}>
              <ListChecks className="h-4 w-4" />
              Update status / follow-up
            </DropdownMenuItem>
          ) : null}
          {showAssign ? (
            <DropdownMenuItem className="gap-2 text-sm" onSelect={onAssign}>
              <UserCog className="h-4 w-4" />
              {lead.assignedEmployee ? 'Reassign' : 'Assign'}
            </DropdownMenuItem>
          ) : null}
          {canDelete ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="gap-2 text-sm text-hrms-danger focus:text-hrms-danger"
                onSelect={() => onDelete?.(lead)}
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
