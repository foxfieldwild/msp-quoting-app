"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { ok, fail, type ActionResult } from "@/lib/utils/action-result";
import {
  FORM_FACTORS,
  INVENTORY_STATUSES,
  STORAGE_TYPES,
  type InventoryStatus,
} from "@/lib/utils/status";
import { transitionInventoryStatus } from "@/lib/utils/transitions";

const updateItemSchema = z.object({
  id: z.string().uuid(),
  serial_number: z.string().trim().max(200).optional().nullable(),
  make: z.string().trim().max(200).optional().nullable(),
  model: z.string().trim().max(200).optional().nullable(),
  cpu: z.string().trim().max(200).optional().nullable(),
  ram_gb: z.coerce.number().int().min(0).max(4096).optional().nullable(),
  storage_gb: z.coerce.number().int().min(0).max(65536).optional().nullable(),
  storage_type: z.enum(STORAGE_TYPES as [string, ...string[]]).optional().nullable(),
  screen_size: z.coerce.number().min(0).max(100).optional().nullable(),
  gpu: z.string().trim().max(200).optional().nullable(),
  form_factor: z.enum(FORM_FACTORS as [string, ...string[]]).optional().nullable(),
  notes: z.string().trim().max(2000).optional().nullable(),
});

function normalize<T extends Record<string, unknown>>(raw: T): T {
  const out: Record<string, unknown> = { ...raw };
  for (const [k, v] of Object.entries(raw)) {
    if (v === "" || v === undefined || v === "__none__") out[k] = null;
  }
  return out as T;
}

export async function updateInventoryItem(
  _prev: unknown,
  formData: FormData,
): Promise<ActionResult> {
  try {
    const raw = Object.fromEntries(formData.entries());
    const parsed = updateItemSchema.parse(normalize(raw));
    const sb = createClient();
    const { error } = await sb
      .from("inventory_items")
      .update({
        serial_number: parsed.serial_number ?? null,
        make: parsed.make ?? null,
        model: parsed.model ?? null,
        cpu: parsed.cpu ?? null,
        ram_gb: parsed.ram_gb ?? null,
        storage_gb: parsed.storage_gb ?? null,
        storage_type: (parsed.storage_type ?? null) as never,
        screen_size: parsed.screen_size ?? null,
        gpu: parsed.gpu ?? null,
        form_factor: (parsed.form_factor ?? null) as never,
        notes: parsed.notes ?? null,
      })
      .eq("id", parsed.id);
    if (error) throw error;
    revalidatePath(`/inventory/${parsed.id}`);
    revalidatePath("/inventory");
    return ok();
  } catch (e) {
    return fail(e);
  }
}

/**
 * Manual status change from the detail page's "Change status" action.
 * Uses the guarded transition helper so nonsense transitions are blocked.
 */
const manualStatusSchema = z.object({
  id: z.string().uuid(),
  from: z.enum(INVENTORY_STATUSES as [string, ...string[]]),
  to: z.enum(INVENTORY_STATUSES as [string, ...string[]]),
  client_id: z.string().uuid().optional().nullable(),
});

export async function changeInventoryStatus(
  _prev: unknown,
  formData: FormData,
): Promise<ActionResult> {
  try {
    const raw = Object.fromEntries(formData.entries());
    const parsed = manualStatusSchema.parse(normalize(raw));
    const sb = createClient();

    // Enforce spec rules for a couple of transitions:
    //   deploying requires a client; returning clears client
    const extras: Record<string, unknown> = {};
    if (parsed.to === "deployed") {
      if (!parsed.client_id) {
        return fail("Select a client to deploy to");
      }
      extras.client_id = parsed.client_id;
    }
    if (parsed.to === "returned") {
      extras.client_id = null;
    }

    await transitionInventoryStatus(
      sb,
      parsed.id,
      parsed.from as InventoryStatus,
      parsed.to as InventoryStatus,
      "manual_status",
      extras,
    );

    revalidatePath(`/inventory/${parsed.id}`);
    revalidatePath("/inventory");
    return ok();
  } catch (e) {
    return fail(e);
  }
}

/**
 * Bulk "Mark Deployed" from the inventory list. Accepts a list of item ids
 * that must currently be in `sold` status, and a client_id to assign.
 */
export async function bulkMarkDeployed(
  itemIds: string[],
  clientId: string,
): Promise<ActionResult<{ count: number }>> {
  try {
    if (itemIds.length === 0) return fail("No items selected");
    if (!clientId) return fail("Pick a client");
    const sb = createClient();
    let count = 0;
    for (const id of itemIds) {
      try {
        await transitionInventoryStatus(sb, id, "sold", "deployed", "mark_deployed", {
          client_id: clientId,
        });
        count++;
      } catch {
        // Skip items that weren't in sold status — surface in toast
      }
    }
    revalidatePath("/inventory");
    return ok({ count });
  } catch (e) {
    return fail(e);
  }
}
