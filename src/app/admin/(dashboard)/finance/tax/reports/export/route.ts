import { NextResponse, type NextRequest } from "next/server";
import ExcelJS from "exceljs";
import { financeAccess } from "@/lib/finance/queries";
import { getTaxReport } from "@/lib/finance/tax-report";
import { DOC_TYPE_LABEL, taxYearLabel } from "@/lib/finance/tax";

export const dynamic = "force-dynamic";

/** Excel tax summary for the chosen tax year and period. Owner only. */
export async function GET(req: NextRequest) {
  const { allowed } = await financeAccess();
  if (!allowed) return new NextResponse("Finance is owner-only.", { status: 403 });
  const p = req.nextUrl.searchParams;
  const r = await getTaxReport({ year: p.get("year") ?? undefined, scope: p.get("scope") ?? undefined });

  const wb = new ExcelJS.Workbook();
  wb.creator = "MIROON Admin";
  const money = '#,##0.00;[Red]-#,##0.00';

  const s = wb.addWorksheet("Tax summary");
  s.columns = [{ width: 46 }, { width: 18 }];
  s.addRow(["MIROON · Tax summary"]).font = { bold: true, size: 14 };
  s.addRow([`${r.scope.label} (${r.scope.from} to ${r.scope.to})`]);
  s.addRow(["Estimates use owner-entered tax rules and are not confirmed liabilities. Not an official filing."]).font = { italic: true, size: 9 };
  s.addRow([]);
  const add = (label: string, v: number | string, bold = false) => {
    const row = s.addRow([label, v]);
    if (typeof v === "number") row.getCell(2).numFmt = money;
    if (bold) row.font = { bold: true };
  };
  add("Net sales", r.pnl.netSales);
  add("Other income", r.pnl.otherIncome);
  add("Cost of goods sold", -r.pnl.cogs);
  add("Business expenses", -(r.pnl.opex + r.pnl.otherExpenses));
  add("Accounting profit before tax", r.pnl.profitBeforeTax, true);
  s.addRow([]);
  add("Output VAT (filed returns)", r.vat.output);
  add("Input VAT (filed returns)", -r.vat.input);
  add("VAT adjustments", r.vat.adjustments);
  add("VAT payable on returns", r.vat.payable, true);
  s.addRow([]);
  add("Advance income tax paid", r.paid.advanceIncomeTax);
  add("Income tax paid after assessment", r.paid.incomeTaxDue);
  add("VAT paid", r.paid.vat);
  add("Trade license and government fees", r.paid.fees);
  add("Tax deducted at source", r.tdsTotal);
  s.addRow([]);
  s.addRow([`Estimated liability · income year ${taxYearLabel(r.year)}`]).font = { bold: true };
  if (r.income.rule) {
    add("Taxable income (estimate, year to date)", r.income.taxableIncome);
    add("Estimated income tax", r.income.estimatedTax ?? 0);
    add("Advance tax and TDS", -r.income.credits);
    add("Estimated still to pay", r.income.remaining ?? 0, true);
    add("Rule used", `${r.income.rule.name} (${r.income.rule.reviewed_by_accountant ? "reviewed" : "not reviewed"})`);
  } else add("No income tax rule for this year", "—");
  if (r.income.confirmedTax !== null) add("Confirmed tax for the year", r.income.confirmedTax, true);

  const pay = wb.addWorksheet("Tax payments");
  pay.columns = [{ header: "Transaction", width: 12 }, { header: "Date", width: 12 }, { header: "Title", width: 40 }, { header: "For", width: 34 }, { header: "Tax year", width: 10 }, { header: "Amount", width: 14 }, { header: "Reversed", width: 10 }];
  pay.getRow(1).font = { bold: true };
  for (const p of r.payments) {
    const row = pay.addRow([`TXN-${p.entry_no}`, p.entry_date, p.title, p.kind === "tax_assessment" ? "Confirmed assessment" : p.targetName, p.tax_year ?? "", p.amount, p.reversed ? "Yes" : ""]);
    row.getCell(6).numFmt = money;
  }

  const t = wb.addWorksheet("TDS");
  t.columns = [{ header: "Date", width: 12 }, { header: "Deducted by", width: 34 }, { header: "Description", width: 34 }, { header: "Amount", width: 14 }, { header: "Certificate", width: 12 }];
  t.getRow(1).font = { bold: true };
  for (const x of r.tds) t.addRow([x.deducted_on, x.deducted_by, x.description ?? "", x.amount, x.certificate_received ? "Yes" : "No"]).getCell(4).numFmt = money;

  const v = wb.addWorksheet("VAT returns");
  v.columns = [{ header: "Month", width: 12 }, { header: "Output VAT", width: 14 }, { header: "Input VAT", width: 14 }, { header: "Adjustments", width: 14 }, { header: "Payable", width: 14 }, { header: "Status", width: 10 }, { header: "Filed on", width: 12 }];
  v.getRow(1).font = { bold: true };
  for (const x of r.vat.returns) {
    const row = v.addRow([x.period_month.slice(0, 7), x.output_vat, x.input_vat, x.adjustments, x.payable, x.status, x.filed_on ?? ""]);
    [2, 3, 4, 5].forEach((c) => (row.getCell(c).numFmt = money));
  }

  const c = wb.addWorksheet("Document checklist");
  c.columns = [{ header: "Document", width: 34 }, { header: "Status", width: 12 }];
  c.getRow(1).font = { bold: true };
  for (const x of r.checklist) c.addRow([DOC_TYPE_LABEL[x.type], x.present ? "On file" : "Missing"]);

  const buf = await wb.xlsx.writeBuffer();
  return new NextResponse(buf as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="miroon-tax-summary-${r.scope.from}-to-${r.scope.to}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
