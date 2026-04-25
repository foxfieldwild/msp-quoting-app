"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { ok, fail, type ActionResult } from "@/lib/utils/action-result";
import { FORM_FACTORS, STORAGE_TYPES } from "@/lib/utils/status";

const templateSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1).max(200),
  cpu: z.string().trim().max(200).optional().nullable(),
  ram_gb: z.coerce.number().int().min(0).max(4096).optional().nullable(),
  storage_gb: z.coerce.number().int().min(0).max(65536).optional().nullable(),
  storage_type: z.enum(STORAGE_TYPES as [string, ...string[]]).optional().nullable(),
  screen_size: z.coerce.number().min(0).max(100).optional().nullable(),
  gpu: z.string().trim().max(200).optional().nullable(),
  form_factor: z.enum(FORM_FACTORS as [string, ...string[]]).optional().nullable(),
  make: z.string().trim().max(200).optional().nullable(),
  model: z.string().trim().max(200).optional().nullable(),
  notes: z.string().trim().max(2000).optional().nullable(),
});

function normalize<T extends Record<string, unknown>>(raw: T): T {
  const out: Record<string, unknown> = { ...raw };
  for (const [k, v] of Object.entries(raw)) {
    if (v === "" || v === undefined || v === "__none__") out[k] = null;
  }
  return out as T;
}

export async function saveSpecTemplate(
  _prev: unknown,
  formData: FormData,
): Promise<ActionResult<{ id: string }>> {
  try {
    const raw = Object.fromEntries(formData.entries());
    const parsed = templateSchema.parse(normalize(raw));
    const sb = createClient();

    if (parsed.id) {
      const { error } = await sb
        .from("spec_templates")
        .update({
          name: parsed.name,
          cpu: parsed.cpu ?? null,
          ram_gb: parsed.ram_gb ?? null,
          storage_gb: parsed.storage_gb ?? null,
          storage_type: (parsed.storage_type ?? null) as never,
          screen_size: parsed.screen_size ?? null,
          gpu: parsed.gpu ?? null,
          form_factor: (parsed.form_factor ?? null) as never,
          make: parsed.make ?? null,
          model: parsed.model ?? null,
          notes: parsed.notes ?? null,
        })
        .eq("id", parsed.id);
      if (error) throw error;
      revalidatePath("/sourcing");
      return ok({ id: parsed.id });
    } else {
      const { data, error } = await sb
        .from("spec_templates")
        .insert({
          name: parsed.name,
          cpu: parsed.cpu ?? null,
          ram_gb: parsed.ram_gb ?? null,
          storage_gb: parsed.storage_gb ?? null,
          storage_type: (parsed.storage_type ?? null) as never,
          screen_size: parsed.screen_size ?? null,
          gpu: parsed.gpu ?? null,
          form_factor: (parsed.form_factor ?? null) as never,
          make: parsed.make ?? null,
          model: parsed.model ?? null,
          notes: parsed.notes ?? null,
        })
        .select("id")
        .single();
      if (error) throw error;
      revalidatePath("/sourcing");
      return ok({ id: data.id });
    }
  } catch (e) {
    return fail(e);
  }
}

export async function deleteSpecTemplate(id: string): Promise<ActionResult> {
  try {
    const sb = createClient();
    const { error } = await sb.from("spec_templates").delete().eq("id", id);
    if (error) throw error;
    revalidatePath("/sourcing");
    return ok();
  } catch (e) {
    return fail(e);
  }
}
