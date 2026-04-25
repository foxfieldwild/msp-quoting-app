import { Boxes } from "lucide-react";
import { listInventory, distinctMakes, listClients } from "@/lib/db/queries";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { InventoryTable } from "./inventory-table";
import { InventoryFiltersBar } from "./filters-bar";
import {
  INVENTORY_STATUSES,
  FORM_FACTORS,
  inventoryStatusLabel,
  formFactorLabel,
} from "@/lib/utils/status";

export const metadata = { title: "Inventory" };
export const dynamic = "force-dynamic";

export default async function InventoryPage({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string;
    make?: string;
    formFactor?: string;
    search?: string;
  }>;
}) {
  const sp = await searchParams;
  const [items, makes, clients] = await Promise.all([
    listInventory(sp),
    distinctMakes(),
    listClients(),
  ]);

  return (
    <div>
      <PageHeader
        title="Inventory"
        description={`${items.length} item${items.length === 1 ? "" : "s"} matching current filters`}
      />

      <InventoryFiltersBar
        currentStatus={sp.status ?? ""}
        currentMake={sp.make ?? ""}
        currentFormFactor={sp.formFactor ?? ""}
        currentSearch={sp.search ?? ""}
        statusOptions={INVENTORY_STATUSES.map((s) => ({
          value: s,
          label: inventoryStatusLabel[s],
        }))}
        makeOptions={makes}
        formFactorOptions={FORM_FACTORS.map((f) => ({
          value: f,
          label: formFactorLabel[f],
        }))}
      />

      {items.length === 0 ? (
        <EmptyState
          icon={<Boxes className="h-10 w-10" />}
          title="No inventory yet"
          description="Record a purchase to start tracking items through the pipeline."
          ctaHref="/purchases/new"
          ctaLabel="Record a purchase"
          className="mt-6"
        />
      ) : (
        <div className="mt-4">
          <InventoryTable items={items} clients={clients} />
        </div>
      )}
    </div>
  );
}
