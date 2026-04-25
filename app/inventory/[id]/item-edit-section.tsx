"use client";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  FORM_FACTORS,
  INVENTORY_STATUSES,
  STORAGE_TYPES,
  formFactorLabel,
  inventoryStatusLabel,
  storageTypeLabel,
  type InventoryStatus,
} from "@/lib/utils/status";
import { updateInventoryItem, changeInventoryStatus } from "../actions";
import type { Client, InventoryItem } from "@/lib/db/queries";

export function ItemEditSection({
  item,
  clients,
}: {
  item: InventoryItem;
  clients: Client[];
}) {
  const [pending, startTransition] = useTransition();
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [targetStatus, setTargetStatus] = useState<InventoryStatus | "">("");
  const [deployClient, setDeployClient] = useState<string>(item.client_id ?? "");

  function handleUpdate(formData: FormData) {
    formData.set("id", item.id);
    startTransition(async () => {
      const res = await updateInventoryItem(null, formData);
      if (res.ok) toast.success("Item updated");
      else toast.error(res.error);
    });
  }

  function handleStatusChange() {
    if (!targetStatus) return;
    const form = new FormData();
    form.set("id", item.id);
    form.set("from", item.status);
    form.set("to", targetStatus);
    if (targetStatus === "deployed") form.set("client_id", deployClient);
    startTransition(async () => {
      const res = await changeInventoryStatus(null, form);
      if (res.ok) {
        toast.success(`Status changed to ${inventoryStatusLabel[targetStatus]}`);
        setStatusDialogOpen(false);
        setTargetStatus("");
      } else {
        toast.error(res.error);
      }
    });
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Edit</span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setStatusDialogOpen(true)}
            >
              Change status
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form action={handleUpdate} className="grid gap-4 sm:grid-cols-2">
            <Field label="Serial number" name="serial_number" defaultValue={item.serial_number ?? ""} />
            <Field label="Make" name="make" defaultValue={item.make ?? ""} />
            <Field label="Model" name="model" defaultValue={item.model ?? ""} />
            <SelectField
              label="Form factor"
              name="form_factor"
              defaultValue={item.form_factor ?? ""}
              options={FORM_FACTORS.map((v) => ({ value: v, label: formFactorLabel[v] }))}
            />
            <Field label="CPU" name="cpu" defaultValue={item.cpu ?? ""} />
            <Field label="RAM (GB)" name="ram_gb" type="number" defaultValue={item.ram_gb?.toString() ?? ""} />
            <Field label="Storage (GB)" name="storage_gb" type="number" defaultValue={item.storage_gb?.toString() ?? ""} />
            <SelectField
              label="Storage type"
              name="storage_type"
              defaultValue={item.storage_type ?? ""}
              options={STORAGE_TYPES.map((v) => ({ value: v, label: storageTypeLabel[v] }))}
            />
            <Field label="Screen (in)" name="screen_size" type="number" step="0.1" defaultValue={item.screen_size?.toString() ?? ""} />
            <Field label="GPU" name="gpu" defaultValue={item.gpu ?? ""} />
            <div className="sm:col-span-2">
              <Label htmlFor="notes" className="mb-2 block">Notes</Label>
              <Textarea id="notes" name="notes" rows={2} defaultValue={item.notes ?? ""} />
            </div>
            <div className="sm:col-span-2 flex justify-end">
              <Button type="submit" disabled={pending}>
                {pending ? "Saving…" : "Save changes"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Dialog open={statusDialogOpen} onOpenChange={setStatusDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change status</DialogTitle>
            <DialogDescription>
              Current status: <strong>{inventoryStatusLabel[item.status]}</strong>
              . Most transitions should happen automatically via quote actions —
              use this for corrections or manual moves.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            <div>
              <Label className="mb-2 block">New status</Label>
              <Select
                value={targetStatus}
                onValueChange={(v) => setTargetStatus((v as InventoryStatus) || "")}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select…" />
                </SelectTrigger>
                <SelectContent>
                  {INVENTORY_STATUSES.filter((s) => s !== item.status).map((s) => (
                    <SelectItem key={s} value={s}>
                      {inventoryStatusLabel[s]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {targetStatus === "deployed" && (
              <div>
                <Label className="mb-2 block">Deploy to client</Label>
                <Select value={deployClient} onValueChange={(v) => setDeployClient(v ?? "")}>
                  <SelectTrigger>
                    <SelectValue placeholder="Pick client…" />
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
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setStatusDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleStatusChange}
              disabled={
                pending ||
                !targetStatus ||
                (targetStatus === "deployed" && !deployClient)
              }
            >
              {pending ? "Changing…" : "Change status"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function Field({
  label,
  name,
  defaultValue,
  type = "text",
  step,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  type?: string;
  step?: string;
}) {
  return (
    <div>
      <Label htmlFor={name} className="mb-2 block">
        {label}
      </Label>
      <Input id={name} name={name} type={type} step={step} defaultValue={defaultValue} />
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
