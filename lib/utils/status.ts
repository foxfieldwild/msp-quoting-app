import type { Database } from "@/lib/db/types";

export type InventoryStatus = Database["public"]["Enums"]["inventory_status"];
export type QuoteStatus = Database["public"]["Enums"]["quote_status"];
export type FormFactor = Database["public"]["Enums"]["form_factor"];
export type StorageType = Database["public"]["Enums"]["storage_type"];

export const INVENTORY_STATUSES: InventoryStatus[] = [
  "ordered",
  "available",
  "reserved",
  "quoted",
  "sold",
  "deployed",
  "returned",
];

export const QUOTE_STATUSES: QuoteStatus[] = [
  "draft",
  "sent",
  "accepted",
  "rejected",
  "expired",
];

export const FORM_FACTORS: FormFactor[] = ["laptop", "desktop", "workstation"];

export const STORAGE_TYPES: StorageType[] = ["ssd", "nvme", "hdd"];

/** Display labels for statuses/enums (capitalization, acronyms). */
export const inventoryStatusLabel: Record<InventoryStatus, string> = {
  ordered: "Ordered",
  available: "Available",
  reserved: "Reserved",
  quoted: "Quoted",
  sold: "Sold",
  deployed: "Deployed",
  returned: "Returned",
};

export const quoteStatusLabel: Record<QuoteStatus, string> = {
  draft: "Draft",
  sent: "Sent",
  accepted: "Accepted",
  rejected: "Rejected",
  expired: "Expired",
};

export const formFactorLabel: Record<FormFactor, string> = {
  laptop: "Laptop",
  desktop: "Desktop",
  workstation: "Workstation",
};

export const storageTypeLabel: Record<StorageType, string> = {
  ssd: "SSD",
  nvme: "NVMe",
  hdd: "HDD",
};

/** Tailwind class names for status badges, keyed by status. */
export const inventoryStatusBadge: Record<InventoryStatus, string> = {
  ordered: "bg-slate-100 text-slate-700 border-slate-300",
  available: "bg-emerald-100 text-emerald-800 border-emerald-300",
  reserved: "bg-amber-100 text-amber-800 border-amber-300",
  quoted: "bg-blue-100 text-blue-800 border-blue-300",
  sold: "bg-violet-100 text-violet-800 border-violet-300",
  deployed: "bg-teal-100 text-teal-800 border-teal-300",
  returned: "bg-rose-100 text-rose-800 border-rose-300",
};

export const quoteStatusBadge: Record<QuoteStatus, string> = {
  draft: "bg-slate-100 text-slate-700 border-slate-300",
  sent: "bg-blue-100 text-blue-800 border-blue-300",
  accepted: "bg-emerald-100 text-emerald-800 border-emerald-300",
  rejected: "bg-rose-100 text-rose-800 border-rose-300",
  expired: "bg-amber-100 text-amber-800 border-amber-300",
};

/**
 * A quote counts as "effectively expired" when its status is 'sent' and
 * expires_at is in the past. The DB status stays 'sent' until someone
 * clicks "Mark Expired" — this is only a display concern.
 */
export function isQuoteEffectivelyExpired(
  status: QuoteStatus,
  expiresAt: string | null | undefined,
): boolean {
  if (status !== "sent") return false;
  if (!expiresAt) return false;
  return new Date(expiresAt) < new Date();
}

/** Short one-line spec summary: "i7 / 16GB / 512GB SSD / 14"". */
export function formatSpecsSummary(item: {
  cpu?: string | null;
  ram_gb?: number | null;
  storage_gb?: number | null;
  storage_type?: StorageType | null;
  screen_size?: number | null;
}): string {
  const parts: string[] = [];
  if (item.cpu) {
    // Shorten "Intel Core i7-13700H" to "i7-13700H" for compactness
    const m = item.cpu.match(/i[3579][\w-]*/i);
    parts.push(m ? m[0] : item.cpu);
  }
  if (item.ram_gb) parts.push(`${item.ram_gb}GB`);
  if (item.storage_gb) {
    const type = item.storage_type ? storageTypeLabel[item.storage_type] : "";
    parts.push(`${item.storage_gb}GB${type ? " " + type : ""}`);
  }
  if (item.screen_size) parts.push(`${item.screen_size}"`);
  return parts.join(" / ");
}
