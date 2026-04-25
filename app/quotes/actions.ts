"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { ok, fail, type ActionResult } from "@/lib/utils/action-result";
import {
  transitionInventoryStatus,
  logQuoteTransition,
} from "@/lib/utils/transitions";
import { getSettings } from "@/lib/db/queries";
import type { InventoryStatus } from "@/lib/utils/status";

// =====================================================================
// Create draft
// =====================================================================
const createQuoteSchema = z.object({
  client_id: z.string().uuid(),
  initial_item_ids: z.string().optional().nullable(),
});

export async function createDraftQuote(
  _prev: unknown,
  formData: FormData,
): Promise<ActionResult<{ id: string }>> {
  try {
    const raw = Object.fromEntries(formData.entries());
    const parsed = createQuoteSchema.parse(raw);
    const sb = createClient();
    const settings = await getSettings();

    const expires = new Date();
    expires.setDate(expires.getDate() + settings.default_quote_expiration_days);

    const { data: quote, error: qe } = await sb
      .from("quotes")
      .insert({
        client_id: parsed.client_id,
        status: "draft",
        default_markup_percent: settings.default_markup_percent,
        tax_rate_percent: settings.default_tax_rate_percent,
        expires_at: expires.toISOString().slice(0, 10),
        terms_text: settings.default_quote_terms,
      })
      .select("id")
      .single();
    if (qe) throw qe;

    await logQuoteTransition(sb, quote.id, null, "draft", "quote_created");

    // Optionally attach initial items from the inventory bulk action
    if (parsed.initial_item_ids) {
      const ids = parsed.initial_item_ids.split(",").filter(Boolean);
      for (let i = 0; i < ids.length; i++) {
        const itemId = ids[i];
        const { data: item } = await sb
          .from("inventory_items")
          .select("make, model, cpu, ram_gb, storage_gb, storage_type, screen_size, status")
          .eq("id", itemId)
          .maybeSingle();
        if (!item) continue;
        if (item.status !== "available") continue;

        const desc =
          [item.make, item.model].filter(Boolean).join(" ") ||
          "Inventory item";

        await sb.from("quote_line_items").insert({
          quote_id: quote.id,
          inventory_item_id: itemId,
          display_description: desc,
          sort_order: i,
        });
        await transitionInventoryStatus(
          sb,
          itemId,
          "available",
          "reserved",
          "added_to_quote",
        );
      }
    }

    revalidatePath("/quotes");
    revalidatePath("/inventory");
    return ok({ id: quote.id });
  } catch (e) {
    return fail(e);
  }
}

// =====================================================================
// Edit quote header (auto-save on blur)
// =====================================================================
const quoteHeaderSchema = z.object({
  id: z.string().uuid(),
  default_markup_percent: z.coerce.number().min(0).max(1000),
  tax_rate_percent: z.coerce.number().min(0).max(100),
  expires_at: z.string().trim().min(1),
  terms_text: z.string().trim().max(10000),
});

export async function updateQuoteHeader(
  _prev: unknown,
  formData: FormData,
): Promise<ActionResult> {
  try {
    const raw = Object.fromEntries(formData.entries());
    const parsed = quoteHeaderSchema.parse(raw);
    const sb = createClient();
    const { data: current, error: cerr } = await sb
      .from("quotes")
      .select("status")
      .eq("id", parsed.id)
      .maybeSingle();
    if (cerr) throw cerr;
    if (!current) return fail("Quote not found");
    if (current.status !== "draft") {
      return fail("Only draft quotes are editable");
    }
    const { error } = await sb
      .from("quotes")
      .update({
        default_markup_percent: parsed.default_markup_percent,
        tax_rate_percent: parsed.tax_rate_percent,
        expires_at: parsed.expires_at,
        terms_text: parsed.terms_text,
      })
      .eq("id", parsed.id);
    if (error) throw error;
    revalidatePath(`/quotes/${parsed.id}`);
    revalidatePath(`/quotes/${parsed.id}/edit`);
    return ok();
  } catch (e) {
    return fail(e);
  }
}

