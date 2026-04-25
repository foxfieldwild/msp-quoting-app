import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/db/types";
import type { InventoryStatus, QuoteStatus } from "@/lib/utils/status";

type SB = SupabaseClient<Database>;

/**
 * Transition an inventory item from an expected status to a new one, and
 * write a matching audit_log entry. This is the only way inventory status
 * should ever change outside of initial insert.
 *
 * Uses a conditional UPDATE (status = expectedFrom) so a stale call aborts
 * rather than silently overwriting. Demo-grade atomicity: audit log insert
 * is a separate query but there are no real concurrent writers.
 *
 * Throws if the current status doesn't match expectedFrom.
 */
export async function transitionInventoryStatus(
  sb: SB,
  itemId: string,
  expectedFrom: InventoryStatus,
  to: InventoryStatus,
  action: string,
  extraUpdates?: Partial<Database["public"]["Tables"]["inventory_items"]["Update"]>,
): Promise<void> {
  const { data, error } = await sb
    .from("inventory_items")
    .update({ status: to, ...(extraUpdates ?? {}) })
    .eq("id", itemId)
    .eq("status", expectedFrom)
    .select("id")
    .maybeSingle();

  if (error) throw error;
  if (!data) {
    throw new Error(
      `inventory item ${itemId} was not in status "${expectedFrom}"`,
    );
  }

  const { error: auditError } = await sb.from("audit_log").insert({
    entity_type: "inventory_item",
    entity_id: itemId,
    from_status: expectedFrom,
    to_status: to,
    action,
  });
  if (auditError) throw auditError;
}

/**
 * Write a quote-level audit log entry. Status transitions on the quote row
 * itself are done inline by the action (they're one-off rather than reused).
 */
export async function logQuoteTransition(
  sb: SB,
  quoteId: string,
  from: QuoteStatus | null,
  to: QuoteStatus | null,
  action: string,
): Promise<void> {
  const { error } = await sb.from("audit_log").insert({
    entity_type: "quote",
    entity_id: quoteId,
    from_status: from,
    to_status: to,
    action,
  });
  if (error) throw error;
}
