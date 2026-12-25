import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, DocumentDownload, Printer } from "@/lib/iconsax";
import { LinkButton, buttonVariants } from "@/components/ui/button";
import { ReportFilters } from "@/components/admin/finance/report-filters";
import { ReportView } from "@/components/admin/finance/report-view";
import { PageHeader } from "@/components/admin/finance/ui";
import { REPORTS, buildReport, type ReportParams } from "@/lib/finance/reports";
import { getAccounts } from "@/lib/finance/queries";
import { listCategories } from "@/lib/catalog/queries";
import { EXPENSE_GROUP_LABEL, isMoneyAccount } from "@/lib/finance/types";

export default async function ReportPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<ReportParams> }) {
  const { slug } = await params;
  if (!REPORTS.some((r) => r.slug === slug)) notFound();
  const sp = await searchParams;
  const [{ def, report, period, asOf }, accounts, { rows: categories }] = await Promise.all([buildReport(slug, sp), getAccounts(), listCategories()]);
  const q = new URLSearchParams(Object.entries(sp).filter(([, v]) => typeof v === "string" && v) as [string, string][]).toString();

  return (
    <div className="flex flex-col gap-[var(--spacing-2xl)]">
      <Link href="/admin/finance/reports" className="inline-flex w-fit items-center gap-[var(--spacing-xs)] text-[length:var(--text-sm)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]">
        <ArrowLeft size={16} color="currentColor" />
        Financial reports
      </Link>
      <PageHeader
        title={report.title}
        description={report.subtitle}
        actions={
          report.unavailable ? null : (
            <>
              <a href={`/admin/finance/reports/${slug}/export${q ? `?${q}` : ""}`} download className={buttonVariants({ size: "small", variant: "secondary" })}>
                <DocumentDownload size={18} color="currentColor" />
                Excel
              </a>
              <LinkButton href={`/admin/finance/reports/${slug}/print${q ? `?${q}` : ""}`} size="small" variant="secondary">
                <Printer size={18} color="currentColor" />
                PDF
              </LinkButton>
            </>
          )
        }
      />
      <ReportFilters
        filters={def.filters}
        period={period.key}
        from={period.from}
        to={period.to}
        asOf={asOf}
        accounts={accounts.filter(isMoneyAccount).map((a) => ({ value: a.id, label: a.name }))}
        groups={Object.entries(EXPENSE_GROUP_LABEL).map(([value, label]) => ({ value, label }))}
        categories={categories.map((c) => ({ value: c.id, label: c.name }))}
      />
      <ReportView report={report} />
    </div>
  );
}