// =====================================================================
// Line items — add / remove / update
// =====================================================================
export async function addLineItem(
  quoteId: string,
  inventoryItemId: string,
): Promise<ActionResult> {
  try {
    const sb = createClient();
    const { data: quote, error: qe } = await sb
      .from("quotes")
      .select("status")
      .eq("id", quoteId)
      .maybeSingle();
    if (qe) throw qe;
    if (!quote) return fail("Quote not found");
    if (quote.status !== "draft") {
      return fail("Can only add items to a draft quote");
    }

    const { data: item, error: ie } = await sb
      .from("inventory_items")
      .select("*")
      .eq("id", inventoryItemId)
      .maybeSingle();
    if (ie) throw ie;
    if (!item) return fail("Inventory item not found");
    if (item.status !== "available") {
      return fail(`Item is ${item.status}, not available`);
    }

    const { count } = await sb
      .from("quote_line_items")
      .select("id", { count: "exact", head: true })
      .eq("quote_id", quoteId);

    const desc =
      [item.make, item.model].filter(Boolean).join(" ") || "Inventory item";

    const { error: le } = await sb.from("quote_line_items").insert({
      quote_id: quoteId,
      inventory_item_id: inventoryItemId,
      display_description: desc,
      sort_order: count ?? 0,
    });
    if (le) throw le;

    await transitionInventoryStatus(
      sb,
      inventoryItemId,
      "available",
      "reserved",
      "added_to_quote",
    );

    revalidatePath(`/quotes/${quoteId}/edit`);
    revalidatePath(`/quotes/${quoteId}`);
    revalidatePath("/inventory");
    return ok();
  } catch (e) {
    return fail(e);
  }
}

export async function removeLineItem(lineId: string): Promise<ActionResult> {
  try {
    const sb = createClient();
    const { data: line, error: le } = await sb
      .from("quote_line_items")
      .select("id, quote_id, inventory_item_id")
      .eq("id", lineId)
      .maybeSingle();
    if (le) throw le;
    if (!line) return fail("Line item not found");

    const { data: quote, error: qe } = await sb
      .from("quotes")
      .select("status")
      .eq("id", line.quote_id)
      .maybeSingle();
    if (qe) throw qe;
    if (!quote) return fail("Quote not found");
    if (quote.status !== "draft") {
      return fail("Can only remove items from a draft quote");
    }

    const { error: de } = await sb
      .from("quote_line_items")
      .delete()
      .eq("id", lineId);
    if (de) throw de;

    // Try to release the inventory item; if it wasn't reserved (shouldn't happen) just log
    try {
      await transitionInventoryStatus(
        sb,
        line.inventory_item_id,
        "reserved",
        "available",
        "removed_from_quote",
      );
    } catch {
      /* item not in reserved — already moved somehow; no-op */
    }

    revalidatePath(`/quotes/${line.quote_id}/edit`);
    revalidatePath(`/quotes/${line.quote_id}`);
    revalidatePath("/inventory");
    return ok();
  } catch (e) {
    return fail(e);
  }
}

const lineUpdateSchema = z.object({
  id: z.string().uuid(),
  display_description: z.string().trim().min(1).max(500),
  markup_percent: z
    .union([z.coerce.number().min(0).max(1000), z.literal("")])
    .optional()
    .nullable(),
  markup_flat_cents: z
    .union([z.coerce.number().int().min(0), z.literal("")])
    .optional()
    .nullable(),
});

export async function updateLineItem(
  _prev: unknown,
  formData: FormData,
): Promise<ActionResult> {
  try {
    const raw = Object.fromEntries(formData.entries());
    // Dollar-to-cents conversion for flat markup
    if (raw.markup_flat_dollars) {
      const dollars = Number(raw.markup_flat_dollars);
      raw.markup_flat_cents = (
        Number.isFinite(dollars) ? Math.round(dollars * 100) : ""
      ) as string;
    }
    delete raw.markup_flat_dollars;
    const parsed = lineUpdateSchema.parse(raw);
    const sb = createClient();

    const { data: line, error: le } = await sb
      .from("quote_line_items")
      .select("quote_id")
      .eq("id", parsed.id)
      .maybeSingle();
    if (le) throw le;
    if (!line) return fail("Line item not found");

    const { data: quote, error: qe } = await sb
      .from("quotes")
      .select("status")
      .eq("id", line.quote_id)
      .maybeSingle();
    if (qe) throw qe;
    if (!quote) return fail("Quote not found");
    if (quote.status !== "draft") {
      return fail("Can only edit items on a draft quote");
    }

    const mp = parsed.markup_percent;
    const mf = parsed.markup_flat_cents;
    const mpVal = mp === "" || mp == null ? null : Number(mp);
    const mfVal = mf === "" || mf == null ? null : Number(mf);

    const { error } = await sb
      .from("quote_line_items")
      .update({
        display_description: parsed.display_description,
        markup_percent: mpVal,
        markup_flat_cents: mfVal,
      })
      .eq("id", parsed.id);
    if (error) throw error;
    revalidatePath(`/quotes/${line.quote_id}/edit`);
    revalidatePath(`/quotes/${line.quote_id}`);
    return ok();
  } catch (e) {
    return fail(e);
  }
}

