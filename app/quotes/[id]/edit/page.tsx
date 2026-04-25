import { notFound, redirect } from "next/navigation";
import {
  getQuoteWithLines,
  listAvailableInventory,
} from "@/lib/db/queries";
import { PageHeader } from "@/components/page-header";
import { QuoteBuilder } from "./quote-builder";

export const metadata = { title: "Edit quote" };
export const dynamic = "force-dynamic";

export default async function EditQuotePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [{ quote, lines, client, items }, availableInventory] =
    await Promise.all([getQuoteWithLines(id), listAvailableInventory()]);
  if (!quote) notFound();
  if (quote.status !== "draft") {
    redirect(`/quotes/${id}`);
  }

  return (
    <div>
      <PageHeader
        title={`Edit ${quote.quote_number ?? "draft"}`}
        description={client ? `For ${client.company_name}` : "—"}
      />
      <QuoteBuilder
        quote={quote}
        lines={lines}
        lineItems={items}
        availableInventory={availableInventory}
      />
    </div>
  );
}
