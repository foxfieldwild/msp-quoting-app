import Link from "next/link";
import { notFound } from "next/navigation";
import { getClientDetail } from "@/lib/db/queries";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  InventoryStatusBadge,
  QuoteStatusBadge,
} from "@/components/status-badge";
import {
  formatSpecsSummary,
  isQuoteEffectivelyExpired,
} from "@/lib/utils/status";
import { formatDate } from "@/lib/utils/dates";
import { ClientDialog } from "../client-dialog";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function ClientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { client, quotes, deployedItems } = await getClientDetail(id);
  if (!client) notFound();

  const addr =
    client.billing_address &&
    typeof client.billing_address === "object" &&
    !Array.isArray(client.billing_address)
      ? (client.billing_address as Record<string, string | null>)
      : {};

  return (
    <div>
      <PageHeader
        title={client.company_name}
        description={
          [client.contact_name, client.contact_email, client.contact_phone]
            .filter(Boolean)
            .join(" · ") || "No contact info"
        }
        actions={
          <ClientDialog
            client={client}
            trigger={<Button variant="outline">Edit client</Button>}
          />
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Quotes</CardTitle>
            </CardHeader>
            <CardContent>
              {quotes.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No quotes yet for this client.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Quote</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Expires</TableHead>
                      <TableHead>Created</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {quotes.map((q) => (
                      <TableRow key={q.id}>
                        <TableCell>
                          <Link
                            href={`/quotes/${q.id}`}
                            className="text-blue-600 hover:underline"
                          >
                            {q.quote_number ?? "Draft"}
                          </Link>
                        </TableCell>
                        <TableCell>
                          <QuoteStatusBadge
                            status={q.status}
                            effectivelyExpired={isQuoteEffectivelyExpired(
                              q.status,
                              q.expires_at,
                            )}
                          />
                        </TableCell>
                        <TableCell className="text-sm text-slate-600">
                          {formatDate(q.expires_at)}
                        </TableCell>
                        <TableCell className="text-sm text-slate-600">
                          {formatDate(q.created_at)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Deployed assets</CardTitle>
            </CardHeader>
            <CardContent>
              {deployedItems.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No items deployed to this client yet.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Item</TableHead>
                      <TableHead>Specs</TableHead>
                      <TableHead>Serial</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {deployedItems.map((i) => (
                      <TableRow key={i.id}>
                        <TableCell>
                          <Link
                            href={`/inventory/${i.id}`}
                            className="text-blue-600 hover:underline"
                          >
                            {[i.make, i.model].filter(Boolean).join(" ") || "—"}
                          </Link>
                        </TableCell>
                        <TableCell className="text-sm text-slate-600">
                          {formatSpecsSummary({
                            cpu: i.cpu,
                            ram_gb: i.ram_gb,
                            storage_gb: i.storage_gb,
                            storage_type: i.storage_type,
                            screen_size: i.screen_size,
                          }) || "—"}
                        </TableCell>
                        <TableCell className="font-mono text-xs">
                          {i.serial_number ?? "—"}
                        </TableCell>
                        <TableCell>
                          <InventoryStatusBadge status={i.status} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Billing address</CardTitle>
            </CardHeader>
            <CardContent className="text-sm space-y-1">
              {addr.line1 ? (
                <>
                  <div>{addr.line1}</div>
                  <div>
                    {[addr.city, addr.state, addr.postal_code]
                      .filter(Boolean)
                      .join(", ")}
                  </div>
                </>
              ) : (
                <div className="text-slate-400">No address on file</div>
              )}
            </CardContent>
          </Card>
          {client.notes && (
            <Card>
              <CardHeader>
                <CardTitle>Notes</CardTitle>
              </CardHeader>
              <CardContent className="text-sm whitespace-pre-wrap">
                {client.notes}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
