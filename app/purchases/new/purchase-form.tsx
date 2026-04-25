"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  FORM_FACTORS,
  STORAGE_TYPES,
  formFactorLabel,
  storageTypeLabel,
} from "@/lib/utils/status";
import { createPurchase } from "../actions";
import { toDateInputValue } from "@/lib/utils/dates";
import type { SpecTemplate } from "@/lib/db/queries";

export function PurchaseForm({
  template,
  templates,
  pastSources,
}: {
  template: SpecTemplate | null;
  templates: SpecTemplate[];
  pastSources: string[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [active, setActive] = useState<SpecTemplate | null>(template);

  function onTemplateChange(value: string | null) {
    if (!value || value === "__none__") {
      setActive(null);
      return;
    }
    const t = templates.find((x) => x.id === value) ?? null;
    setActive(t);
  }

  function handleSubmit(formData: FormData) {
    startTransition(async () => {
      const res = await createPurchase(null, formData);
      if (res.ok) {
        toast.success("Purchase recorded — now enter serials as items arrive");
        router.push(`/purchases/${res.data!.purchaseId}/receive`);
      } else {
        toast.error(res.error);
      }
    });
  }

  return (
    <form action={handleSubmit} className="grid gap-6 max-w-4xl">
      <Card>
        <CardHeader>
          <CardTitle>Source</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="source_name" className="mb-2 block">
              Source (vendor name)
            </Label>
            <Input
              id="source_name"
              name="source_name"
              required
              list="past-sources"
              defaultValue={""}
              placeholder="e.g. CDW, Newegg, Auction123"
            />
            <datalist id="past-sources">
              {pastSources.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </div>
          <div>
            <Label htmlFor="source_url" className="mb-2 block">
              Source URL (optional)
            </Label>
            <Input
              id="source_url"
              name="source_url"
              type="url"
              placeholder="https://…"
            />
          </div>
          <div>
            <Label htmlFor="purchased_at" className="mb-2 block">
              Purchase date
            </Label>
            <Input
              id="purchased_at"
              name="purchased_at"
              type="date"
              required
              defaultValue={toDateInputValue(new Date())}
            />
          </div>
          <div>
            <Label htmlFor="spec_template_id" className="mb-2 block">
              Prefill from template
            </Label>
            <Select
              name="spec_template_id"
              defaultValue={template?.id ?? undefined}
              onValueChange={onTemplateChange}
            >
              <SelectTrigger id="spec_template_id">
                <SelectValue placeholder="None" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">None</SelectItem>
                {templates.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Specs</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          <Field label="Make" name="make" defaultValue={active?.make ?? ""} key={`make-${active?.id ?? "n"}`} />
          <Field label="Model" name="model" defaultValue={active?.model ?? ""} key={`model-${active?.id ?? "n"}`} />
          <SelectField
            label="Form factor"
            name="form_factor"
            defaultValue={active?.form_factor ?? ""}
            key={`ff-${active?.id ?? "n"}`}
            options={FORM_FACTORS.map((v) => ({ value: v, label: formFactorLabel[v] }))}
          />
          <Field label="CPU" name="cpu" defaultValue={active?.cpu ?? ""} key={`cpu-${active?.id ?? "n"}`} />
          <Field label="RAM (GB)" name="ram_gb" type="number" defaultValue={active?.ram_gb?.toString() ?? ""} key={`ram-${active?.id ?? "n"}`} />
          <Field label="Storage (GB)" name="storage_gb" type="number" defaultValue={active?.storage_gb?.toString() ?? ""} key={`stg-${active?.id ?? "n"}`} />
          <SelectField
            label="Storage type"
            name="storage_type"
            defaultValue={active?.storage_type ?? ""}
            key={`stgt-${active?.id ?? "n"}`}
            options={STORAGE_TYPES.map((v) => ({ value: v, label: storageTypeLabel[v] }))}
          />
          <Field label="Screen (in)" name="screen_size" type="number" step="0.1" defaultValue={active?.screen_size?.toString() ?? ""} key={`sc-${active?.id ?? "n"}`} />
          <Field label="GPU" name="gpu" defaultValue={active?.gpu ?? ""} key={`gpu-${active?.id ?? "n"}`} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Quantity &amp; cost</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-4">
          <Field label="Quantity" name="quantity" type="number" defaultValue="1" required />
          <Field
            label="Unit cost ($)"
            name="unit_cost_dollars"
            type="number"
            step="0.01"
            defaultValue="0"
            required
          />
          <Field
            label="Shipping ($)"
            name="shipping_cost_dollars"
            type="number"
            step="0.01"
            defaultValue="0"
          />
          <Field
            label="Tax ($)"
            name="tax_dollars"
            type="number"
            step="0.01"
            defaultValue="0"
          />
          <div className="md:col-span-4">
            <Label htmlFor="notes" className="mb-2 block">Notes</Label>
            <Textarea id="notes" name="notes" rows={2} />
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.back()}
          disabled={pending}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Record purchase"}
        </Button>
      </div>
    </form>
  );
}

function Field({
  label,
  name,
  defaultValue,
  type = "text",
  step,
  required,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  type?: string;
  step?: string;
  required?: boolean;
}) {
  return (
    <div>
      <Label htmlFor={name} className="mb-2 block">
        {label}
      </Label>
      <Input
        id={name}
        name={name}
        type={type}
        step={step}
        defaultValue={defaultValue}
        required={required}
      />
    </div>
  );
}

function SelectField({
  label,
  name,
  defaultValue,
  options,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  options: { value: string; label: string }[];
}) {
  return (
    <div>
      <Label htmlFor={name} className="mb-2 block">
        {label}
      </Label>
      <Select name={name} defaultValue={defaultValue || undefined}>
        <SelectTrigger id={name}>
          <SelectValue placeholder="None" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="__none__">None</SelectItem>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
