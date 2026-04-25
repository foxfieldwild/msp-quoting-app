import Link from "next/link";
import { Package } from "lucide-react";
import { listSpecTemplates } from "@/lib/db/queries";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { Card, CardContent } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import {
  formFactorLabel,
  storageTypeLabel,
  formatSpecsSummary,
} from "@/lib/utils/status";
import { cn } from "@/lib/utils";
import { TemplateDialog, TemplateRowActions } from "./template-dialog";

export const metadata = { title: "Sourcing" };
export const dynamic = "force-dynamic";

export default async function SourcingPage() {
  const templates = await listSpecTemplates();

  return (
    <div>
      <PageHeader
        title="Sourcing"
        description="Reusable spec templates to speed up recording purchases."
        actions={<TemplateDialog />}
      />

      {templates.length === 0 ? (
        <EmptyState
          icon={<Package className="h-10 w-10" />}
          title="No spec templates yet"
          description="Create a template for your most common builds so new purchases take two clicks."
        />
      ) : (
        <div className="grid gap-3">
          {templates.map((t) => (
            <Card key={t.id}>
              <CardContent className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-medium text-slate-900 truncate">
                      {t.name}
                    </h3>
                    {t.form_factor && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                        {formFactorLabel[t.form_factor]}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-sm text-slate-500 truncate">
                    {[t.make, t.model].filter(Boolean).join(" ") || "—"}
                    {" · "}
                    {formatSpecsSummary({
                      cpu: t.cpu,
                      ram_gb: t.ram_gb,
                      storage_gb: t.storage_gb,
                      storage_type: t.storage_type,
                      screen_size: t.screen_size,
                    }) || "—"}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    href={`/purchases/new?template=${t.id}`}
                    className={cn(buttonVariants({ variant: "default", size: "sm" }))}
                  >
                    Record purchase
                  </Link>
                  <TemplateRowActions template={t} />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
