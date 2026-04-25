import { cn } from "@/lib/utils";
import {
  inventoryStatusBadge,
  inventoryStatusLabel,
  quoteStatusBadge,
  quoteStatusLabel,
  type InventoryStatus,
  type QuoteStatus,
} from "@/lib/utils/status";

export function InventoryStatusBadge({
  status,
  className,
}: {
  status: InventoryStatus;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-full border",
        inventoryStatusBadge[status],
        className,
      )}
    >
      {inventoryStatusLabel[status]}
    </span>
  );
}

export function QuoteStatusBadge({
  status,
  effectivelyExpired,
  className,
}: {
  status: QuoteStatus;
  effectivelyExpired?: boolean;
  className?: string;
}) {
  if (effectivelyExpired) {
    return (
      <span
        className={cn(
          "inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-full border",
          quoteStatusBadge.expired,
          className,
        )}
        title="Past expiration date — click Mark Expired to release items"
      >
        Expired (unmarked)
      </span>
    );
  }
  return (
    <span
      className={cn(
        "inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-full border",
        quoteStatusBadge[status],
        className,
      )}
    >
      {quoteStatusLabel[status]}
    </span>
  );
}
