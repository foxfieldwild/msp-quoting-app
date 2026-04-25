"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { ok, fail, type ActionResult } from "@/lib/utils/action-result";

const clientSchema = z.object({
  id: z.string().uuid().optional(),
  company_name: z.string().trim().min(1).max(200),
  contact_name: z.string().trim().max(200).optional().nullable(),
  contact_email: z.string().trim().max(200).optional().nullable(),
  contact_phone: z.string().trim().max(100).optional().nullable(),
  address_line1: z.string().trim().max(200).optional().nullable(),
  address_city: z.string().trim().max(100).optional().nullable(),
  address_state: z.string().trim().max(100).optional().nullable(),
  address_postal_code: z.string().trim().max(50).optional().nullable(),
  notes: z.string().trim().max(2000).optional().nullable(),
});

function normalize<T extends Record<string, unknown>>(raw: T): T {
  const out: Record<string, unknown> = { ...raw };
  for (const [k, v] of Object.entries(raw)) {
    if (v === "" || v === undefined) out[k] = null;
  }
  return out as T;
}

export async function saveClient(
  _prev: unknown,
  formData: FormData,
): Promise<ActionResult<{ id: string }>> {
  try {
    const raw = Object.fromEntries(formData.entries());
    const parsed = clientSchema.parse(normalize(raw));
    const sb = createClient();

    const billing_address =
      parsed.address_line1 ||
      parsed.address_city ||
      parsed.address_state ||
      parsed.address_postal_code
        ? {
            line1: parsed.address_line1 ?? null,
            city: parsed.address_city ?? null,
            state: parsed.address_state ?? null,
            postal_code: parsed.address_postal_code ?? null,
          }
        : null;

    const payload = {
      company_name: parsed.company_name,
      contact_name: parsed.contact_name ?? null,
      contact_email: parsed.contact_email ?? null,
      contact_phone: parsed.contact_phone ?? null,
      billing_address,
      notes: parsed.notes ?? null,
    };

    if (parsed.id) {
      const { error } = await sb
        .from("clients")
        .update(payload)
        .eq("id", parsed.id);
      if (error) throw error;
      revalidatePath("/clients");
      revalidatePath(`/clients/${parsed.id}`);
      return ok({ id: parsed.id });
    } else {
      const { data, error } = await sb
        .from("clients")
        .insert(payload)
        .select("id")
        .single();
      if (error) throw error;
      revalidatePath("/clients");
      return ok({ id: data.id });
    }
  } catch (e) {
    return fail(e);
  }
}

export async function deleteClient(id: string): Promise<ActionResult> {
  try {
    const sb = createClient();

    // Guard: can't delete a client that has any quotes or deployed inventory
    const [{ count: qCount }, { count: iCount }] = await Promise.all([
      sb
        .from("quotes")
        .select("id", { count: "exact", head: true })
        .eq("client_id", id),
      sb
        .from("inventory_items")
        .select("id", { count: "exact", head: true })
        .eq("client_id", id),
    ]);
    if ((qCount ?? 0) > 0) {
      return fail("Can't delete — client has quotes. Delete or reassign those first.");
    }
    if ((iCount ?? 0) > 0) {
      return fail("Can't delete — client has deployed inventory. Unassign first.");
    }

    const { error } = await sb.from("clients").delete().eq("id", id);
    if (error) throw error;
    revalidatePath("/clients");
    return ok();
  } catch (e) {
    return fail(e);
  }
}
