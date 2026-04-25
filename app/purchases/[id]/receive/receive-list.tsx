"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { InventoryStatusBadge } from "@/components/status-badge";
import { formatSpecsSummary } from "@/lib/utils/status";
import { receiveAllItems } from "../../actions";
import type { InventoryItem } from "@/lib/db/queries";

export function ReceiveList({
  purchaseId,
  items,
}: {
  purchaseId: string;
  items: InventoryItem[];
}) {
  const [serials, setSerials] = useState<Record<string, string>>(
    Object.fromEntries(items.map((i) => [i.id, i.serial_number ?? ""])),
  );
  const [pending, startTransition] = useTransition();

  const orderedCount = items.filter((i) => i.status === "ordered").length;
  const filledSerials = Object.entries(serials).filter(
    ([, v]) => v.trim().length > 0,
  );
  const canReceive = filledSerials.some(
    ([id]) => items.find((i) => i.id === id)?.status === "ordered",
  );

  function handleReceive() {
    const toSubmit: Record<string, string> = {};
    for (const item of items) {
      if (item.status !== "ordered") continue;
      const s = serials[item.id]?.trim();
      if (s) toSubmit[item.id] = s;
    }
    if (Object.keys(toSubmit).length === 0) {
      toast.error("Enter at least one serial number first");
      return;
    }
    startTransition(async () => {
      const res = await receiveAllItems(purchaseId, toSubmit);
      if (res.ok) {
        toast.success(
          `Received ${Object.keys(toSubmit).length} item${
            Object.keys(toSubmit).length === 1 ? "" : "s"
          }`,
        );
      } else {
        toast.error(res.error);
      }
    });
  }

  return (
    <div className="grid gap-4 max-w-4xl">
      <Card>
        <CardContent className="py-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="text-sm text-slate-600">
              <span className="font-medium text-slate-900">{orderedCount}</span> of{" "}
              {items.length} still awaiting receipt
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/inventory"
                className="text-sm text-slate-500 hover:text-slate-900"
              >
                Skip to inventory
              </Link>
              <Button
                onClick={handleReceive}
                disabled={pending || !canReceive}
              >
                {pending ? "Receiving…" : "Mark received"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-2">
        {items.map((item) => (
          <Card key={item.id}>
            <CardContent className="py-3 flex items-center gap-3 flex-wrap">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-medium text-slate-900 truncate">
                    {[item.make, item.model].filter(Boolean).join(" ") || "Unspecified"}
                  </span>
                  <InventoryStatusBadge status={item.status} />
                </div>
                <div className="text-xs text-slate-500 mt-0.5 truncate">
                  {formatSpecsSummary({
                    cpu: item.cpu,
                    ram_gb: item.ram_gb,
                    storage_gb: item.storage_gb,
                    storage_type: item.storage_type,
                    screen_size: item.screen_size,
                  }) || "—"}
                </div>
              </div>
              <div className="w-full sm:w-64 shrink-0">
                <Input
                  aria-label="Serial number"
                  placeholder="Serial number"
                  value={serials[item.id] ?? ""}
                  onChange={(e) =>
                    setSerials((s) => ({ ...s, [item.id]: e.target.value }))
                  }
                  disabled={item.status !== "ordered" || pending}
                />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
