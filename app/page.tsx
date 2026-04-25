import Link from "next/link";
import {
  Package,
  FileText,
  Inbox,
  TrendingUp,
  AlertTriangle,
} from "lucide-react";
import { getDashboardData } from "@/lib/db/queries";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { QuoteStatusBadge } from "@/components/status-badge";
import { formatCents } from "@/lib/utils/money";
import { formatDate, daysSince } from "@/lib/utils/dates";
import { formatSpecsSummary, isQuoteEffectivelyExpired } from "@/lib/utils/status";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const data = await getDashboardData();

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Overview of inventory, quotes, and margin captured this month."
      />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={<Package className="h-5 w-5 text-emerald-600" />}
          label="In stock"
          primary={`${data.inStockCount} item${data.inStockCount === 1 ? "" : "s"}`}
          secondary={`Cost basis ${formatCents(data.inStockCostCents)}`}
          href="/inventory?status=available"
        />
        <StatCard
          icon={<FileText className="h-5 w-5 text-blue-600" />}
          label="On quotes"
          primary={`${data.onQuotesCount} item${data.onQuotesCount === 1 ? "" : "s"}`}
          secondary="Reserved or quoted"
          href="/inventory?status=quoted"
        />
        <StatCard
          icon={<Inbox className="h-5 w-5 text-amber-600" />}
          label="Awaiting response"
          primary={`${data.awaitingResponseCount} quote${data.awaitingResponseCount === 1 ? "" : "s"}`}
          secondary="Status: sent"
          href="/quotes?status=sent"
        />
        <StatCard
          icon={<TrendingUp className="h-5 w-5 text-violet-600" />}
          label="Margin this month"
          primary={formatCents(data.marginCentsThisMonth)}
          secondary="On accepted quotes"
          href="/quotes?status=accepted"
        />
      </div>

      <div className="grid gap-6 md:grid-cols-2 mt-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              Stale inventory
            </CardTitle>
            <span className="text-xs text-slate-500">
              Available &gt; 30 days
            </span>
          </CardHeader>
          <CardContent>
            {data.staleItems.length === 0 ? (
              <p className="text-sm text-slate-500">
                Nothing&apos;s been sitting too long. Nice work.
              </p>
            ) : (
              <ul className="divide-y">
                {data.staleItems.map((i) => (
                  <li key={i.id} className="py-2 flex items-center justify-between gap-2">
                    <Link
                      href={`/inventory/${i.id}`}
                      className="min-w-0 flex-1 hover:underline"
                    >
                      <div className="font-medium text-sm truncate">
                        {[i.make, i.model].filter(Boolean).join(" ") || "Unspecified"}
                      </div>
                      <div className="text-xs text-slate-500 truncate">
                        {formatSpecsSummary({
                          cpu: i.cpu,
                          ram_gb: i.ram_gb,
                          storage_gb: i.storage_gb,
                          storage_type: i.storage_type,
                          screen_size: i.screen_size,
                        }) || "—"}
                      </div>
                    </Link>
                    <span className="text-xs text-slate-500 shrink-0">
                      {daysSince(i.received_at) ?? "—"} days
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent quotes</CardTitle>
          </CardHeader>
          <CardContent>
            {data.recentQuotes.length === 0 ? (
              <p className="text-sm text-slate-500">No quotes yet.</p>
            ) : (
              <ul className="divide-y">
                {data.recentQuotes.map((q) => (
                  <li key={q.id} className="py-2 flex items-center justify-between gap-2">
                    <Link
                      href={`/quotes/${q.id}`}
                      className="min-w-0 flex-1 hover:underline"
                    >
                      <div className="font-medium text-sm truncate">
                        {q.quote_number ?? "Draft"}
                      </div>
                      <div className="text-xs text-slate-500 truncate">
                        {q.client?.company_name ?? "—"} · {formatDate(q.created_at)}
                      </div>
                    </Link>
                    <QuoteStatusBadge
                      status={q.status}
                      effectivelyExpired={isQuoteEffectivelyExpired(
                        q.status,
                        q.expires_at,
                      )}
                    />
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({
  icon,
  label,
  primary,
  secondary,
  href,
}: {
  icon: React.ReactNode;
  label: string;
  primary: string;
  secondary: string;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="block transition-shadow hover:shadow-sm rounded-lg"
    >
      <Card>
        <CardContent className="py-5">
          <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-slate-500">
            {icon}
            {label}
          </div>
          <div className="mt-2 text-2xl font-semibold text-slate-900">
            {primary}
          </div>
          <div className="text-xs text-slate-500 mt-1">{secondary}</div>
        </CardContent>
      </Card>
    </Link>
  );
}
