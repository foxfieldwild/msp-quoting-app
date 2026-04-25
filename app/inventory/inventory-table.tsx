"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { InventoryStatusBadge } from "@/components/status-badge";
import { formatSpecsSummary } from "@/lib/utils/status";
import { formatCents } from "@/lib/utils/money";
import { daysSince } from "@/lib/utils/dates";
import { cn } from "@/lib/utils";
import { bulkMarkDeployed } from "./actions";
import type { InventoryItem, Client } from "@/lib/db/queries";

export function InventoryTable({
  items,
  clients,
}: {
  items: InventoryItem[];
  clients: Client[];
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [deployOpen, setDeployOpen] = useState(false);
  const [deployClient, setDeployClient] = useState<string>("");
  const [pending, startTransition] = useTransition();

  const allSelected = items.length > 0 && selected.size === items.length;

  function toggleAll(v: boolean) {
    setSelected(v ? new Set(items.map((i) => i.id)) : new Set());
  }
  function toggleOne(id: string, v: boolean) {
    setSelected((s) => {
      const next = new Set(s);
      if (v) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function startQuote() {
    if (selected.size === 0) return;
    const ids = Array.from(selected).join(",");
    router.push(`/quotes/new?items=${ids}`);
  }

  function handleDeploy() {
    if (!deployClient) {
      toast.error("Pick a client first");
      return;
    }
    const ids = Array.from(selected);
    startTransition(async () => {
      const res = await bulkMarkDeployed(ids, deployClient);
      if (res.ok) {
        toast.success(
          `Deployed ${res.data?.count ?? 0} of ${ids.length} items`,
        );
        setDeployOpen(false);
        setSelected(new Set());
      } else {
        toast.error(res.error);
      }
    });
  }

  const bulkDisabled = selected.size === 0;

  return (
    <div>
      <div className="flex items-center gap-2 mb-3 flex-wrap">
        <span className="text-sm text-slate-500">
          {selected.size} selected
        </span>
        <div className="flex-1" />
        <Button
          variant="outline"
          size="sm"
          disabled={bulkDisabled}
          onClick={startQuote}
        >
          Add to new quote
        </Button>
        <Dialog open={deployOpen} onOpenChange={setDeployOpen}>
          <DialogTrigger
            disabled={bulkDisabled}
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              bulkDisabled && "opacity-50 pointer-events-none",
            )}
          >
            Mark deployed
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Deploy {selected.size} item(s)</DialogTitle>
              <DialogDescription>
                Items must currently be in `sold` status. Pick the client the
                equipment is being delivered to.
              </DialogDescription>
            </DialogHeader>
            <div>
              <Select value={deployClient} onValueChange={(v) => setDeployClient(v ?? "")}>
                <SelectTrigger>
                  <SelectValue placeholder="Select client…" />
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
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setDeployOpen(false)}
              >
                Cancel
              </Button>
              <Button onClick={handleDeploy} disabled={pending || !deployClient}>
                {pending ? "Deploying…" : "Deploy"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        <Link
          href="/purchases/new"
          className={cn(buttonVariants({ variant: "default", size: "sm" }))}
        >
          New purchase
        </Link>
      </div>

      <div className="rounded-md border bg-white overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">
                <Checkbox
                  checked={allSelected}
                  onCheckedChange={(v) => toggleAll(Boolean(v))}
                  aria-label="Select all"
                />
              </TableHead>
              <TableHead>Make / Model</TableHead>
              <TableHead>Specs</TableHead>
              <TableHead>Serial</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Days in stock</TableHead>
              <TableHead className="text-right">Unit cost</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => {
              const days =
                item.received_at != null
                  ? daysSince(item.received_at)
                  : null;
              return (
                <TableRow key={item.id}>
                  <TableCell>
                    <Checkbox
                      checked={selected.has(item.id)}
                      onCheckedChange={(v) => toggleOne(item.id, Boolean(v))}
                      aria-label={`Select item ${item.serial_number ?? item.id}`}
                    />
                  </TableCell>
                  <TableCell>
                    <Link
                      href={`/inventory/${item.id}`}
                      className="hover:underline font-medium text-slate-900"
                    >
                      {[item.make, item.model].filter(Boolean).join(" ") ||
                        "Unspecified"}
                    </Link>
                  </TableCell>
                  <TableCell className="text-sm text-slate-600">
                    {formatSpecsSummary({
                      cpu: item.cpu,
                      ram_gb: item.ram_gb,
                      storage_gb: item.storage_gb,
                      storage_type: item.storage_type,
                      screen_size: item.screen_size,
                    }) || "—"}
                  </TableCell>
                  <TableCell className="font-mono text-xs">
                    {item.serial_number ?? "—"}
                  </TableCell>
                  <TableCell>
                    <InventoryStatusBadge status={item.status} />
                  </TableCell>
                  <TableCell className="text-right text-sm text-slate-600">
                    {days == null ? "—" : days}
                  </TableCell>
                  <TableCell className="text-right font-mono text-sm">
                    {formatCents(item.unit_cost_cents)}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
