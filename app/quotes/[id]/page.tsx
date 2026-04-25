import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getQuoteWithLines,
  getQuoteAuditLog,
  listClients,
} from "@/lib/db/queries";
import { PageHeader } from "@/components/page-header";
import { QuoteStatusBadge } from "@/components/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AuditLogTimeline } from "@/components/audit-log-timeline";
import { formatCents } from "@/lib/utils/money";
import { formatDate } from "@/lib/utils/dates";
import {
  formatSpecsSummary,
  isQuoteEffectivelyExpired,
} from "@/lib/utils/status";
import { lineTotals } from "@/lib/utils/markup";
import { QuoteActionsBar, QuoteDeployItem } from "./quote-actions";

export const dynamic = "force-dynamic";

export default async function QuoteDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [{ quote, lines, client, items }, clients] = await Promise.all([
    getQuoteWithLines(id),
    listClients(),
  ]);
  if (!quote) notFound();

  const auditEntries = await getQuoteAuditLog(
    quote.id,
    items.map((i) => i.id),
  );

  const itemById = new Map(items.map((i) => [i.id, i]));
  const taxRate = Number(quote.tax_rate_percent);
  const defaultMarkup = Number(quote.default_markup_percent);

  let subtotalCost = 0;
  let markupTotal = 0;
  const rows = lines.map((line) => {
    const item = itemById.get(line.inventory_item_id);
    const cost = item ? Number(item.unit_cost_cents) : 0;
    const { markupCents, priceCents } = lineTotals(
      cost,
      {
        markup_percent: line.markup_percent == null ? null : Number(line.markup_percent),
        markup_flat_cents: line.markup_flat_cents == null ? null : Number(line.markup_flat_cents),
      },
      defaultMarkup,
    );
    subtotalCost += cost;
    markupTotal += markupCents;
    return { line, item, priceCents };
  });
  const preTax = subtotalCost + markupTotal;
  const tax = Math.round((preTax * taxRate) / 100);
  const grandTotal = preTax + tax;

  const effectivelyExpired = isQuoteEffectivelyExpired(
    quote.status,
    quote.expires_at,
  );

  return (
    <div>
      <PageHeader
        title={quote.quote_number ?? "Draft quote"}
        description={
          client
            ? `For ${client.company_name} · expires ${formatDate(quote.expires_at)}`
            : "—"
        }
        actions={
          <QuoteStatusBadge
            status={quote.status}
            effectivelyExpired={effectivelyExpired}
          />
        }
      />

      <QuoteActionsBar quote={quote} effectivelyExpired={effectivelyExpired} />

      <div className="grid gap-6 lg:grid-cols-3 mt-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Line items</CardTitle>
            </CardHeader>
            <CardContent>
              {rows.length === 0 ? (
                <p className="text-sm text-slate-500">No items on this quote.</p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Description</TableHead>
                        <TableHead className="text-right">Unit price</TableHead>
                        {quote.status === "accepted" && (
                          <TableHead className="w-40 text-right">Deploy</TableHead>
                        )}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {rows.map(({ line, item, priceCents }) => (
                        <TableRow key={line.id}>
                          <TableCell>
                            <div className="font-medium text-slate-900">
                              {line.display_description}
                            </div>
                            <div className="text-xs text-slate-500">
                              {item
                                ? formatSpecsSummary({
                                    cpu: item.cpu,
                                    ram_gb: item.ram_gb,
                                    storage_gb: item.storage_gb,
                                    storage_type: item.storage_type,
                                    screen_size: item.screen_size,
                                  })
                                : "—"}
                              {item?.serial_number && (
                                <>
                                  {" · "}
                                  <span className="font-mono">
                                    {item.serial_number}
                                  </span>
                                </>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-right font-mono">
                            {formatCents(priceCents)}
                          </TableCell>
                          {quote.status === "accepted" && (
                            <TableCell className="text-right">
                              {item && (
                                <QuoteDeployItem
                                  lineId={line.id}
                                  item={item}
                                  defaultClientId={quote.client_id}
                                  clients={clients}
                                />
                              )}
                            </TableCell>
                          )}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>

          {quote.terms_text && (
            <Card>
              <CardHeader>
                <CardTitle>Terms</CardTitle>
              </CardHeader>
              <CardContent className="text-sm whitespace-pre-wrap">
                {quote.terms_text}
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

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Totals</CardTitle>
            </CardHeader>
            <CardContent className="text-sm space-y-1">
              <Line label="Pre-tax" value={formatCents(preTax)} />
              <Line label={`Tax (${taxRate}%)`} value={formatCents(tax)} />
              <div className="border-t pt-2 mt-2">
                <Line label="Grand total" value={formatCents(grandTotal)} bold />
              </div>
            </CardContent>
          </Card>

          {client && (
            <Card>
              <CardHeader>
                <CardTitle>Client</CardTitle>
              </CardHeader>
              <CardContent className="text-sm space-y-1">
                <Link
                  href={`/clients/${client.id}`}
                  className="font-medium text-blue-600 hover:underline"
                >
                  {client.company_name}
                </Link>
                {client.contact_name && <div>{client.contact_name}</div>}
                {(client.contact_email || client.contact_phone) && (
                  <div className="text-slate-500">
                    {[client.contact_email, client.contact_phone]
                      .filter(Boolean)
                      .join(" · ")}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

function Line({
  label,
  value,
  bold,
}: {
  label: string;
  value: string;
  bold?: boolean;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className={bold ? "font-medium text-slate-900" : "text-slate-600"}>
        {label}
      </span>
      <span
        className={
          bold ? "font-semibold font-mono" : "font-mono text-slate-900"
        }
      >
        {value}
      </span>
    </div>
  );
}
