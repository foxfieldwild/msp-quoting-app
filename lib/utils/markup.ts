/**
 * Markup resolution for a quote line item.
 *
 * Precedence:
 *   1. line.markup_flat_cents  (if non-null)
 *   2. line.markup_percent     (if non-null)
 *   3. quote.default_markup_percent
 *
 * Inputs are accepted as possibly-null (database shape) and as numbers (UI
 * shape). Returns integer cents of markup to add to the unit_cost_cents.
 */
export function resolveMarkupCents(
  unitCostCents: number,
  line: {
    markup_percent: number | null;
    markup_flat_cents: number | null;
  },
  quoteDefaultMarkupPercent: number,
): number {
  if (line.markup_flat_cents != null) {
    return Math.max(0, Math.round(line.markup_flat_cents));
  }
  const pct = line.markup_percent ?? quoteDefaultMarkupPercent;
  return Math.round((unitCostCents * pct) / 100);
}

export function lineTotals(
  unitCostCents: number,
  line: {
    markup_percent: number | null;
    markup_flat_cents: number | null;
  },
  quoteDefaultMarkupPercent: number,
): { markupCents: number; priceCents: number } {
  const markup = resolveMarkupCents(
    unitCostCents,
    line,
    quoteDefaultMarkupPercent,
  );
  return { markupCents: markup, priceCents: unitCostCents + markup };
}
