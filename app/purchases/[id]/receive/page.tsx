import { notFound } from "next/navigation";
import { getPurchaseWithItems } from "@/lib/db/queries";
import { PageHeader } from "@/components/page-header";
import { ReceiveList } from "./receive-list";
import { formatDate } from "@/lib/utils/dates";
import { formatCents } from "@/lib/utils/money";

export const metadata = { title: "Receive shipment" };
export const dynamic = "force-dynamic";

export default async function ReceivePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { purchase, items } = await getPurchaseWithItems(id);
  if (!purchase) notFound();

  const totalCost =
    purchase.quantity * purchase.unit_cost_cents +
    purchase.shipping_cost_cents +
    purchase.tax_cents;

  return (
    <div>
      <PageHeader
        title="Receive shipment"
        description={`${purchase.source_name} · ordered ${formatDate(purchase.purchased_at)} · ${purchase.quantity} item${purchase.quantity === 1 ? "" : "s"} · total ${formatCents(totalCost)}`}
      />
      <ReceiveList purchaseId={purchase.id} items={items} />
    </div>
  );
}
