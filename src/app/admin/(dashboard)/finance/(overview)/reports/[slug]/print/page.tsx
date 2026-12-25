import Link from "next/link";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/admin/orders/print-button";
import { ReportView } from "@/components/admin/finance/report-view";
import { REPORTS, buildReport, type ReportParams } from "@/lib/finance/reports";
import { dhakaToday, fmtDate } from "@/lib/finance/period";

export const dynamic = "force-dynamic";

const PRINT_CSS = `
@media print {
  @page { size: A4; margin: 12mm; }
  body * { visibility: hidden !important; }
  #report, #report * { visibility: visible !important; }
  #report { position: absolute; inset: 0 auto auto 0; width: 100%; box-shadow: none !important; border-radius: 0 !important; padding: 0 !important; }
}`;

/** Print-ready report. "Save as PDF" in the print dialog produces the PDF. */
export default async function ReportPrintPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<ReportParams> }) {
  const { slug } = await params;
  if (!REPORTS.some((r) => r.slug === slug)) notFound();
  const sp = await searchParams;
  const { report } = await buildReport(slug, sp);
  const q = new URLSearchParams(Object.entries(sp).filter(([, v]) => typeof v === "string" && v) as [string, string][]).toString();

  return (
    <div className="flex flex-col gap-[var(--spacing-xl)]">
      <style>{PRINT_CSS}</style>
      <div className="flex items-center justify-between gap-[var(--spacing-md)]">
        <Link href={`/admin/finance/reports/${slug}${q ? `?${q}` : ""}`} className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]">
          ← Back to report
        </Link>
        <div className="flex items-center gap-[var(--spacing-md)]">
          <span className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">Choose “Save as PDF” in the print dialog</span>
          <PrintButton />
        </div>
      </div>
      <article id="report" className="mx-auto flex w-full max-w-[960px] flex-col gap-[var(--spacing-xl)] rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)] p-[var(--spacing-4xl)]">
        <header className="flex items-start justify-between gap-[var(--spacing-xl)]">
          <div>
            <h1 className="text-[length:var(--text-xl)] font-medium text-[var(--color-text-primary)]">{report.title}</h1>
            <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">{report.subtitle}</p>
            <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">Amounts in BDT · prepared {fmtDate(dhakaToday())}</p>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/miroon-logo.svg" alt="MIROON" className="h-10 w-auto" />
        </header>
        <ReportView report={report} print />
        <footer className="text-[length:var(--text-xxs)] leading-[var(--leading-xxs)] text-[var(--color-text-tertiary)]">
          {report.basis ? `${report.basis} ` : ""}Prepared from MIROON&apos;s ledger for management use. Not an audited statement.
        </footer>
      </article>
    </div>
  );
}