// =====================================================================
// Status transitions
// =====================================================================
async function getQuoteOrThrow(sb: ReturnType<typeof createClient>, id: string) {
  const { data, error } = await sb
    .from("quotes")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error("Quote not found");
  return data;
}

async function getLineItemIds(sb: ReturnType<typeof createClient>, quoteId: string) {
  const { data, error } = await sb
    .from("quote_line_items")
    .select("inventory_item_id")
    .eq("quote_id", quoteId);
  if (error) throw error;
  return (data ?? []).map((l) => l.inventory_item_id);
}

export async function markQuoteSent(quoteId: string): Promise<ActionResult<{ pdfPath: string }>> {
  try {
    const sb = createClient();
    const q = await getQuoteOrThrow(sb, quoteId);
    if (q.status !== "draft") return fail("Only drafts can be marked sent");

    const itemIds = await getLineItemIds(sb, quoteId);
    if (itemIds.length === 0) {
      return fail("Quote has no line items");
    }

    // Render + upload the PDF. Lazy-import to keep the action boundary clean.
    const { renderQuotePdf } = await import("@/lib/pdf/render");
    const buf = await renderQuotePdf(quoteId);
    const pdfPath = `${quoteId}.pdf`;
    const up = await sb.storage
      .from("quote-pdfs")
      .upload(pdfPath, buf, { contentType: "application/pdf", upsert: true });
    if (up.error) throw up.error;

    const nowIso = new Date().toISOString();
    const { error } = await sb
      .from("quotes")
      .update({
        status: "sent",
        sent_at: nowIso,
        pdf_storage_path: pdfPath,
      })
      .eq("id", quoteId)
      .eq("status", "draft");
    if (error) throw error;

    for (const itemId of itemIds) {
      await transitionInventoryStatus(
        sb,
        itemId,
        "reserved",
        "quoted",
        "quote_sent",
      );
    }
    await logQuoteTransition(sb, quoteId, "draft", "sent", "quote_sent");

    revalidatePath(`/quotes/${quoteId}`);
    revalidatePath("/quotes");
    revalidatePath("/inventory");
    return ok({ pdfPath });
  } catch (e) {
    return fail(e);
  }
}

export async function markQuoteAccepted(quoteId: string): Promise<ActionResult> {
  try {
    const sb = createClient();
    const q = await getQuoteOrThrow(sb, quoteId);
    if (q.status !== "sent") return fail("Only sent quotes can be accepted");

    const itemIds = await getLineItemIds(sb, quoteId);
    const { error } = await sb
      .from("quotes")
      .update({ status: "accepted", accepted_at: new Date().toISOString() })
      .eq("id", quoteId)
      .eq("status", "sent");
    if (error) throw error;
    for (const itemId of itemIds) {
      await transitionInventoryStatus(sb, itemId, "quoted", "sold", "quote_accepted");
    }
    await logQuoteTransition(sb, quoteId, "sent", "accepted", "quote_accepted");

    revalidatePath(`/quotes/${quoteId}`);
    revalidatePath("/quotes");
    revalidatePath("/inventory");
    return ok();
  } catch (e) {
    return fail(e);
  }
}

async function releaseItemsAndUpdate(
  sb: ReturnType<typeof createClient>,
  quoteId: string,
  to: "rejected" | "expired",
  action: string,
) {
  const q = await getQuoteOrThrow(sb, quoteId);
  if (q.status !== "sent") {
    throw new Error(`Only sent quotes can be marked ${to}`);
  }
  const itemIds = await getLineItemIds(sb, quoteId);
  const now = new Date().toISOString();
  const patch: { status: "rejected" | "expired"; rejected_at?: string } = {
    status: to,
  };
  if (to === "rejected") patch.rejected_at = now;
  const { error } = await sb
    .from("quotes")
    .update(patch)
    .eq("id", quoteId)
    .eq("status", "sent");
  if (error) throw error;
  for (const itemId of itemIds) {
    await transitionInventoryStatus(sb, itemId, "quoted", "available", action);
  }
  await logQuoteTransition(sb, quoteId, "sent", to, action);
}

