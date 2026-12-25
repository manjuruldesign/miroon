import { NextResponse, type NextRequest } from "next/server";
import ExcelJS from "exceljs";
import { financeAccess, getFinanceSettings, getProfitAndLoss, type Pnl } from "@/lib/finance/queries";
import { EXPENSE_GROUP_LABEL, PNL_BASIS } from "@/lib/finance/types";
import { resolvePeriod } from "@/lib/finance/period";

export const dynamic = "force-dynamic";

/** Excel download of the P&L for the chosen period, with the previous period alongside. Owner only. */
export async function GET(req: NextRequest) {
  const { allowed } = await financeAccess();
  if (!allowed) return new NextResponse("Finance is owner-only.", { status: 403 });

  const p = req.nextUrl.searchParams;
  const settings = await getFinanceSettings();
  const period = resolvePeriod({ period: p.get("period") ?? undefined, from: p.get("from") ?? undefined, to: p.get("to") ?? undefined }, settings.fiscalYearStartMonth);
  const { current: c, previous: v } = await getProfitAndLoss(period.from, period.to, period.prevFrom, period.prevTo);

  const wb = new ExcelJS.Workbook();
  wb.creator = "MIROON Admin";
  const ws = wb.addWorksheet("Profit and loss");
  ws.columns = [{ width: 44 }, { width: 18 }, { width: 18 }];
  ws.addRow(["MIROON · Profit & loss statement"]).font = { bold: true, size: 14 };
  ws.addRow([period.label]);
  ws.addRow([PNL_BASIS]).font = { italic: true, size: 9 };
  ws.addRow([]);
  const head = ws.addRow(["", `${period.from} to ${period.to}`, `${period.prevFrom} to ${period.prevTo}`]);
  head.font = { bold: true };

  const add = (label: string, a: number, b: number, opts: { bold?: boolean; indent?: boolean; deduct?: boolean } = {}) => {
    const sign = opts.deduct ? -1 : 1;
    const row = ws.addRow([`${opts.indent ? "    " : ""}${label}`, sign * a, sign * b]);
    row.getCell(2).numFmt = row.getCell(3).numFmt = '#,##0.00;[Red]-#,##0.00';
    if (opts.bold) row.font = { bold: true };
  };
  const prevRow = (rows: { code: string; amount: number }[], code: string) => rows.find((r) => r.code === code)?.amount ?? 0;

  c.salesRows.forEach((r) => add(r.name, r.amount, prevRow(v.salesRows, r.code), { indent: true }));
  add("Gross sales", c.grossSales, v.grossSales, { bold: true });
  add("Discounts", c.discounts, v.discounts, { indent: true, deduct: true });
  add("Sales returns and refunds", c.returns, v.returns, { indent: true, deduct: true });
  add("Net sales", c.netSales, v.netSales, { bold: true });
  c.cogsRows.forEach((r) => add(r.name, r.amount, prevRow(v.cogsRows, r.code), { indent: true, deduct: true }));
  add("Cost of goods sold", c.cogs, v.cogs, { bold: true, deduct: true });
  add("Gross profit", c.grossProfit, v.grossProfit, { bold: true });
  for (const g of c.opexGroups) {
    const pg = v.opexGroups.find((x) => x.group === g.group);
    if (g.total === 0 && (pg?.total ?? 0) === 0) continue;
    g.rows.forEach((r) => add(r.name, r.amount, prevRow(pg?.rows ?? [], r.code), { indent: true, deduct: true }));
    add(EXPENSE_GROUP_LABEL[g.group], g.total, pg?.total ?? 0, { deduct: true });
  }
  add("Total operating expenses", c.opex, v.opex, { bold: true, deduct: true });
  add("Operating profit", c.operatingProfit, v.operatingProfit, { bold: true });
  c.otherRows.forEach((r) => add(r.name, r.amount, v.otherRows.find((x) => x.code === r.code)?.amount ?? 0, { indent: true }));
  add("Profit before tax", c.profitBeforeTax, v.profitBeforeTax, { bold: true });
  add("Income tax (paid)", c.incomeTax, v.incomeTax, { indent: true, deduct: true });
  add("Net profit after tax", c.netProfit, v.netProfit, { bold: true });

  ws.addRow([]);
  ws.addRow(["Metrics"]).font = { bold: true };
  const metric = (label: string, a: number | null, b: number | null, fmt = '0.0"%"') => {
    const row = ws.addRow([label, a ?? "—", b ?? "—"]);
    row.getCell(2).numFmt = row.getCell(3).numFmt = fmt;
  };
  const m = (x: Pnl) => x.metrics;
  metric("Gross margin", m(c).grossMargin, m(v).grossMargin);
  metric("Net margin", m(c).netMargin, m(v).netMargin);
  metric("Operating expense ratio", m(c).opexRatio, m(v).opexRatio);
  metric("COGS %", m(c).cogsPct, m(v).cogsPct);
  metric("Marketing %", m(c).marketingPct, m(v).marketingPct);
  metric("Delivered orders", c.deliveredOrders, v.deliveredOrders, "0");
  metric("Average order value", m(c).aov, m(v).aov, "#,##0.00");
  metric("Contribution per order", m(c).contributionPerOrder, m(v).contributionPerOrder, "#,##0.00");

  const buf = await wb.xlsx.writeBuffer();
  return new NextResponse(buf as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="miroon-profit-loss-${period.from}-to-${period.to}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
