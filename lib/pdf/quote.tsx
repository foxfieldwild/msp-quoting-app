import React from "react";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Image,
} from "@react-pdf/renderer";
import { formatCents } from "@/lib/utils/money";
import { formatDate } from "@/lib/utils/dates";
import { formatSpecsSummary } from "@/lib/utils/status";
import type {
  Client,
  InventoryItem,
  Quote,
  QuoteLineItem,
  Settings,
} from "@/lib/db/queries";
import { lineTotals } from "@/lib/utils/markup";

const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontSize: 10,
    fontFamily: "Helvetica",
    color: "#0f172a",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 20,
    paddingBottom: 12,
    borderBottom: "1px solid #e2e8f0",
  },
  companyBlock: { flexDirection: "row", alignItems: "center", gap: 10 },
  logo: { width: 48, height: 48, objectFit: "contain" },
  companyName: { fontSize: 14, fontWeight: 700, color: "#0f172a" },
  companyLine: { color: "#475569", fontSize: 9 },
  quoteMeta: { textAlign: "right" },
  quoteNumber: { fontSize: 16, fontWeight: 700, color: "#0f172a" },
  label: {
    fontSize: 8,
    color: "#94a3b8",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  billToBlock: { marginBottom: 20 },
  billToLabel: {
    fontSize: 8,
    color: "#94a3b8",
    textTransform: "uppercase",
    marginBottom: 4,
  },
  billToCompany: { fontSize: 12, fontWeight: 700 },
  table: { border: "1px solid #e2e8f0", borderRadius: 4, marginBottom: 14 },
  tr: {
    flexDirection: "row",
    borderBottom: "1px solid #e2e8f0",
  },
  trLast: { flexDirection: "row" },
  th: {
    padding: 8,
    fontSize: 9,
    fontWeight: 700,
    backgroundColor: "#f8fafc",
    color: "#475569",
  },
  td: { padding: 8, fontSize: 10 },
  colDesc: { flex: 3 },
  colQty: { flex: 0.5, textAlign: "right" },
  colUnit: { flex: 1, textAlign: "right" },
  colTotal: { flex: 1, textAlign: "right" },
  itemSubtitle: { color: "#64748b", fontSize: 8, marginTop: 2 },
  totals: { marginLeft: "auto", width: "45%" },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 3,
  },
  totalRowBold: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 6,
    borderTop: "1px solid #cbd5e1",
    fontWeight: 700,
  },
  footer: {
    marginTop: 30,
    paddingTop: 14,
    borderTop: "1px solid #e2e8f0",
    fontSize: 9,
    color: "#475569",
  },
  signature: {
    marginTop: 40,
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 20,
  },
  sigBlock: {
    flex: 1,
    borderTop: "1px solid #0f172a",
    paddingTop: 4,
    fontSize: 8,
    color: "#475569",
  },
});

