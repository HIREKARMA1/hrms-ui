import {
  ArrowRight,
  CalendarClock,
  ExternalLink,
  History,
  Loader2,
  Mail,
  MessageSquareText,
  Pencil,
  Phone,
  Trash2,
  UserCog,
} from "lucide-react";
import * as Dialog from "@radix-ui/react-dialog";
import { useState, type FormEvent, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { APP_BANNER_ERROR, APP_BANNER_INFO } from "@/components/design/appUi";
import {
  LEADS_DIALOG_TAB_ACTIVE,
  LEADS_DIALOG_TAB_IDLE,
  LEADS_FILTER_SELECT,
  LEADS_SECONDARY_BUTTON,
} from "@/features/leads/components/shared/leadsUi";
import {
  PayrollDialogCloseButton,
  PayrollDialogContent,
  PayrollDialogOverlay,
  PayrollDialogPortal,
  PayrollDialogRoot,
} from "@/features/payroll/components/shared/PayrollDialog";
import { getApiErrorMessage } from "@/services/api/errors";
import { cn } from "@/lib/utils";

import {
  useGetSalesLeadQuery,
  useLogSalesLeadInteractionMutation,
} from "../api/salesLeadsApi";
import type {
  SalesLead,
  SalesLeadActivity,
  SalesLeadDetail,
  SalesLeadMeta,
  SalesLeadStatus,
} from "../api/salesLeadsApi.types";
import {
  SALES_LEAD_ACTIVITY_LABEL,
  FOLLOW_UP_SALES_LEAD_STATUS,
  SALES_LEAD_STATUS_META,
  SELECTABLE_SALES_LEAD_STATUSES,
  isClosedSalesLeadStatus,
} from "../constants/salesLeadStatus";
import {
  formatDateTime,
  formatRelative,
  toDateTimeLocalValue,
} from "../utils/salesLeadFormat";
import {
  SalesLeadFollowUp,
  SalesLeadStatusBadge,
} from "./SalesLeadStatusBadge";

type Props = {
  leadId: string | null;
  meta: SalesLeadMeta;
  onOpenChange: (open: boolean) => void;
  onEdit?: (lead: SalesLeadDetail) => void;
  onAssign?: (lead: SalesLeadDetail) => void;
  onDelete?: (lead: SalesLeadDetail) => void;
  onNotify: (message: string, tone?: "success" | "error") => void;
  /** Gates assign / edit / delete for leads outside the caller's department. */
  canManageLead?: (lead: SalesLeadDetail) => boolean;
  /** Gates editing details; defaults to `canManageLead`. */
  canEditLead?: (lead: SalesLeadDetail) => boolean;
};

type Tab = "activity" | "details" | "assignments";

export function SalesLeadDetailSheet({
  leadId,
  meta,
  onOpenChange,
  onEdit,
  onAssign,
  onDelete,
  onNotify,
  canManageLead,
  canEditLead,
}: Props) {
  const [tab, setTab] = useState<Tab>("activity");
  const {
    data: lead,
    isLoading,
    isError,
    error,
  } = useGetSalesLeadQuery(leadId ?? "", {
    skip: !leadId,
  });

  // Employees only ever load leads they can see (assigned to them or added by them).
  const canWork = Boolean(lead) && meta.capabilities.work;
  const manageable =
    Boolean(lead) &&
    (canManageLead ? canManageLead(lead as SalesLeadDetail) : true);
  const onAssignLead = manageable ? onAssign : undefined;
  const editable =
    Boolean(lead) &&
    (canEditLead ? canEditLead(lead as SalesLeadDetail) : manageable);
  const onEditLead = editable ? onEdit : undefined;
  const onDeleteLead = manageable ? onDelete : undefined;

  return (
    <PayrollDialogRoot open={Boolean(leadId)} onOpenChange={onOpenChange}>
      <PayrollDialogPortal>
        <PayrollDialogOverlay />
        <PayrollDialogContent
          size="md"
          className="h-[85vh] max-w-3xl"
          aria-describedby={undefined}
        >
          <PayrollDialogCloseButton />
          {isLoading || !lead ? (
            <div className="space-y-4 p-6">
              <Dialog.Title className="sr-only">Lead details</Dialog.Title>
              {isError ? (
                <p className={APP_BANNER_ERROR}>
                  {getApiErrorMessage(error, "Could not load this lead.")}
                </p>
              ) : (
                <>
                  <Skeleton className="h-7 w-1/2" />
                  <Skeleton className="h-4 w-1/3" />
                  <Skeleton className="h-40 w-full" />
                  <Skeleton className="h-64 w-full" />
                </>
              )}
            </div>
          ) : (
            <>
              <header className="shrink-0 border-b border-hrms-border bg-hrms-muted-bg/50 px-6 py-4 pr-12">
                <div className="flex flex-wrap items-center gap-2">
                  <Dialog.Title className="text-lg font-semibold text-hrms-navy">
                    {lead.fullName}
                  </Dialog.Title>
                  <SalesLeadStatusBadge status={lead.status} />
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-hrms-text-secondary">
                  {lead.phone ? (
                    <a
                      href={`tel:${lead.phone}`}
                      className="inline-flex items-center gap-1.5 hover:text-hrms-primary"
                    >
                      <Phone className="size-3.5" aria-hidden />
                      {lead.phone}
                    </a>
                  ) : null}
                  {lead.email ? (
                    <a
                      href={`mailto:${lead.email}`}
                      className="inline-flex min-w-0 items-center gap-1.5 hover:text-hrms-primary"
                    >
                      <Mail className="size-3.5" aria-hidden />
                      <span className="truncate">{lead.email}</span>
                    </a>
                  ) : null}
                  {lead.resumeUrl ? (
                    <a
                      href={lead.resumeUrl}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex items-center gap-1.5 hover:text-hrms-primary"
                    >
                      <ExternalLink className="size-3.5" aria-hidden />
                      Resume
                    </a>
                  ) : null}
                </div>
                <div className="mt-3 grid gap-2 text-xs text-hrms-text-secondary sm:grid-cols-3">
                  <MetaItem label="Owner">
                    {lead.assignedEmployee ? (
                      <span className="font-medium text-hrms-navy">
                        {lead.assignedEmployee.name}
                        <span className="ml-1 font-normal text-hrms-text-muted">
                          {lead.assignedEmployee.employeeCode}
                        </span>
                      </span>
                    ) : (
                      <span className="font-medium text-amber-700">
                        Unassigned
                      </span>
                    )}
                  </MetaItem>
                  <MetaItem label="Department">
                    {lead.department?.name ?? "Organisation pool"}
                  </MetaItem>
                  <MetaItem label="Next follow-up">
                    <SalesLeadFollowUp value={lead.nextFollowUpAt} />
                  </MetaItem>
                </div>
                {onEditLead || onAssignLead || onDeleteLead ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {onAssignLead ? (
                      <Button
                        size="sm"
                        variant="outline"
                        className={LEADS_SECONDARY_BUTTON}
                        onClick={() => onAssignLead(lead)}
                      >
                        <UserCog className="size-4" aria-hidden />
                        {lead.assignedEmployee ? "Reassign" : "Assign"}
                      </Button>
                    ) : null}
                    {onEditLead ? (
                      <Button
                        size="sm"
                        variant="outline"
                        className={LEADS_SECONDARY_BUTTON}
                        onClick={() => onEditLead(lead)}
                      >
                        <Pencil className="size-4" aria-hidden />
                        Edit details
                      </Button>
                    ) : null}
                    {onDeleteLead ? (
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-rose-200 bg-white text-rose-700 hover:bg-rose-50"
                        onClick={() => onDeleteLead(lead)}
                      >
                        <Trash2 className="size-4" aria-hidden />
                        Delete
                      </Button>
                    ) : null}
                  </div>
                ) : null}
              </header>

              <div
                className="flex shrink-0 gap-1.5 border-b border-hrms-border px-6 py-2"
                role="tablist"
              >
                {(
                  [
                    ["activity", "Activity", MessageSquareText],
                    ["details", "Details", CalendarClock],
                    [
                      "assignments",
                      `Assignments (${lead.assignments.length})`,
                      History,
                    ],
                  ] as const
                ).map(([id, label, Icon]) => (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={tab === id}
                    onClick={() => setTab(id)}
                    className={cn(
                      "inline-flex items-center gap-1.5",
                      tab === id
                        ? LEADS_DIALOG_TAB_ACTIVE
                        : LEADS_DIALOG_TAB_IDLE,
                    )}
                  >
                    <Icon className="size-4" aria-hidden />
                    {label}
                  </button>
                ))}
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
                {tab === "activity" ? (
                  <div className="space-y-6">
                    {canWork ? (
                      <InteractionForm
                        key={`${lead.id}:${lead.status}:${lead.nextFollowUpAt ?? ""}`}
                        lead={lead}
                        onNotify={onNotify}
                      />
                    ) : meta.scope === "assigned" ? null : (
                      <p className={APP_BANNER_INFO}>
                        Only the assigned employee or a manager of this
                        department can log activity.
                      </p>
                    )}
                    <ActivityTimeline activities={lead.activities} />
                  </div>
                ) : tab === "details" ? (
                  <DetailsGrid lead={lead} />
                ) : (
                  <AssignmentHistory lead={lead} />
                )}
              </div>
            </>
          )}
        </PayrollDialogContent>
      </PayrollDialogPortal>
    </PayrollDialogRoot>
  );
}

