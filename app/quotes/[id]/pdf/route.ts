import { NextResponse } from "next/server";
import { renderQuotePdf } from "@/lib/pdf/render";
import { getQuoteWithLines } from "@/lib/db/queries";

// react-pdf needs Node APIs
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const { quote } = await getQuoteWithLines(id);
  if (!quote) {
    return new NextResponse("Not found", { status: 404 });
  }
  try {
    const buf = await renderQuotePdf(id);
    const filename = `${quote.quote_number ?? "quote"}.pdf`;
    return new NextResponse(new Uint8Array(buf), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "PDF render failed";
    return new NextResponse(msg, { status: 500 });
  }
}