export function QuotePdfDocument({
  quote,
  lines,
  items,
  client,
  settings,
  logoDataUrl,
}: {
  quote: Quote;
  lines: QuoteLineItem[];
  items: InventoryItem[];
  client: Client | null;
  settings: Settings;
  logoDataUrl?: string | null;
}) {
  const itemById = new Map(items.map((i) => [i.id, i]));
  const defaultMarkup = Number(quote.default_markup_percent);
  const taxRate = Number(quote.tax_rate_percent);

  const rows = lines.map((line) => {
    const item = itemById.get(line.inventory_item_id);
    const cost = item ? Number(item.unit_cost_cents) : 0;
    const { priceCents } = lineTotals(
      cost,
      {
        markup_percent:
          line.markup_percent == null ? null : Number(line.markup_percent),
        markup_flat_cents:
          line.markup_flat_cents == null ? null : Number(line.markup_flat_cents),
      },
      defaultMarkup,
    );
    return { line, item, priceCents };
  });
  const subtotal = rows.reduce((s, r) => s + r.priceCents, 0);
  const tax = Math.round((subtotal * taxRate) / 100);
  const total = subtotal + tax;

  const clientAddr =
    client?.billing_address &&
    typeof client.billing_address === "object" &&
    !Array.isArray(client.billing_address)
      ? (client.billing_address as Record<string, string | null>)
      : {};

  return (
    <Document>
      <Page size="LETTER" style={styles.page}>
        {/* HEADER */}
        <View style={styles.header}>
          <View style={styles.companyBlock}>
            {logoDataUrl && <Image src={logoDataUrl} style={styles.logo} />}
            <View>
              <Text style={styles.companyName}>
                {settings.company_name || "Your Company"}
              </Text>
              {settings.company_address && (
                <Text style={styles.companyLine}>{settings.company_address}</Text>
              )}
              <Text style={styles.companyLine}>
                {[settings.company_phone, settings.company_email]
                  .filter(Boolean)
                  .join(" · ")}
              </Text>
            </View>
          </View>
          <View style={styles.quoteMeta}>
            <Text style={styles.quoteNumber}>
              {quote.quote_number ?? "DRAFT"}
            </Text>
            <Text style={styles.label}>Issued</Text>
            <Text>{formatDate(quote.sent_at ?? quote.created_at)}</Text>
            <Text style={[styles.label, { marginTop: 6 }]}>Expires</Text>
            <Text>{formatDate(quote.expires_at)}</Text>
          </View>
        </View>

        {/* BILL TO */}
        <View style={styles.billToBlock}>
          <Text style={styles.billToLabel}>Bill to</Text>
          <Text style={styles.billToCompany}>
            {client?.company_name ?? "—"}
          </Text>
          {client?.contact_name && <Text>{client.contact_name}</Text>}
          {clientAddr.line1 && <Text>{clientAddr.line1}</Text>}
          {(clientAddr.city || clientAddr.state || clientAddr.postal_code) && (
            <Text>
              {[clientAddr.city, clientAddr.state, clientAddr.postal_code]
                .filter(Boolean)
                .join(", ")}
            </Text>
          )}
        </View>

        {/* LINE ITEMS */}
        <View style={styles.table}>
          <View style={styles.tr}>
            <Text style={[styles.th, styles.colDesc]}>Description</Text>
            <Text style={[styles.th, styles.colQty]}>Qty</Text>
            <Text style={[styles.th, styles.colUnit]}>Unit price</Text>
            <Text style={[styles.th, styles.colTotal]}>Line total</Text>
          </View>
          {rows.map((r, idx) => {
            const isLast = idx === rows.length - 1;
            const rowStyle = isLast ? styles.trLast : styles.tr;
            return (
              <View key={r.line.id} style={rowStyle}>
                <View style={[styles.td, styles.colDesc]}>
                  <Text>{r.line.display_description}</Text>
                  {r.item && (
                    <Text style={styles.itemSubtitle}>
                      {formatSpecsSummary({
                        cpu: r.item.cpu,
                        ram_gb: r.item.ram_gb,
                        storage_gb: r.item.storage_gb,
                        storage_type: r.item.storage_type,
                        screen_size: r.item.screen_size,
                      }) || ""}
                      {r.item.serial_number ? ` · S/N ${r.item.serial_number}` : ""}
                    </Text>
                  )}
                </View>
                <Text style={[styles.td, styles.colQty]}>1</Text>
                <Text style={[styles.td, styles.colUnit]}>
                  {formatCents(r.priceCents)}
                </Text>
                <Text style={[styles.td, styles.colTotal]}>
                  {formatCents(r.priceCents)}
                </Text>
              </View>
            );
          })}
        </View>

        {/* TOTALS */}
        <View style={styles.totals}>
          <View style={styles.totalRow}>
            <Text>Subtotal</Text>
            <Text>{formatCents(subtotal)}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text>Tax ({taxRate.toFixed(2)}%)</Text>
            <Text>{formatCents(tax)}</Text>
          </View>
          <View style={styles.totalRowBold}>
            <Text>Grand total</Text>
            <Text>{formatCents(total)}</Text>
          </View>
        </View>

        {/* FOOTER / TERMS / SIGNATURE */}
        <View style={styles.footer}>
          {quote.terms_text && <Text>{quote.terms_text}</Text>}
          <Text style={{ marginTop: 10 }}>
            Quote valid until {formatDate(quote.expires_at)}.
          </Text>
          <View style={styles.signature}>
            <View style={styles.sigBlock}>
              <Text>Authorized signature</Text>
            </View>
            <View style={styles.sigBlock}>
              <Text>Date</Text>
            </View>
          </View>
        </View>
      </Page>
    </Document>
  );
}
