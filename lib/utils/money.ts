/**
 * Money is stored as integer cents (bigint) everywhere. These helpers are the
 * only place that money gets formatted for humans. Never format inline.
 */
const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

export function formatCents(cents: number | bigint | null | undefined): string {
  if (cents == null) return "—";
  const n = typeof cents === "bigint" ? Number(cents) : cents;
  return usd.format(n / 100);
}

/** Parse a user-typed dollar string into integer cents. Accepts "1,234.56", "$1234", etc. */
export function parseCents(input: string): number | null {
  if (!input) return null;
  const cleaned = input.replace(/[^0-9.-]/g, "");
  if (!cleaned) return null;
  const n = Number(cleaned);
  if (Number.isNaN(n)) return null;
  return Math.round(n * 100);
}

export function centsFromDollars(dollars: number): number {
  return Math.round(dollars * 100);
}
