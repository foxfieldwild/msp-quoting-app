import { redirect } from "next/navigation";
import {
  getSpecTemplate,
  listSpecTemplates,
  listPastSourceNames,
} from "@/lib/db/queries";
import { PageHeader } from "@/components/page-header";
import { PurchaseForm } from "./purchase-form";

export const metadata = { title: "Record purchase" };
export const dynamic = "force-dynamic";

export default async function NewPurchasePage({
  searchParams,
}: {
  searchParams: Promise<{ template?: string }>;
}) {
  const { template: templateId } = await searchParams;
  const [template, templates, pastSources] = await Promise.all([
    templateId ? getSpecTemplate(templateId) : Promise.resolve(null),
    listSpecTemplates(),
    listPastSourceNames(),
  ]);

  return (
    <div>
      <PageHeader
        title="Record purchase"
        description="Log a batch order. Inventory items are created in 'ordered' status; mark received when they arrive."
      />
      <PurchaseForm
        template={template}
        templates={templates}
        pastSources={pastSources}
      />
    </div>
  );
}
