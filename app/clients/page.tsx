import Link from "next/link";
import { Users } from "lucide-react";
import { listClients } from "@/lib/db/queries";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { Card, CardContent } from "@/components/ui/card";
import { ClientDialog, ClientRowActions } from "./client-dialog";

export const metadata = { title: "Clients" };
export const dynamic = "force-dynamic";

export default async function ClientsPage() {
  const clients = await listClients();

  return (
    <div>
      <PageHeader
        title="Clients"
        description="End customers equipment is sold and deployed to."
        actions={<ClientDialog />}
      />

      {clients.length === 0 ? (
        <EmptyState
          icon={<Users className="h-10 w-10" />}
          title="No clients yet"
          description="Add a client to start building quotes for them."
        />
      ) : (
        <div className="grid gap-3">
          {clients.map((c) => {
            const addr =
              c.billing_address &&
              typeof c.billing_address === "object" &&
              !Array.isArray(c.billing_address)
                ? (c.billing_address as Record<string, string | null>)
                : null;
            return (
              <Card key={c.id}>
                <CardContent className="py-4 flex items-start justify-between gap-3 flex-wrap">
                  <div className="min-w-0">
                    <Link
                      href={`/clients/${c.id}`}
                      className="font-medium text-slate-900 hover:underline truncate"
                    >
                      {c.company_name}
                    </Link>
                    <div className="mt-1 text-sm text-slate-500 space-y-0.5">
                      {c.contact_name && <div>{c.contact_name}</div>}
                      {(c.contact_email || c.contact_phone) && (
                        <div>
                          {[c.contact_email, c.contact_phone]
                            .filter(Boolean)
                            .join(" · ")}
                        </div>
                      )}
                      {addr?.city && (
                        <div>
                          {[addr.city, addr.state].filter(Boolean).join(", ")}
                        </div>
                      )}
                    </div>
                  </div>
                  <ClientRowActions client={c} />
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
