import { FileUp, ListChecks, MoreVertical, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

import type { Lead } from '../../types/lead'
import { leadCompanyLabel } from '../../utils/leadDisplay'
import { LeadChangeStatusDialog } from '../LeadChangeStatusDialog'
import { LeadJdUploadDialog } from '../jd/LeadJdUploadDialog'

type LeadRowMenuProps = {
  lead: Lead
  canEdit: boolean
  canDelete: boolean
  onEdit: () => void
  onDelete?: () => void
}

/** Row actions: Edit button plus a 3-dot menu (Change status, Upload JD, Edit, Delete). */
export function LeadRowMenu({ lead, canEdit, canDelete, onEdit, onDelete }: LeadRowMenuProps) {
  const [dialog, setDialog] = useState<'status' | 'jd' | null>(null)
  const label = leadCompanyLabel(lead)
  if (!canEdit && !canDelete) return null

  return (
    <div className="flex items-center gap-1">
      {canEdit ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-hrms-text-secondary"
          onClick={onEdit}
          aria-label={`Edit ${label}`}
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
            aria-label={`More actions for ${label}`}
            title="More actions"
          >
            <MoreVertical className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          {canEdit ? (
            <>
              <DropdownMenuItem className="gap-2 text-sm" onSelect={() => setDialog('status')}>
                <ListChecks className="h-4 w-4" />
                Change status
              </DropdownMenuItem>
              <DropdownMenuItem className="gap-2 text-sm" onSelect={() => setDialog('jd')}>
                <FileUp className="h-4 w-4" />
                Upload JD
              </DropdownMenuItem>
              <DropdownMenuItem className="gap-2 text-sm" onSelect={onEdit}>
                <Pencil className="h-4 w-4" />
                Edit
              </DropdownMenuItem>
            </>
          ) : null}
          {canDelete && onDelete ? (
            <>
              {canEdit ? <DropdownMenuSeparator /> : null}
              <DropdownMenuItem
                className="gap-2 text-sm text-hrms-danger focus:text-hrms-danger"
                onSelect={onDelete}
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
      {dialog === 'status' ? (
        <LeadChangeStatusDialog lead={lead} onClose={() => setDialog(null)} />
      ) : null}
      {dialog === 'jd' ? <LeadJdUploadDialog lead={lead} onClose={() => setDialog(null)} /> : null}
    </div>
  )
}
