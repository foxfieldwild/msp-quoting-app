"use client";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function QuotesFilterBar({
  currentStatus,
  currentClient,
  statusOptions,
  clientOptions,
}: {
  currentStatus: string;
  currentClient: string;
  statusOptions: { value: string; label: string }[];
  clientOptions: { value: string; label: string }[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();

  function update(name: string, value: string | null) {
    const params = new URLSearchParams(sp.toString());
    if (!value || value === "__all__") params.delete(name);
    else params.set(name, value);
    router.replace(`${pathname}?${params.toString()}`);
  }

  return (
    <div className="flex flex-wrap items-center gap-2 mt-2 border-b pb-4">
      <Select
        value={currentStatus || "__all__"}
        onValueChange={(v) => update("status", v)}
      >
        <SelectTrigger className="w-fit min-w-[140px]">
          <SelectValue placeholder="All statuses" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="__all__">All statuses</SelectItem>
          {statusOptions.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select
        value={currentClient || "__all__"}
        onValueChange={(v) => update("clientId", v)}
      >
        <SelectTrigger className="w-fit min-w-[180px]">
          <SelectValue placeholder="All clients" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="__all__">All clients</SelectItem>
          {clientOptions.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
