"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  deleteQuote,
  deployQuoteLineItem,
  markQuoteAccepted,
  markQuoteExpired,
  markQuoteRejected,
  markQuoteSent,
  reopenQuote,
} from "../actions";
import type { Client, InventoryItem, Quote } from "@/lib/db/queries";

export function QuoteActionsBar({
  quote,
  effectivelyExpired,
}: {
  quote: Quote;
  effectivelyExpired: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const run = (
    label: string,
    fn: () => Promise<{ ok: boolean; error?: string }>,
    after?: () => void,
  ) => () => {
    startTransition(async () => {
      const res = await fn();
      if (res.ok) {
        toast.success(label);
        after?.();
      } else {
        toast.error(res.error ?? "Failed");
      }
    });
  };

  const actions: React.ReactNode[] = [];

  if (quote.status === "draft") {
    actions.push(
      <Link
        key="edit"
        href={`/quotes/${quote.id}/edit`}
        className={cn(buttonVariants({ variant: "outline" }))}
      >
        Edit
      </Link>,
      <Button
        key="send"
        onClick={run("Quote sent", () => markQuoteSent(quote.id))}
        disabled={pending}
      >
        Mark sent
      </Button>,
      <Button
        key="delete"
        variant="destructive"
        onClick={() => {
          if (!confirm("Delete this draft?")) return;
          startTransition(async () => {
            const res = await deleteQuote(quote.id);
            if (res.ok) {
              toast.success("Draft deleted");
              router.push("/quotes");
            } else {
              toast.error(res.error);
            }
          });
        }}
        disabled={pending}
      >
        Delete
      </Button>,
    );
  } else if (quote.status === "sent") {
    actions.push(
      <Link
        key="pdf"
        href={`/quotes/${quote.id}/pdf`}
        target="_blank"
        className={cn(buttonVariants({ variant: "outline" }))}
      >
        Download PDF
      </Link>,
      <Button
        key="accept"
        onClick={run("Quote accepted", () => markQuoteAccepted(quote.id))}
        disabled={pending}
      >
        Mark accepted
      </Button>,
      <Button
        key="reject"
        variant="outline"
        onClick={run("Quote rejected", () => markQuoteRejected(quote.id))}
        disabled={pending}
      >
        Mark rejected
      </Button>,
      effectivelyExpired ? (
        <Button
          key="expire"
          variant="outline"
          onClick={run("Quote expired", () => markQuoteExpired(quote.id))}
          disabled={pending}
        >
          Mark expired
        </Button>
      ) : null,
    );
  } else if (quote.status === "accepted") {
    actions.push(
      <Link
        key="pdf"
        href={`/quotes/${quote.id}/pdf`}
        target="_blank"
        className={cn(buttonVariants({ variant: "outline" }))}
      >
        Download PDF
      </Link>,
    );
  } else if (quote.status === "rejected" || quote.status === "expired") {
    actions.push(
      <Link
        key="pdf"
        href={`/quotes/${quote.id}/pdf`}
        target="_blank"
        className={cn(buttonVariants({ variant: "outline" }))}
      >
        Download PDF
      </Link>,
      <Button
        key="reopen"
        onClick={run("Reopened as draft", () => reopenQuote(quote.id))}
        disabled={pending}
      >
        Reopen as draft
      </Button>,
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2 border-b pb-4">
      {actions.filter(Boolean)}
    </div>
  );
}

export function QuoteDeployItem({
  lineId,
  item,
  defaultClientId,
  clients,
}: {
  lineId: string;
  item: InventoryItem;
  defaultClientId: string;
  clients: Client[];
}) {
  const [open, setOpen] = useState(false);
  const [clientId, setClientId] = useState(defaultClientId);
  const [pending, startTransition] = useTransition();

  // Only show deploy button if item is in `sold` status
  if (item.status !== "sold") {
    return (
      <span className="text-xs text-slate-500">
        {item.status === "deployed" ? "Deployed" : item.status}
      </span>
    );
  }

  function onConfirm() {
    startTransition(async () => {
      const res = await deployQuoteLineItem(lineId, clientId);
      if (res.ok) {
        toast.success("Item deployed");
        setOpen(false);
      } else {
        toast.error(res.error);
      }
    });
  }

  return (
    <>
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
        Mark deployed
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Deploy this item</DialogTitle>
          </DialogHeader>
          <div>
            <div className="text-sm text-slate-500 mb-3">
              Defaults to the quote&apos;s client. Change below if deploying to a
              different client.
            </div>
            <Select value={clientId} onValueChange={(v) => setClientId(v ?? "")}>
              <SelectTrigger>
                <SelectValue placeholder="Client" />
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
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={onConfirm} disabled={pending || !clientId}>
              {pending ? "Deploying…" : "Deploy"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
