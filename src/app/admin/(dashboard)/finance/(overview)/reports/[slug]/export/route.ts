import { NextResponse, type NextRequest } from "next/server";
import ExcelJS from "exceljs";
import { financeAccess } from "@/lib/finance/queries";
import { REPORTS, buildReport, type CellFormat, type ReportParams } from "@/lib/finance/reports";

export const dynamic = "force-dynamic";

const NUM_FMT: Partial<Record<CellFormat, string>> = {
  money: "#,##0.00;[Red]-#,##0.00",
  pct: '0.0"%"',
  number: "#,##0",
};

/** Excel download of any report, one sheet per section. Owner only. */
export async function GET(req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const { allowed } = await financeAccess();
  if (!allowed) return new NextResponse("Finance is owner-only.", { status: 403 });
  const { slug } = await ctx.params;
  if (!REPORTS.some((r) => r.slug === slug)) return new NextResponse("Unknown report", { status: 404 });
  const sp = Object.fromEntries(req.nextUrl.searchParams.entries()) as ReportParams;
  const { report } = await buildReport(slug, sp);
  if (report.unavailable) return new NextResponse(report.unavailable, { status: 409 });

  const wb = new ExcelJS.Workbook();
  wb.creator = "MIROON Admin";
  const used = new Set<string>();
  for (const s of report.sections) {
    let name = s.title.replace(/[\\/?*[\]:]/g, " ").slice(0, 31) || "Sheet";
    while (used.has(name)) name = `${name.slice(0, 28)} ${used.size}`;
    used.add(name);
    const ws = wb.addWorksheet(name);
    ws.addRow([`MIROON · ${report.title}`]).font = { bold: true, size: 13 };
    ws.addRow([report.subtitle]);
    if (report.basis) ws.addRow([report.basis]).font = { italic: true, size: 9 };
    ws.addRow([]);
    const head = ws.addRow(s.columns.map((c) => c.label));
    head.font = { bold: true };
    s.columns.forEach((c, i) => (ws.getColumn(i + 1).width = i === 0 ? 44 : c.format === "text" || !c.format ? 24 : 16));
    if (s.rows.length === 0) ws.addRow([s.empty ?? "Nothing to show."]);
    for (const r of s.rows) {
      const row = ws.addRow(s.columns.map((c) => (r[c.key] === undefined ? null : r[c.key])));
      s.columns.forEach((c, i) => {
        const f = i > 0 && r._format && c.format && c.format !== "text" && c.format !== "date" ? r._format : c.format;
        const fmt = f ? NUM_FMT[f] : undefined;
        if (fmt) row.getCell(i + 1).numFmt = fmt;
      });
      if (r._level) row.font = { bold: true };
    }
    for (const n of report.notes ?? []) ws.addRow([n]).font = { italic: true, size: 9 };
  }

  const buf = await wb.xlsx.writeBuffer();
  return new NextResponse(buf as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="miroon-${slug}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
