import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/db/types";

export type Settings = Database["public"]["Tables"]["settings"]["Row"];
export type SpecTemplate = Database["public"]["Tables"]["spec_templates"]["Row"];
export type Purchase = Database["public"]["Tables"]["purchases"]["Row"];
export type Client = Database["public"]["Tables"]["clients"]["Row"];
export type InventoryItem = Database["public"]["Tables"]["inventory_items"]["Row"];
export type Quote = Database["public"]["Tables"]["quotes"]["Row"];
export type QuoteLineItem = Database["public"]["Tables"]["quote_line_items"]["Row"];
export type AuditLogEntry = Database["public"]["Tables"]["audit_log"]["Row"];

// =====================================================================
// Settings
// =====================================================================
export async function getSettings(): Promise<Settings> {
  const sb = createClient();
  const { data, error } = await sb.from("settings").select("*").eq("id", 1).single();
  if (error) throw error;
  return data;
}

// =====================================================================
// Spec templates
// =====================================================================
export async function listSpecTemplates(): Promise<SpecTemplate[]> {
  const sb = createClient();
  const { data, error } = await sb
    .from("spec_templates")
    .select("*")
    .order("name");
  if (error) throw error;
  return data ?? [];
}

export async function getSpecTemplate(id: string): Promise<SpecTemplate | null> {
  const sb = createClient();
  const { data, error } = await sb
    .from("spec_templates")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

// =====================================================================
// Purchases
// =====================================================================
export async function getPurchase(id: string): Promise<Purchase | null> {
  const sb = createClient();
  const { data, error } = await sb
    .from("purchases")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function getPurchaseWithItems(id: string) {
  const sb = createClient();
  const [{ data: purchase, error: pe }, { data: items, error: ie }] =
    await Promise.all([
      sb.from("purchases").select("*").eq("id", id).maybeSingle(),
      sb
        .from("inventory_items")
        .select("*")
        .eq("purchase_id", id)
        .order("created_at"),
    ]);
  if (pe) throw pe;
  if (ie) throw ie;
  return { purchase, items: items ?? [] };
}

export async function listPastSourceNames(): Promise<string[]> {
  const sb = createClient();
  const { data, error } = await sb
    .from("purchases")
    .select("source_name")
    .order("source_name");
  if (error) throw error;
  const set = new Set((data ?? []).map((r) => r.source_name));
  return Array.from(set);
}

// =====================================================================
// Clients
// =====================================================================
export async function listClients(): Promise<Client[]> {
  const sb = createClient();
  const { data, error } = await sb
    .from("clients")
    .select("*")
    .order("company_name");
  if (error) throw error;
  return data ?? [];
}

export async function getClient(id: string): Promise<Client | null> {
  const sb = createClient();
  const { data, error } = await sb
    .from("clients")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function getClientDetail(id: string) {
  const sb = createClient();
  const [
    { data: client, error: ce },
    { data: quotes, error: qe },
    { data: deployedItems, error: ie },
  ] = await Promise.all([
    sb.from("clients").select("*").eq("id", id).maybeSingle(),
    sb
      .from("quotes")
      .select("*")
      .eq("client_id", id)
      .order("created_at", { ascending: false }),
    sb
      .from("inventory_items")
      .select("*")
      .eq("client_id", id)
      .eq("status", "deployed")
      .order("updated_at", { ascending: false }),
  ]);
  if (ce) throw ce;
  if (qe) throw qe;
  if (ie) throw ie;
  return { client, quotes: quotes ?? [], deployedItems: deployedItems ?? [] };
}

// =====================================================================
// Inventory
// =====================================================================
export type InventoryFilters = {
  status?: string;
  make?: string;
  formFactor?: string;
  search?: string;
};

export async function listInventory(
  filters: InventoryFilters = {},
): Promise<InventoryItem[]> {
  const sb = createClient();
  let q = sb.from("inventory_items").select("*").order("created_at", { ascending: false });
  if (filters.status)
    q = q.eq("status", filters.status as NonNullable<InventoryItem["status"]>);
  if (filters.make) q = q.eq("make", filters.make);
  if (filters.formFactor)
    q = q.eq(
      "form_factor",
      filters.formFactor as NonNullable<InventoryItem["form_factor"]>,
    );
  if (filters.search) {
    const s = filters.search.trim();
    if (s) {
      q = q.or(
        `serial_number.ilike.%${s}%,model.ilike.%${s}%,make.ilike.%${s}%`,
      );
    }
  }
  const { data, error } = await q;
  if (error) throw error;
  return data ?? [];
}

export async function getInventoryItem(id: string): Promise<InventoryItem | null> {
  const sb = createClient();
  const { data, error } = await sb
    .from("inventory_items")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function getInventoryItemDetail(id: string) {
  const sb = createClient();
  const [
    { data: item, error: ie },
    { data: auditEntries, error: ae },
  ] = await Promise.all([
    sb.from("inventory_items").select("*").eq("id", id).maybeSingle(),
    sb
      .from("audit_log")
      .select("*")
      .eq("entity_type", "inventory_item")
      .eq("entity_id", id)
      .order("occurred_at", { ascending: false }),
  ]);
  if (ie) throw ie;
  if (ae) throw ae;

  // Latest non-rejected quote line referencing this item, if any
  let linkedQuote: Quote | null = null;
  if (item) {
    const { data: lines, error: le } = await sb
      .from("quote_line_items")
      .select("quote_id")
      .eq("inventory_item_id", id);
    if (le) throw le;
    const ids = Array.from(new Set((lines ?? []).map((l) => l.quote_id)));
    if (ids.length > 0) {
      const { data: qts, error: qe } = await sb
        .from("quotes")
        .select("*")
        .in("id", ids)
        .order("created_at", { ascending: false });
      if (qe) throw qe;
      linkedQuote =
        (qts ?? []).find((q) => q.status !== "rejected" && q.status !== "expired") ??
        (qts ?? [])[0] ??
        null;
    }
  }

  // Purchase info for the "purchase info" block
  let purchase: Purchase | null = null;
  if (item) {
    const { data: p } = await sb
      .from("purchases")
      .select("*")
      .eq("id", item.purchase_id)
      .maybeSingle();
    purchase = p;
  }

  return { item, auditEntries: auditEntries ?? [], linkedQuote, purchase };
}

export async function listAvailableInventory(): Promise<InventoryItem[]> {
  const sb = createClient();
  const { data, error } = await sb
    .from("inventory_items")
    .select("*")
    .eq("status", "available")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function distinctMakes(): Promise<string[]> {
  const sb = createClient();
  const { data, error } = await sb
    .from("inventory_items")
    .select("make")
    .not("make", "is", null);
  if (error) throw error;
  const set = new Set<string>();
  for (const r of data ?? []) if (r.make) set.add(r.make);
  return Array.from(set).sort();
}

// =====================================================================
// Quotes
// =====================================================================
export async function listQuotes(filters: {
  status?: string;
  clientId?: string;
} = {}): Promise<(Quote & { client: Client | null })[]> {
  const sb = createClient();
  let q = sb
    .from("quotes")
    .select("*, client:clients(*)")
    .order("created_at", { ascending: false });
  if (filters.status) q = q.eq("status", filters.status as Quote["status"]);
  if (filters.clientId) q = q.eq("client_id", filters.clientId);
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as unknown as (Quote & { client: Client | null })[];
}

export async function getQuoteWithLines(id: string) {
  const sb = createClient();
  const { data: quote, error: qe } = await sb
    .from("quotes")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (qe) throw qe;
  if (!quote) return { quote: null, lines: [], client: null, items: [] };

  const [
    { data: lines, error: le },
    { data: client, error: ce },
  ] = await Promise.all([
    sb
      .from("quote_line_items")
      .select("*")
      .eq("quote_id", id)
      .order("sort_order"),
    sb.from("clients").select("*").eq("id", quote.client_id).maybeSingle(),
  ]);
  if (le) throw le;
  if (ce) throw ce;

  const itemIds = (lines ?? []).map((l) => l.inventory_item_id);
  let items: InventoryItem[] = [];
  if (itemIds.length > 0) {
    const { data: it, error: ie } = await sb
      .from("inventory_items")
      .select("*")
      .in("id", itemIds);
    if (ie) throw ie;
    items = it ?? [];
  }
  return { quote, lines: lines ?? [], client, items };
}

export async function getQuoteAuditLog(
  quoteId: string,
  itemIds: string[] = [],
): Promise<AuditLogEntry[]> {
  const sb = createClient();
  const orClauses: string[] = [
    `and(entity_type.eq.quote,entity_id.eq.${quoteId})`,
  ];
  if (itemIds.length > 0) {
    orClauses.push(
      `and(entity_type.eq.inventory_item,entity_id.in.(${itemIds.join(",")}))`,
    );
  }
  const { data, error } = await sb
    .from("audit_log")
    .select("*")
    .or(orClauses.join(","))
    .order("occurred_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

// =====================================================================
// Dashboard aggregates
// =====================================================================
export async function getDashboardData() {
  const sb = createClient();

  const [
    inStock,
    onQuotes,
    awaitingResponse,
    staleItems,
    acceptedQuotesThisMonth,
    allRecentQuotes,
  ] = await Promise.all([
    sb
      .from("inventory_items")
      .select("id, unit_cost_cents", { count: "exact" })
      .eq("status", "available"),
    sb
      .from("inventory_items")
      .select("id", { count: "exact", head: true })
      .in("status", ["reserved", "quoted"]),
    sb
      .from("quotes")
      .select("id", { count: "exact", head: true })
      .eq("status", "sent"),
    sb
      .from("inventory_items")
      .select("*")
      .eq("status", "available")
      .lt(
        "received_at",
        new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
      )
      .order("received_at"),
    (async () => {
      const start = new Date();
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
      const { data, error } = await sb
        .from("quotes")
        .select("id, default_markup_percent, accepted_at")
        .eq("status", "accepted")
        .gte("accepted_at", start.toISOString());
      if (error) throw error;
      return data ?? [];
    })(),
    sb
      .from("quotes")
      .select("*, client:clients(company_name)")
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  // Margin captured this month: sum of (markup) across accepted quotes' lines
  let marginCents = 0;
  for (const q of acceptedQuotesThisMonth) {
    const { data: lines } = await sb
      .from("quote_line_items")
      .select("markup_percent, markup_flat_cents, inventory_item_id")
      .eq("quote_id", q.id);
    if (!lines) continue;
    const itemIds = lines.map((l) => l.inventory_item_id);
    if (itemIds.length === 0) continue;
    const { data: items } = await sb
      .from("inventory_items")
      .select("id, unit_cost_cents")
      .in("id", itemIds);
    const costById = new Map((items ?? []).map((i) => [i.id, i.unit_cost_cents]));
    for (const l of lines) {
      const cost = Number(costById.get(l.inventory_item_id) ?? 0);
      if (l.markup_flat_cents != null) {
        marginCents += Number(l.markup_flat_cents);
      } else {
        const pct = l.markup_percent ?? q.default_markup_percent;
        marginCents += Math.round((cost * Number(pct)) / 100);
      }
    }
  }

  const inStockRows = inStock.data ?? [];
  const inStockCount = inStock.count ?? inStockRows.length;
  const inStockCostCents = inStockRows.reduce(
    (s, r) => s + Number(r.unit_cost_cents ?? 0),
    0,
  );

  return {
    inStockCount,
    inStockCostCents,
    onQuotesCount: onQuotes.count ?? 0,
    awaitingResponseCount: awaitingResponse.count ?? 0,
    staleItems: staleItems.data ?? [],
    marginCentsThisMonth: marginCents,
    recentQuotes: (allRecentQuotes.data ?? []) as unknown as (Quote & {
      client: { company_name: string } | null;
    })[],
  };
}
