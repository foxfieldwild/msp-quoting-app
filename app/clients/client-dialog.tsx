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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { saveClient, deleteClient } from "./actions";
import type { Client } from "@/lib/db/queries";

export function ClientDialog({
  client,
  trigger,
}: {
  client?: Client;
  trigger?: React.ReactElement;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  const addr =
    client?.billing_address &&
    typeof client.billing_address === "object" &&
    !Array.isArray(client.billing_address)
      ? (client.billing_address as Record<string, string | null>)
      : {};

  function handleSubmit(formData: FormData) {
    startTransition(async () => {
      const res = await saveClient(null, formData);
      if (res.ok) {
        toast.success(client ? "Client updated" : "Client added");
        setOpen(false);
      } else {
        toast.error(res.error);
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger ? (
        <DialogTrigger render={trigger} />
      ) : (
        <DialogTrigger className={cn(buttonVariants({ variant: "default" }))}>
          <Plus className="h-4 w-4" />
          New client
        </DialogTrigger>
      )}
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{client ? "Edit client" : "New client"}</DialogTitle>
          <DialogDescription>
            Billing info used on quote PDFs.
          </DialogDescription>
        </DialogHeader>
        <form action={handleSubmit} className="grid gap-4 md:grid-cols-2">
          {client && <input type="hidden" name="id" value={client.id} />}
          <Field
            label="Company name"
            name="company_name"
            defaultValue={client?.company_name ?? ""}
            required
            className="md:col-span-2"
          />
          <Field
            label="Contact name"
            name="contact_name"
            defaultValue={client?.contact_name ?? ""}
          />
          <Field
            label="Contact email"
            name="contact_email"
            type="email"
            defaultValue={client?.contact_email ?? ""}
          />
          <Field
            label="Contact phone"
            name="contact_phone"
            defaultValue={client?.contact_phone ?? ""}
          />
          <Field
            label="Address line"
            name="address_line1"
            defaultValue={addr.line1 ?? ""}
          />
          <Field label="City" name="address_city" defaultValue={addr.city ?? ""} />
          <Field label="State" name="address_state" defaultValue={addr.state ?? ""} />
          <Field
            label="Postal code"
            name="address_postal_code"
            defaultValue={addr.postal_code ?? ""}
          />
          <div className="md:col-span-2">
            <Label htmlFor="notes" className="mb-2 block">Notes</Label>
            <Textarea
              id="notes"
              name="notes"
              rows={2}
              defaultValue={client?.notes ?? ""}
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

export function ClientRowActions({ client }: { client: Client }) {
  const [pending, startTransition] = useTransition();

  function handleDelete() {
    if (!confirm(`Delete client "${client.company_name}"?`)) return;
    startTransition(async () => {
      const res = await deleteClient(client.id);
      if (res.ok) toast.success("Client deleted");
      else toast.error(res.error);
    });
  }

  return (
    <div className="flex items-center gap-1 shrink-0">
      <ClientDialog
        client={client}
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
  required,
  className,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  type?: string;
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
        defaultValue={defaultValue}
        required={required}
      />
    </div>
  );
}
