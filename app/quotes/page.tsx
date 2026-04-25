import Link from "next/link";
import { FileText } from "lucide-react";
import { listQuotes, listClients } from "@/lib/db/queries";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { QuoteStatusBadge } from "@/components/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  QUOTE_STATUSES,
  quoteStatusLabel,
  isQuoteEffectivelyExpired,
} from "@/lib/utils/status";
import { formatDate } from "@/lib/utils/dates";
import { QuotesFilterBar } from "./filter-bar";

export const metadata = { title: "Quotes" };
export const dynamic = "force-dynamic";

export default async function QuotesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; clientId?: string }>;
}) {
  const sp = await searchParams;
  const [quotes, clients] = await Promise.all([
    listQuotes(sp),
    listClients(),
  ]);

  return (
    <div>
      <PageHeader
        title="Quotes"
        description={`${quotes.length} quote${quotes.length === 1 ? "" : "s"}`}
        actions={
          <Link
            href="/quotes/new"
            className={cn(buttonVariants({ variant: "default" }))}
          >
            New quote
          </Link>
        }
      />

      <QuotesFilterBar
        currentStatus={sp.status ?? ""}
        currentClient={sp.clientId ?? ""}
        statusOptions={QUOTE_STATUSES.map((s) => ({
          value: s,
          label: quoteStatusLabel[s],
        }))}
        clientOptions={clients.map((c) => ({
          value: c.id,
          label: c.company_name,
        }))}
      />

      {quotes.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-10 w-10" />}
          title="No quotes yet"
          description="Start a quote for a client by adding inventory items and setting markup."
          ctaHref="/quotes/new"
          ctaLabel="New quote"
          className="mt-6"
        />
      ) : (
        <div className="mt-4 rounded-md border bg-white overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Quote</TableHead>
                <TableHead>Client</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
                <TableHead>Expires</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {quotes.map((q) => (
                <TableRow key={q.id}>
                  <TableCell>
                    <Link
                      href={`/quotes/${q.id}`}
                      className="text-blue-600 hover:underline font-medium"
                    >
                      {q.quote_number ?? "Draft"}
                    </Link>
                  </TableCell>
                  <TableCell>
                    {q.client?.company_name ?? (
                      <span className="text-slate-400">—</span>
                    )}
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
                    {formatDate(q.created_at)}
                  </TableCell>
                  <TableCell className="text-sm text-slate-600">
                    {formatDate(q.expires_at)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
