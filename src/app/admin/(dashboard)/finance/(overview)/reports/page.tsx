import Link from "next/link";
import { ArrowRight2, DocumentText } from "@/lib/iconsax";
import { PageHeader } from "@/components/admin/finance/ui";
import { REPORTS } from "@/lib/finance/reports";

const GROUPS = ["Statements", "Sales and costs", "Assets and obligations", "Performance"] as const;

export default function ReportsHubPage() {
  return (
    <div className="flex flex-col gap-[var(--spacing-2xl)]">
      <PageHeader
        title="Reports and statements"
        description="Export to Excel or PDF"
      />
      {GROUPS.map((g) => (
        <section key={g} className="flex flex-col gap-[var(--spacing-md)]">
          <h2 className="text-[length:var(--text-md)] font-medium text-[var(--color-text-primary)]">{g}</h2>
          <div className="grid grid-cols-1 gap-[var(--spacing-md)] md:grid-cols-2 xl:grid-cols-3">
            {REPORTS.filter((r) => r.group === g).map((r) => (
              <Link
                key={r.slug}
                href={`/admin/finance/reports/${r.slug}`}
                className="group flex items-start gap-[var(--spacing-lg)] rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)] p-[var(--spacing-xl)] transition-shadow hover:shadow-[var(--shadow-sm)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)]"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-[var(--radius-full)] bg-[var(--color-brand-50)] text-[var(--color-brand-text)]">
                  <DocumentText variant="Bulk" size={20} color="currentColor" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-[var(--spacing-xxs)]">
                  <span className="text-[length:var(--text-sm)] font-medium text-[var(--color-text-primary)] group-hover:text-[var(--color-brand-text)]">{r.title}</span>
                  <span className="text-[length:var(--text-xs)] leading-[var(--leading-xs)] text-[var(--color-text-secondary)]">{r.description}</span>
                </span>
                <ArrowRight2 size={16} color="currentColor" className="mt-1 shrink-0 text-[var(--color-icon-secondary)]" />
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
