"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createDraftQuote } from "../actions";
import type { Client } from "@/lib/db/queries";

export function NewQuoteForm({
  clients,
  initialItemIds,
}: {
  clients: Client[];
  initialItemIds: string;
}) {
  const router = useRouter();
  const [clientId, setClientId] = useState<string>("");
  const [pending, startTransition] = useTransition();

  function handleStart() {
    if (!clientId) {
      toast.error("Pick a client first");
      return;
    }
    const form = new FormData();
    form.set("client_id", clientId);
    if (initialItemIds) form.set("initial_item_ids", initialItemIds);
    startTransition(async () => {
      const res = await createDraftQuote(null, form);
      if (res.ok && res.data) {
        toast.success("Draft quote created");
        router.push(`/quotes/${res.data.id}/edit`);
      } else if (!res.ok) {
        toast.error(res.error);
      }
    });
  }

  return (
    <Card className="max-w-xl">
      <CardHeader>
        <CardTitle>Start quote</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <Label className="mb-2 block">Client</Label>
          <Select value={clientId} onValueChange={(v) => setClientId(v ?? "")}>
            <SelectTrigger>
              <SelectValue placeholder="Select a client…" />
            </SelectTrigger>
            <SelectContent>
              {clients.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.company_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex justify-end">
          <Button onClick={handleStart} disabled={pending || !clientId}>
            {pending ? "Creating…" : "Start quote"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
