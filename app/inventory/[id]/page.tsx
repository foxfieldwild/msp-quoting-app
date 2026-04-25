import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getInventoryItemDetail,
  listClients,
} from "@/lib/db/queries";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { InventoryStatusBadge, QuoteStatusBadge } from "@/components/status-badge";
import { AuditLogTimeline } from "@/components/audit-log-timeline";
import { formatCents } from "@/lib/utils/money";
import { formatDate, formatDateTime } from "@/lib/utils/dates";
import {
  formatSpecsSummary,
  formFactorLabel,
  storageTypeLabel,
  isQuoteEffectivelyExpired,
} from "@/lib/utils/status";
import { ItemEditSection } from "./item-edit-section";

export const dynamic = "force-dynamic";

export default async function InventoryItemPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [{ item, auditEntries, linkedQuote, purchase }, clients] =
    await Promise.all([getInventoryItemDetail(id), listClients()]);
  if (!item) notFound();

  return (
    <div>
      <PageHeader
        title={[item.make, item.model].filter(Boolean).join(" ") || "Inventory item"}
        description={
          item.serial_number
            ? `Serial ${item.serial_number}`
            : "No serial assigned yet"
        }
        actions={<InventoryStatusBadge status={item.status} />}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Specs</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2 text-sm">
              <Row label="Make" value={item.make} />
              <Row label="Model" value={item.model} />
              <Row
                label="Form factor"
                value={item.form_factor ? formFactorLabel[item.form_factor] : null}
              />
              <Row label="CPU" value={item.cpu} />
              <Row label="RAM" value={item.ram_gb ? `${item.ram_gb} GB` : null} />
              <Row
                label="Storage"
                value={
                  item.storage_gb
                    ? `${item.storage_gb} GB${item.storage_type ? ` ${storageTypeLabel[item.storage_type]}` : ""}`
                    : null
                }
              />
              <Row
                label="Screen"
                value={item.screen_size ? `${item.screen_size}"` : null}
              />
              <Row label="GPU" value={item.gpu} />
              <Row
                label="Specs summary"
                value={formatSpecsSummary({
                  cpu: item.cpu,
                  ram_gb: item.ram_gb,
                  storage_gb: item.storage_gb,
                  storage_type: item.storage_type,
                  screen_size: item.screen_size,
                })}
                className="sm:col-span-2"
              />
              {item.notes && (
                <Row
                  label="Notes"
                  value={item.notes}
                  className="sm:col-span-2"
                />
              )}
            </CardContent>
          </Card>

          <ItemEditSection item={item} clients={clients} />
        </div>

        <div className="space-y-6">
          {purchase && (
            <Card>
              <CardHeader>
                <CardTitle>Purchase</CardTitle>
              </CardHeader>
              <CardContent className="text-sm space-y-2">
                <Row label="Source" value={purchase.source_name} />
                {purchase.source_url && (
                  <Row
                    label="URL"
                    value={
                      <a
                        href={purchase.source_url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-600 hover:underline break-all"
                      >
                        {purchase.source_url}
                      </a>
                    }
                  />
                )}
                <Row
                  label="Purchased"
                  value={formatDate(purchase.purchased_at)}
                />
                <Row
                  label="Unit cost"
                  value={formatCents(item.unit_cost_cents)}
                />
                {item.received_at && (
                  <Row
                    label="Received"
                    value={formatDateTime(item.received_at)}
                  />
                )}
                <Link
                  href={`/purchases/${purchase.id}/receive`}
                  className="block text-xs text-blue-600 hover:underline mt-2"
                >
                  Purchase detail / receive →
                </Link>
              </CardContent>
            </Card>
          )}

          {linkedQuote && (
            <Card>
              <CardHeader>
                <CardTitle>Linked quote</CardTitle>
              </CardHeader>
              <CardContent className="text-sm space-y-2">
                <Link
                  href={`/quotes/${linkedQuote.id}`}
                  className="font-medium text-blue-600 hover:underline"
                >
                  {linkedQuote.quote_number ?? "Draft quote"}
                </Link>
                <div>
                  <QuoteStatusBadge
                    status={linkedQuote.status}
                    effectivelyExpired={isQuoteEffectivelyExpired(
                      linkedQuote.status,
                      linkedQuote.expires_at,
                    )}
                  />
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>History</CardTitle>
            </CardHeader>
            <CardContent>
              <AuditLogTimeline entries={auditEntries} />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Row({
  label,
  value,
  className,
}: {
  label: string;
  value: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <div className="text-xs uppercase tracking-wide text-slate-500">{label}</div>
      <div className="text-slate-900 mt-0.5">
        {value || <span className="text-slate-400">—</span>}
      </div>
    </div>
  );
}
