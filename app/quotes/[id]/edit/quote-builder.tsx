"use client";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { Plus, Search, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatCents } from "@/lib/utils/money";
import { formatSpecsSummary } from "@/lib/utils/status";
import { toDateInputValue } from "@/lib/utils/dates";
import { lineTotals } from "@/lib/utils/markup";
import { cn } from "@/lib/utils";
import {
  addLineItem,
  removeLineItem,
  updateLineItem,
  updateQuoteHeader,
} from "../../actions";
import type {
  InventoryItem,
  Quote,
  QuoteLineItem,
} from "@/lib/db/queries";

export function QuoteBuilder({
  quote,
  lines,
  lineItems,
  availableInventory,
}: {
  quote: Quote;
  lines: QuoteLineItem[];
  lineItems: InventoryItem[];
  availableInventory: InventoryItem[];
}) {
  const [pending, startTransition] = useTransition();
  const [search, setSearch] = useState("");

  const itemById = useMemo(
    () => new Map(lineItems.map((i) => [i.id, i])),
    [lineItems],
  );

  // Filter the left pane: hide items already on this draft, hide items
  // not currently available (shouldn't be there anyway), then keyword-filter
  const lineItemIds = new Set(lines.map((l) => l.inventory_item_id));
  const filtered = availableInventory.filter((i) => {
    if (lineItemIds.has(i.id)) return false;
    if (i.status !== "available") return false;
    if (!search.trim()) return true;
    const needle = search.toLowerCase();
    return (
      i.make?.toLowerCase().includes(needle) ||
      i.model?.toLowerCase().includes(needle) ||
      i.serial_number?.toLowerCase().includes(needle) ||
      false
    );
  });

  const taxRate = Number(quote.tax_rate_percent);
  const defaultMarkup = Number(quote.default_markup_percent);

  // Totals
  const totals = useMemo(() => {
    let subtotalCost = 0;
    let markup = 0;
    for (const line of lines) {
      const item = itemById.get(line.inventory_item_id);
      if (!item) continue;
      const cost = Number(item.unit_cost_cents);
      subtotalCost += cost;
      const { markupCents } = lineTotals(
        cost,
        {
          markup_percent: line.markup_percent == null ? null : Number(line.markup_percent),
          markup_flat_cents: line.markup_flat_cents == null ? null : Number(line.markup_flat_cents),
        },
        defaultMarkup,
      );
      markup += markupCents;
    }
    const preTax = subtotalCost + markup;
    const tax = Math.round((preTax * taxRate) / 100);
    const total = preTax + tax;
    const marginPct = preTax > 0 ? (markup / preTax) * 100 : 0;
    return { subtotalCost, markup, preTax, tax, total, marginPct };
  }, [lines, itemById, defaultMarkup, taxRate]);

  function handleAdd(itemId: string) {
    startTransition(async () => {
      const res = await addLineItem(quote.id, itemId);
      if (!res.ok) toast.error(res.error);
    });
  }

  function handleRemove(lineId: string) {
    startTransition(async () => {
      const res = await removeLineItem(lineId);
      if (!res.ok) toast.error(res.error);
    });
  }

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      {/* LEFT: available inventory */}
      <Card className="lg:col-span-4">
        <CardHeader>
          <CardTitle>Available inventory</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="relative mb-3">
            <Search className="h-4 w-4 absolute left-2.5 top-2.5 text-slate-400" />
            <Input
              placeholder="Search…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8"
            />
          </div>
          {filtered.length === 0 ? (
            <p className="text-sm text-slate-500">
              No matching available inventory.
            </p>
          ) : (
            <ul className="space-y-1 max-h-[520px] overflow-y-auto">
              {filtered.map((i) => (
                <li
                  key={i.id}
                  className="flex items-start justify-between gap-2 border rounded-md p-2 hover:bg-slate-50"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-sm text-slate-900 truncate">
                      {[i.make, i.model].filter(Boolean).join(" ") || "Unspecified"}
                    </div>
                    <div className="text-xs text-slate-500 truncate">
                      {formatSpecsSummary({
                        cpu: i.cpu,
                        ram_gb: i.ram_gb,
                        storage_gb: i.storage_gb,
                        storage_type: i.storage_type,
                        screen_size: i.screen_size,
                      }) || "—"}
                      {" · "}
                      <span className="font-mono">
                        {i.serial_number ?? "no serial"}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      cost {formatCents(i.unit_cost_cents)}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleAdd(i.id)}
                    disabled={pending}
                  >
                    <Plus className="h-3 w-3" />
                    Add
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* CENTER: cart / line items */}
      <Card className="lg:col-span-5">
        <CardHeader>
          <CardTitle>Line items</CardTitle>
        </CardHeader>
        <CardContent>
          {lines.length === 0 ? (
            <p className="text-sm text-slate-500">
              Add items from the left to get started.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Item</TableHead>
                    <TableHead className="w-32">Markup %</TableHead>
                    <TableHead className="w-40">or Flat $</TableHead>
                    <TableHead className="text-right">Price</TableHead>
                    <TableHead className="w-10" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {lines.map((line) => {
                    const item = itemById.get(line.inventory_item_id);
                    if (!item) return null;
                    const cost = Number(item.unit_cost_cents);
                    const { priceCents } = lineTotals(
                      cost,
                      {
                        markup_percent: line.markup_percent == null ? null : Number(line.markup_percent),
                        markup_flat_cents: line.markup_flat_cents == null ? null : Number(line.markup_flat_cents),
                      },
                      defaultMarkup,
                    );
                    return (
                      <LineRow
                        key={line.id}
                        line={line}
                        item={item}
                        priceCents={priceCents}
                        onRemove={() => handleRemove(line.id)}
                        pending={pending}
                      />
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* RIGHT: totals + header */}
      <div className="lg:col-span-3 space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Totals</CardTitle>
          </CardHeader>
          <CardContent className="text-sm space-y-1">
            <TotalRow label="Subtotal (cost)" value={formatCents(totals.subtotalCost)} subtle />
            <TotalRow label="Markup" value={formatCents(totals.markup)} />
            <TotalRow label="Pre-tax" value={formatCents(totals.preTax)} />
            <TotalRow
              label={`Tax (${taxRate}%)`}
              value={formatCents(totals.tax)}
            />
            <div className="pt-2 mt-2 border-t">
              <TotalRow label="Grand total" value={formatCents(totals.total)} bold />
            </div>
            <div className="pt-1 text-xs text-slate-500">
              Gross margin: {totals.marginPct.toFixed(1)}%
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quote details</CardTitle>
          </CardHeader>
          <CardContent>
            <QuoteHeaderForm quote={quote} />
          </CardContent>
        </Card>

        <div className="flex flex-col gap-2">
          <Link
            href={`/quotes/${quote.id}`}
            className={cn(buttonVariants({ variant: "default" }), "w-full")}
          >
            Review &amp; send
          </Link>
          <Link
            href="/quotes"
            className={cn(buttonVariants({ variant: "outline" }), "w-full")}
          >
            Back to list
          </Link>
        </div>
      </div>
    </div>
  );
}

function LineRow({
  line,
  item,
  priceCents,
  onRemove,
  pending,
}: {
  line: QuoteLineItem;
  item: InventoryItem;
  priceCents: number;
  onRemove: () => void;
  pending: boolean;
}) {
  const [description, setDescription] = useState(line.display_description);
  const [pct, setPct] = useState<string>(
    line.markup_percent == null ? "" : String(line.markup_percent),
  );
  const [flatDollars, setFlatDollars] = useState<string>(
    line.markup_flat_cents == null
      ? ""
      : (Number(line.markup_flat_cents) / 100).toFixed(2),
  );
  const [saving, startTransition] = useTransition();

  function commit() {
    const form = new FormData();
    form.set("id", line.id);
    form.set("display_description", description);
    form.set("markup_percent", pct);
    form.set("markup_flat_dollars", flatDollars);
    startTransition(async () => {
      const res = await updateLineItem(null, form);
      if (!res.ok) toast.error(res.error);
    });
  }

  return (
    <TableRow>
      <TableCell className="align-top">
        <Input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          onBlur={commit}
          className="mb-1 font-medium"
        />
        <div className="text-xs text-slate-500">
          {formatSpecsSummary({
            cpu: item.cpu,
            ram_gb: item.ram_gb,
            storage_gb: item.storage_gb,
            storage_type: item.storage_type,
            screen_size: item.screen_size,
          }) || "—"}
          {item.serial_number && (
            <>
              {" · "}
              <span className="font-mono">{item.serial_number}</span>
            </>
          )}
          {" · cost "}
          {formatCents(item.unit_cost_cents)}
        </div>
      </TableCell>
      <TableCell className="align-top">
        <Input
          value={pct}
          onChange={(e) => {
            setPct(e.target.value);
            if (e.target.value) setFlatDollars("");
          }}
          onBlur={commit}
          placeholder={"default"}
          type="number"
          step="0.01"
          disabled={!!flatDollars}
        />
      </TableCell>
      <TableCell className="align-top">
        <Input
          value={flatDollars}
          onChange={(e) => {
            setFlatDollars(e.target.value);
            if (e.target.value) setPct("");
          }}
          onBlur={commit}
          placeholder="—"
          type="number"
          step="0.01"
          disabled={!!pct}
        />
      </TableCell>
      <TableCell className="text-right font-mono align-top">
        {formatCents(priceCents)}
      </TableCell>
      <TableCell className="align-top">
        <Button
          variant="ghost"
          size="icon"
          onClick={onRemove}
          disabled={pending || saving}
          aria-label="Remove line"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </TableCell>
    </TableRow>
  );
}

function QuoteHeaderForm({ quote }: { quote: Quote }) {
  const [saving, startTransition] = useTransition();
  const [dirty, setDirty] = useState(false);
  const [markup, setMarkup] = useState(String(quote.default_markup_percent));
  const [tax, setTax] = useState(String(quote.tax_rate_percent));
  const [expires, setExpires] = useState(toDateInputValue(quote.expires_at));
  const [terms, setTerms] = useState(quote.terms_text ?? "");

  function commit() {
    if (!dirty) return;
    const form = new FormData();
    form.set("id", quote.id);
    form.set("default_markup_percent", markup);
    form.set("tax_rate_percent", tax);
    form.set("expires_at", expires);
    form.set("terms_text", terms);
    startTransition(async () => {
      const res = await updateQuoteHeader(null, form);
      if (res.ok) setDirty(false);
      else toast.error(res.error);
    });
  }

  return (
    <div className="space-y-3">
      <div>
        <Label className="mb-1 block text-xs">Default markup %</Label>
        <Input
          type="number"
          step="0.01"
          value={markup}
          onChange={(e) => {
            setMarkup(e.target.value);
            setDirty(true);
          }}
          onBlur={commit}
        />
      </div>
      <div>
        <Label className="mb-1 block text-xs">Tax rate %</Label>
        <Input
          type="number"
          step="0.01"
          value={tax}
          onChange={(e) => {
            setTax(e.target.value);
            setDirty(true);
          }}
          onBlur={commit}
        />
      </div>
      <div>
        <Label className="mb-1 block text-xs">Expires</Label>
        <Input
          type="date"
          value={expires}
          onChange={(e) => {
            setExpires(e.target.value);
            setDirty(true);
          }}
          onBlur={commit}
        />
      </div>
      <div>
        <Label className="mb-1 block text-xs">Terms</Label>
        <Textarea
          rows={3}
          value={terms}
          onChange={(e) => {
            setTerms(e.target.value);
            setDirty(true);
          }}
          onBlur={commit}
        />
      </div>
      {saving && <p className="text-xs text-slate-500">Saving…</p>}
    </div>
  );
}

function TotalRow({
  label,
  value,
  bold,
  subtle,
}: {
  label: string;
  value: string;
  bold?: boolean;
  subtle?: boolean;
}) {
  return (
    <div className="flex items-center justify-between">
      <span
        className={cn(
          subtle ? "text-slate-500" : "text-slate-700",
          bold && "font-medium text-slate-900",
        )}
      >
        {label}
      </span>
      <span
        className={cn(
          "font-mono",
          subtle ? "text-slate-500" : "text-slate-900",
          bold && "font-semibold",
        )}
      >
        {value}
      </span>
    </div>
  );
}
