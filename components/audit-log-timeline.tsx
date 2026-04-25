import { formatDateTime } from "@/lib/utils/dates";
import type { AuditLogEntry } from "@/lib/db/queries";

const ACTION_LABEL: Record<string, string> = {
  receive: "Received",
  added_to_quote: "Added to quote",
  removed_from_quote: "Removed from quote",
  quote_created: "Quote created",
  quote_sent: "Quote sent",
  quote_accepted: "Quote accepted",
  quote_rejected: "Quote rejected",
  quote_expired: "Quote expired",
  quote_reopened: "Quote reopened",
  mark_deployed: "Deployed",
  mark_returned: "Returned",
  manual_status: "Status changed manually",
};

export function AuditLogTimeline({
  entries,
}: {
  entries: AuditLogEntry[];
}) {
  if (entries.length === 0) {
    return (
      <p className="text-sm text-slate-500">No history yet.</p>
    );
  }
  return (
    <ol className="space-y-3">
      {entries.map((e) => (
        <li
          key={e.id}
          className="flex items-start gap-3 text-sm border-l-2 border-slate-200 pl-4 py-0.5"
        >
          <div className="flex-1">
            <div className="font-medium text-slate-900">
              {ACTION_LABEL[e.action] ?? e.action}
              {e.from_status && e.to_status && (
                <span className="ml-2 text-slate-500 font-normal">
                  {e.from_status} → {e.to_status}
                </span>
              )}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              {formatDateTime(e.occurred_at)}
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}