export async function markQuoteRejected(quoteId: string): Promise<ActionResult> {
  try {
    const sb = createClient();
    await releaseItemsAndUpdate(sb, quoteId, "rejected", "quote_rejected");
    revalidatePath(`/quotes/${quoteId}`);
    revalidatePath("/quotes");
    revalidatePath("/inventory");
    return ok();
  } catch (e) {
    return fail(e);
  }
}

export async function markQuoteExpired(quoteId: string): Promise<ActionResult> {
  try {
    const sb = createClient();
    await releaseItemsAndUpdate(sb, quoteId, "expired", "quote_expired");
    revalidatePath(`/quotes/${quoteId}`);
    revalidatePath("/quotes");
    revalidatePath("/inventory");
    return ok();
  } catch (e) {
    return fail(e);
  }
}

export async function reopenQuote(quoteId: string): Promise<ActionResult> {
  try {
    const sb = createClient();
    const q = await getQuoteOrThrow(sb, quoteId);
    if (q.status !== "rejected" && q.status !== "expired") {
      return fail("Only rejected or expired quotes can be reopened");
    }
    const itemIds = await getLineItemIds(sb, quoteId);

    // Try to reserve each item again. If any item is now unavailable, skip it
    // and remove its line from the draft — the user can add a replacement.
    const { error } = await sb
      .from("quotes")
      .update({ status: "draft", rejected_at: null })
      .eq("id", quoteId)
      .in("status", ["rejected", "expired"]);
    if (error) throw error;

    for (const itemId of itemIds) {
      try {
        await transitionInventoryStatus(
          sb,
          itemId,
          "available",
          "reserved",
          "quote_reopened",
        );
      } catch {
        // Can't re-reserve — drop the line
        await sb
          .from("quote_line_items")
          .delete()
          .eq("quote_id", quoteId)
          .eq("inventory_item_id", itemId);
      }
    }
    await logQuoteTransition(sb, quoteId, q.status, "draft", "quote_reopened");

    revalidatePath(`/quotes/${quoteId}`);
    revalidatePath(`/quotes/${quoteId}/edit`);
    revalidatePath("/quotes");
    revalidatePath("/inventory");
    return ok();
  } catch (e) {
    return fail(e);
  }
}

export async function deleteQuote(quoteId: string): Promise<ActionResult> {
  try {
    const sb = createClient();
    const q = await getQuoteOrThrow(sb, quoteId);
    if (q.status !== "draft") {
      return fail("Only drafts can be deleted");
    }
    const itemIds = await getLineItemIds(sb, quoteId);
    const { error } = await sb.from("quotes").delete().eq("id", quoteId);
    if (error) throw error;
    // Release each reserved inventory item
    for (const itemId of itemIds) {
      try {
        await transitionInventoryStatus(
          sb,
          itemId,
          "reserved",
          "available",
          "quote_deleted",
        );
      } catch {
        /* item no longer reserved; no-op */
      }
    }
    revalidatePath("/quotes");
    revalidatePath("/inventory");
    return ok();
  } catch (e) {
    return fail(e);
  }
}

/**
 * Deploy a specific sold line item on an accepted quote to a client.
 * Defaults to the quote's client_id if `clientId` not provided.
 */
export async function deployQuoteLineItem(
  lineItemId: string,
  clientIdOverride?: string,
): Promise<ActionResult> {
  try {
    const sb = createClient();
    const { data: line } = await sb
      .from("quote_line_items")
      .select("quote_id, inventory_item_id")
      .eq("id", lineItemId)
      .maybeSingle();
    if (!line) return fail("Line not found");
    const { data: quote } = await sb
      .from("quotes")
      .select("status, client_id")
      .eq("id", line.quote_id)
      .maybeSingle();
    if (!quote) return fail("Quote not found");
    if (quote.status !== "accepted") {
      return fail("Only accepted quotes can have items deployed");
    }
    const clientId = clientIdOverride || quote.client_id;

    await transitionInventoryStatus(
      sb,
      line.inventory_item_id,
      "sold",
      "deployed",
      "mark_deployed",
      { client_id: clientId },
    );
    revalidatePath(`/quotes/${line.quote_id}`);
    revalidatePath(`/inventory/${line.inventory_item_id}`);
    revalidatePath("/inventory");
    return ok();
  } catch (e) {
    return fail(e);
  }
}
