import "server-only";
import { renderToBuffer, type DocumentProps } from "@react-pdf/renderer";
import React, { type ReactElement } from "react";
import { createClient } from "@/lib/supabase/server";
import {
  getQuoteWithLines,
  getSettings,
  type Settings,
} from "@/lib/db/queries";
import { QuotePdfDocument } from "./quote";

/**
 * Load the logo image bytes from Supabase Storage and return a data URL
 * suitable for @react-pdf/renderer's <Image src> prop. Returns null if no
 * logo is set or the fetch fails.
 */
async function loadLogoDataUrl(settings: Settings): Promise<string | null> {
  if (!settings.logo_storage_path) return null;
  try {
    const sb = createClient();
    const { data, error } = await sb.storage
      .from("logos")
      .download(settings.logo_storage_path);
    if (error || !data) return null;
    const arrayBuf = await data.arrayBuffer();
    const base64 = Buffer.from(arrayBuf).toString("base64");
    const mime = data.type || "image/png";
    return `data:${mime};base64,${base64}`;
  } catch {
    return null;
  }
}

export async function renderQuotePdf(quoteId: string): Promise<Buffer> {
  const { quote, lines, client, items } = await getQuoteWithLines(quoteId);
  if (!quote) throw new Error("Quote not found");
  const settings = await getSettings();
  const logoDataUrl = await loadLogoDataUrl(settings);

  const element = React.createElement(QuotePdfDocument, {
    quote,
    lines,
    items,
    client,
    settings,
    logoDataUrl,
  }) as unknown as ReactElement<DocumentProps>;
  // renderToBuffer returns a Node Buffer on the server
  const buf = await renderToBuffer(element);
  return buf as Buffer;
}