function MetaItem({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-semibold tracking-wide text-hrms-text-muted uppercase">
        {label}
      </p>
      <div className="mt-0.5 truncate">{children}</div>
    </div>
  );
}

export function InteractionForm({
  lead,
  onNotify,
  onSaved,
  className,
}: {
  lead: SalesLead;
  onNotify: (message: string, tone?: "success" | "error") => void;
  onSaved?: () => void;
  className?: string;
}) {
  const [status, setStatus] = useState<SalesLeadStatus>(lead.status);
  const [callResponse, setCallResponse] = useState("");
  const [note, setNote] = useState("");
  const [followUp, setFollowUp] = useState(
    toDateTimeLocalValue(lead.nextFollowUpAt),
  );
  const [error, setError] = useState<string | null>(null);
  const [logInteraction, { isLoading }] = useLogSalesLeadInteractionMutation();

  const closing = isClosedSalesLeadStatus(status);
  const originalFollowUp = toDateTimeLocalValue(lead.nextFollowUpAt);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const body: {
      status?: SalesLeadStatus;
      callResponse?: string;
      note?: string;
      nextFollowUpAt?: string | null;
    } = {};
    if (status !== lead.status) body.status = status;
    if (callResponse.trim()) body.callResponse = callResponse.trim();
    if (note.trim()) body.note = note.trim();
    if (!closing && followUp !== originalFollowUp) {
      body.nextFollowUpAt = followUp ? new Date(followUp).toISOString() : null;
    }
    if (status === FOLLOW_UP_SALES_LEAD_STATUS && !followUp) {
      setError('Pick the next follow-up date for "Follow Up".');
      return;
    }
    if (
      !closing &&
      followUp &&
      followUp !== originalFollowUp &&
      new Date(followUp) < new Date()
    ) {
      setError("The next follow-up must be in the future.");
      return;
    }
    if (Object.keys(body).length === 0) {
      setError("Change the status, add a note, or schedule a follow-up.");
      return;
    }
    try {
      const result = await logInteraction({ id: lead.id, body }).unwrap();
      setNote("");
      setCallResponse("");
      onNotify(
        body.status
          ? `Status updated to ${SALES_LEAD_STATUS_META[result.status].label}.`
          : "Activity logged.",
        "success",
      );
      onSaved?.();
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not save the update."));
    }
  }

  return (
    <form
      onSubmit={submit}
      className={cn(
        "space-y-3 rounded-xl border border-hrms-border bg-white p-4 shadow-sm",
        className,
      )}
    >
      <h3 className="text-sm font-semibold text-hrms-navy">
        Log call / update
      </h3>
      {error ? <p className={APP_BANNER_ERROR}>{error}</p> : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1.5 text-sm">
          <span className="font-medium text-hrms-navy">Status</span>
          <select
            className={cn(LEADS_FILTER_SELECT, "w-full sm:w-full")}
            value={status}
            onChange={(e) => setStatus(e.target.value as SalesLeadStatus)}
          >
            {lead.status === "NEW" ? (
              <option value="NEW" disabled>
                Select status
              </option>
            ) : null}
            {SELECTABLE_SALES_LEAD_STATUSES.map((value) => (
              <option key={value} value={value}>
                {SALES_LEAD_STATUS_META[value].label}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1.5 text-sm">
          <span className="font-medium text-hrms-navy">Call response</span>
          <Input
            value={callResponse}
            onChange={(e) => setCallResponse(e.target.value)}
            placeholder={
              lead.callResponse
                ? `Last: ${lead.callResponse}`
                : "e.g. Rnr, Busy, Call back"
            }
            maxLength={200}
            className="h-10"
          />
        </label>
        <label className="space-y-1.5 text-sm sm:col-span-2">
          <span className="font-medium text-hrms-navy">
            Next follow-up
            {status === FOLLOW_UP_SALES_LEAD_STATUS ? (
              <span className="text-rose-600"> *</span>
            ) : null}
          </span>
          <div className="flex gap-2">
            <Input
              type="datetime-local"
              value={closing ? "" : followUp}
              onChange={(e) => setFollowUp(e.target.value)}
              disabled={closing}
              min={toDateTimeLocalValue(new Date())}
              className="h-10"
            />
            {followUp && !closing ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className={cn(LEADS_SECONDARY_BUTTON, "h-10")}
                onClick={() => setFollowUp("")}
              >
                Clear
              </Button>
            ) : null}
          </div>
          {closing ? (
            <span className="block text-xs text-hrms-text-muted">
              Closed leads have no follow-up; any scheduled one is cleared.
            </span>
          ) : null}
        </label>
        <label className="space-y-1.5 text-sm sm:col-span-2">
          <span className="font-medium text-hrms-navy">Note / remark</span>
          <Textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            maxLength={5000}
            placeholder="What happened on the call? Next steps?"
          />
        </label>
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={isLoading}>
          {isLoading ? (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          ) : null}
          Save update
        </Button>
      </div>
    </form>
  );
}

function ActivityTimeline({ activities }: { activities: SalesLeadActivity[] }) {
  if (!activities.length) {
    return <p className="text-sm text-hrms-text-secondary">No activity yet.</p>;
  }
  return (
    <div>
      <h3 className="mb-3 text-sm font-semibold text-hrms-navy">
        Activity history
      </h3>
      <ol className="relative space-y-4 border-l border-hrms-border pl-5">
        {activities.map((item) => (
          <li key={item.id} className="relative">
            <span
              className={cn(
                "absolute top-1.5 -left-[25px] size-2.5 rounded-full ring-4 ring-white",
                !item.toStatus && "bg-hrms-primary",
              )}
              style={
                item.toStatus
                  ? { backgroundColor: SALES_LEAD_STATUS_META[item.toStatus].chart }
                  : undefined
              }
              aria-hidden
            />
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
              <span className="font-medium text-hrms-navy">
                {SALES_LEAD_ACTIVITY_LABEL[item.type]}
              </span>
              {item.type === "STATUS_CHANGED" && item.toStatus ? (
                <span className="inline-flex items-center gap-1">
                  {item.fromStatus ? (
                    <SalesLeadStatusBadge status={item.fromStatus} />
                  ) : null}
                  <ArrowRight
                    className="size-3 text-hrms-text-muted"
                    aria-hidden
                  />
                  <SalesLeadStatusBadge status={item.toStatus} />
                </span>
              ) : null}
              {item.type === "FOLLOW_UP_SCHEDULED" && item.followUpAt ? (
                <span className="text-xs text-hrms-text-secondary">
                  for {formatDateTime(item.followUpAt)}
                </span>
              ) : null}
            </div>
            {item.note ? (
              <p className="mt-1 text-sm whitespace-pre-wrap text-hrms-text-secondary">
                {item.note}
              </p>
            ) : null}
            <p
              className="mt-1 text-xs text-hrms-text-muted"
              title={formatDateTime(item.createdAt)}
            >
              {item.actor.name} · {formatRelative(item.createdAt)}
            </p>
          </li>
        ))}
      </ol>
    </div>
  );
}

function DetailsGrid({ lead }: { lead: SalesLeadDetail }) {
  const rows: Array<[string, ReactNode]> = [
    ["College", lead.college],
    ["Degree", lead.degree],
    ["Passout year", lead.passoutYear],
    ["Interested roles", lead.interestedRoles],
    ["Preferred location", lead.preferredLocation],
    ["Job search since", lead.jobSearchSince],
    ["Interviews attended", lead.interviewsAttended],
    ["Latest call response", lead.callResponse],
    ["Calls made by", lead.callsMadeBy],
    [
      "Employee (from sheet)",
      lead.sheetEmployee
        ? `${lead.sheetEmployee.name} (${lead.sheetEmployee.employeeCode})`
        : null,
    ],
    [
      "Source",
      lead.source === "BULK_UPLOAD"
        ? `Bulk upload${lead.uploadBatch ? ` · ${lead.uploadBatch.fileName}` : ""}`
        : "Manual entry",
    ],
    [
      "Created by",
      `${lead.createdBy.name} · ${formatDateTime(lead.createdAt)}`,
    ],
    [
      "Assigned by",
      lead.assignedBy
        ? `${lead.assignedBy.name} · ${formatDateTime(lead.assignedAt)}`
        : null,
    ],
    [
      "Converted on",
      lead.convertedAt ? formatDateTime(lead.convertedAt) : null,
    ],
  ];
  return (
    <div className="space-y-5">
      <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
        {rows.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-xs font-semibold tracking-wide text-hrms-text-muted uppercase">
              {label}
            </dt>
            <dd className="mt-0.5 text-sm break-words text-hrms-navy">
              {value === null || value === undefined || value === ""
                ? "—"
                : value}
            </dd>
          </div>
        ))}
      </dl>
      {lead.additionalRemarks ? (
        <div>
          <p className="text-xs font-semibold tracking-wide text-hrms-text-muted uppercase">
            Additional remarks
          </p>
          <p className="mt-1 rounded-xl bg-hrms-page px-3 py-2 text-sm whitespace-pre-wrap text-hrms-navy">
            {lead.additionalRemarks}
          </p>
        </div>
      ) : null}
    </div>
  );
}

