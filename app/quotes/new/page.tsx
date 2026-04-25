import { listClients } from "@/lib/db/queries";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { NewQuoteForm } from "./new-quote-form";
import { Users } from "lucide-react";

export const metadata = { title: "New quote" };
export const dynamic = "force-dynamic";

export default async function NewQuotePage({
  searchParams,
}: {
  searchParams: Promise<{ items?: string }>;
}) {
  const { items } = await searchParams;
  const clients = await listClients();

  if (clients.length === 0) {
    return (
      <div>
        <PageHeader
          title="New quote"
          description="Pick a client to start a draft quote."
        />
        <EmptyState
          icon={<Users className="h-10 w-10" />}
          title="No clients yet"
          description="You need to add a client before you can build a quote."
          ctaHref="/clients"
          ctaLabel="Add client"
        />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="New quote"
        description={
          items
            ? `Preloading ${items.split(",").filter(Boolean).length} inventory item(s).`
            : "Pick a client to start a draft quote."
        }
      />
      <NewQuoteForm clients={clients} initialItemIds={items ?? ""} />
    </div>
  );
}
