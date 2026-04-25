"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Plus, Pencil, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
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
import { saveSpecTemplate, deleteSpecTemplate } from "./actions";
import {
  FORM_FACTORS,
  STORAGE_TYPES,
  formFactorLabel,
  storageTypeLabel,
} from "@/lib/utils/status";
import type { SpecTemplate } from "@/lib/db/queries";

type Props = { template?: SpecTemplate; trigger?: React.ReactNode };

export function TemplateDialog({ template, trigger }: Props) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    startTransition(async () => {
      const res = await saveSpecTemplate(null, formData);
      if (res.ok) {
        toast.success(template ? "Template updated" : "Template created");
        setOpen(false);
      } else {
        toast.error(res.error);
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger ? (
        <DialogTrigger render={trigger as React.ReactElement} />
      ) : (
        <DialogTrigger className={cn(buttonVariants({ variant: "default" }))}>
          <Plus className="h-4 w-4" />
          New template
        </DialogTrigger>
      )}
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{template ? "Edit template" : "New spec template"}</DialogTitle>
          <DialogDescription>
            Reusable spec that prefills the purchase form.
          </DialogDescription>
        </DialogHeader>
        <form action={handleSubmit} className="grid gap-4 md:grid-cols-2">
          {template && <input type="hidden" name="id" value={template.id} />}
          <Field
            label="Name"
            name="name"
            defaultValue={template?.name ?? ""}
            required
            className="md:col-span-2"
          />
          <SelectField
            label="Form factor"
            name="form_factor"
            defaultValue={template?.form_factor ?? ""}
            options={FORM_FACTORS.map((v) => ({ value: v, label: formFactorLabel[v] }))}
            allowEmpty
          />
          <Field
            label="Make"
            name="make"
            defaultValue={template?.make ?? ""}
          />
          <Field
            label="Model"
            name="model"
            defaultValue={template?.model ?? ""}
          />
          <Field
            label="CPU"
            name="cpu"
            defaultValue={template?.cpu ?? ""}
          />
          <Field
            label="RAM (GB)"
            name="ram_gb"
            type="number"
            defaultValue={template?.ram_gb?.toString() ?? ""}
          />
          <Field
            label="Storage (GB)"
            name="storage_gb"
            type="number"
            defaultValue={template?.storage_gb?.toString() ?? ""}
          />
          <SelectField
            label="Storage type"
            name="storage_type"
            defaultValue={template?.storage_type ?? ""}
            options={STORAGE_TYPES.map((v) => ({ value: v, label: storageTypeLabel[v] }))}
            allowEmpty
          />
          <Field
            label="Screen size (in)"
            name="screen_size"
            type="number"
            step="0.1"
            defaultValue={template?.screen_size?.toString() ?? ""}
          />
          <Field
            label="GPU"
            name="gpu"
            defaultValue={template?.gpu ?? ""}
          />
          <div className="md:col-span-2">
            <Label htmlFor="notes" className="mb-2 block">Notes</Label>
            <Textarea
              id="notes"
              name="notes"
              rows={2}
              defaultValue={template?.notes ?? ""}
            />
          </div>
          <DialogFooter className="md:col-span-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function TemplateRowActions({ template }: { template: SpecTemplate }) {
  const [pending, startTransition] = useTransition();

  function handleDelete() {
    if (!confirm(`Delete template "${template.name}"?`)) return;
    startTransition(async () => {
      const res = await deleteSpecTemplate(template.id);
      if (res.ok) toast.success("Template deleted");
      else toast.error(res.error);
    });
  }

  return (
    <div className="flex items-center gap-1">
      <TemplateDialog
        template={template}
        trigger={
          <Button variant="ghost" size="icon" aria-label="Edit">
            <Pencil className="h-4 w-4" />
          </Button>
        }
      />
      <Button
        variant="ghost"
        size="icon"
        aria-label="Delete"
        onClick={handleDelete}
        disabled={pending}
      >
        <Trash2 className="h-4 w-4" />
      </Button>
    </div>
  );
}

function Field({
  label,
  name,
  defaultValue,
  type = "text",
  step,
  required,
  className,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  type?: string;
  step?: string;
  required?: boolean;
  className?: string;
}) {
  return (
    <div className={className}>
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
  allowEmpty,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  options: { value: string; label: string }[];
  allowEmpty?: boolean;
}) {
  return (
    <div>
      <Label htmlFor={name} className="mb-2 block">
        {label}
      </Label>
      <Select name={name} defaultValue={defaultValue || undefined}>
        <SelectTrigger id={name}>
          <SelectValue placeholder="Select…" />
        </SelectTrigger>
        <SelectContent>
          {allowEmpty && <SelectItem value="__none__">—</SelectItem>}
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
