import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/db/types";

/**
 * Server-side Supabase client using the service role key.
 *
 * This client bypasses RLS. RLS is disabled on all tables in v1, but this is
 * still the only client allowed inside server actions and server components
 * so that when auth + RLS are added later, we have a clear seam to swap in
 * a user-scoped client.
 *
 * NEVER import this module from a client component.
 */
export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY",
    );
  }
  return createSupabaseClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
