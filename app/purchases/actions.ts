"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ok, fail, type ActionResult } from "@/lib/utils/action-result";
import {
  FORM_FACTORS,
  STORAGE_TYPES,
  type FormFactor,
  type StorageType,
} from "@/lib/utils/status";
import { parseCents } from "@/lib/utils/money";
import { transitionInventoryStatus } from "@/lib/utils/transitions";

const purchaseSchema = z.object({
  spec_template_id: z.string().uuid().optional().nullable(),
  source_name: z.string().trim().min(1).max(200),
  source_url: z.string().trim().max(500).optional().nullable(),
  purchased_at: z.string().trim().min(1),
  quantity: z.coerce.number().int().min(1).max(1000),
  unit_cost_cents: z.coerce.number().int().min(0),
  shipping_cost_cents: z.coerce.number().int().min(0).default(0),
  tax_cents: z.coerce.number().int().min(0).default(0),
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

export async function createPurchase(
  _prev: unknown,
  formData: FormData,
): Promise<ActionResult<{ purchaseId: string }>> {
  try {
    // Convert dollar amounts from the form to cents before zod parses
    const raw = Object.fromEntries(formData.entries()) as Record<string, string>;
    const coerced: Record<string, unknown> = {
      ...raw,
      unit_cost_cents: parseCents(raw.unit_cost_dollars ?? "") ?? 0,
      shipping_cost_cents: parseCents(raw.shipping_cost_dollars ?? "") ?? 0,
      tax_cents: parseCents(raw.tax_dollars ?? "") ?? 0,
    };
    delete coerced.unit_cost_dollars;
    delete coerced.shipping_cost_dollars;
    delete coerced.tax_dollars;

    const parsed = purchaseSchema.parse(normalize(coerced));
    const sb = createClient();

    const { data: purchase, error: pe } = await sb
      .from("purchases")
      .insert({
        source_name: parsed.source_name,
        source_url: parsed.source_url ?? null,
        purchased_at: parsed.purchased_at,
        quantity: parsed.quantity,
        unit_cost_cents: parsed.unit_cost_cents,
        shipping_cost_cents: parsed.shipping_cost_cents,
        tax_cents: parsed.tax_cents,
        notes: parsed.notes ?? null,
      })
      .select("id")
      .single();
    if (pe) throw pe;

    const items = Array.from({ length: parsed.quantity }, () => ({
      purchase_id: purchase.id,
      spec_template_id: parsed.spec_template_id ?? null,
      make: parsed.make ?? null,
      model: parsed.model ?? null,
      cpu: parsed.cpu ?? null,
      ram_gb: parsed.ram_gb ?? null,
      storage_gb: parsed.storage_gb ?? null,
      storage_type: (parsed.storage_type as StorageType | null) ?? null,
      screen_size: parsed.screen_size ?? null,
      gpu: parsed.gpu ?? null,
      form_factor: (parsed.form_factor as FormFactor | null) ?? null,
      status: "ordered" as const,
      unit_cost_cents: parsed.unit_cost_cents,
      notes: parsed.notes ?? null,
    }));
    const { error: ie } = await sb.from("inventory_items").insert(items);
    if (ie) throw ie;

    revalidatePath("/inventory");
    revalidatePath("/");
    return ok({ purchaseId: purchase.id });
  } catch (e) {
    return fail(e);
  }
}

const receiveSchema = z.object({
  item_id: z.string().uuid(),
  serial_number: z.string().trim().min(1).max(200),
});

export async function receiveItem(
  _prev: unknown,
  formData: FormData,
): Promise<ActionResult> {
  try {
    const raw = Object.fromEntries(formData.entries());
    const parsed = receiveSchema.parse(raw);
    const sb = createClient();

    // Update serial + received_at + transition status in one pass.
    // Conditional update in transitionInventoryStatus handles the status check.
    await transitionInventoryStatus(
      sb,
      parsed.item_id,
      "ordered",
      "available",
      "receive",
      {
        serial_number: parsed.serial_number,
        received_at: new Date().toISOString(),
      },
    );

    revalidatePath("/purchases");
    revalidatePath(`/purchases/${_prev as string}/receive`);
    revalidatePath("/inventory");
    return ok();
  } catch (e) {
    return fail(e);
  }
}

export async function receiveAllItems(
  purchaseId: string,
  serialByItemId: Record<string, string>,
): Promise<ActionResult> {
  try {
    const sb = createClient();
    const entries = Object.entries(serialByItemId).filter(
      ([, s]) => s.trim().length > 0,
    );
    if (entries.length === 0) {
      return fail("No items to receive — enter at least one serial number");
    }
    const nowIso = new Date().toISOString();
    for (const [itemId, serial] of entries) {
      await transitionInventoryStatus(
        sb,
        itemId,
        "ordered",
        "available",
        "receive",
        { serial_number: serial.trim(), received_at: nowIso },
      );
    }
    revalidatePath(`/purchases/${purchaseId}/receive`);
    revalidatePath("/inventory");
    return ok();
  } catch (e) {
    return fail(e);
  }
}