function AssignmentHistory({ lead }: { lead: SalesLeadDetail }) {
  if (!lead.assignments.length) {
    return (
      <p className="text-sm text-hrms-text-secondary">
        This lead has never been assigned.
      </p>
    );
  }
  return (
    <ol className="space-y-3">
      {lead.assignments.map((entry) => (
        <li
          key={entry.id}
          className="rounded-xl border border-hrms-border bg-white px-4 py-3 shadow-sm"
        >
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span
              className={
                entry.fromEmployee ? "text-hrms-navy" : "text-hrms-text-muted"
              }
            >
              {entry.fromEmployee ? entry.fromEmployee.name : "Unassigned"}
            </span>
            <ArrowRight className="size-3.5 text-hrms-text-muted" aria-hidden />
            <span
              className={cn(
                "font-medium",
                entry.toEmployee ? "text-hrms-navy" : "text-amber-700",
              )}
            >
              {entry.toEmployee
                ? `${entry.toEmployee.name} (${entry.toEmployee.employeeCode})`
                : "Unassigned"}
            </span>
          </div>
          {entry.note ? (
            <p className="mt-1 text-sm text-hrms-text-secondary">
              {entry.note}
            </p>
          ) : null}
          <p className="mt-1 text-xs text-hrms-text-muted">
            By {entry.assignedBy.name} · {formatDateTime(entry.createdAt)}
          </p>
        </li>
      ))}
    </ol>
  );
}
