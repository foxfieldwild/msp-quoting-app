"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { ok, fail, type ActionResult } from "@/lib/utils/action-result";

const settingsSchema = z.object({
  company_name: z.string().trim().max(200),
  company_address: z.string().trim().max(500),
  company_phone: z.string().trim().max(100),
  company_email: z.string().trim().max(200),
  logo_storage_path: z.string().trim().max(500).nullable().optional(),
  default_markup_percent: z.coerce.number().min(0).max(1000),
  default_tax_rate_percent: z.coerce.number().min(0).max(100),
  default_quote_terms: z.string().trim().max(5000),
  default_quote_expiration_days: z.coerce.number().int().min(1).max(365),
});

export async function updateSettings(
  _prev: unknown,
  formData: FormData,
): Promise<ActionResult> {
  try {
    const raw = Object.fromEntries(formData.entries());
    // Logo path: preserve prior if blank
    if (!raw.logo_storage_path) delete (raw as Record<string, unknown>).logo_storage_path;
    const parsed = settingsSchema.parse(raw);

    const sb = createClient();
    const { error } = await sb
      .from("settings")
      .update({
        company_name: parsed.company_name,
        company_address: parsed.company_address,
        company_phone: parsed.company_phone,
        company_email: parsed.company_email,
        default_markup_percent: parsed.default_markup_percent,
        default_tax_rate_percent: parsed.default_tax_rate_percent,
        default_quote_terms: parsed.default_quote_terms,
        default_quote_expiration_days: parsed.default_quote_expiration_days,
        ...(parsed.logo_storage_path !== undefined
          ? { logo_storage_path: parsed.logo_storage_path || null }
          : {}),
      })
      .eq("id", 1);
    if (error) throw error;

    revalidatePath("/settings");
    revalidatePath("/");
    return ok();
  } catch (e) {
    return fail(e);
  }
}

export async function clearLogo(): Promise<ActionResult> {
  try {
    const sb = createClient();
    const { error } = await sb
      .from("settings")
      .update({ logo_storage_path: null })
      .eq("id", 1);
    if (error) throw error;
    revalidatePath("/settings");
    return ok();
  } catch (e) {
    return fail(e);
  }
}
