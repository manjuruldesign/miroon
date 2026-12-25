import { cn } from "@/lib/cn";
import { Badge } from "@/components/ui/badge";
import { ComplianceActions, ComplianceForm } from "@/components/admin/finance/tax-forms";
import { CardTitle, FCARD } from "@/components/admin/finance/ui";
import { listCompliance } from "@/lib/finance/tax-queries";
import { COMPLIANCE_KIND_LABEL } from "@/lib/finance/tax";
import { dhakaToday, daysBetween, fmtDate } from "@/lib/finance/period";

const REC: Record<string, string> = { none: "", monthly: "Monthly", quarterly: "Quarterly", yearly: "Yearly" };

export default async function CompliancePage() {
  const today = dhakaToday();
  const items = await listCompliance({ status: "all" });
  const open = items.filter((i) => i.status === "open");
  const done = items.filter((i) => i.status === "done").sort((a, b) => (b.completed_on ?? "").localeCompare(a.completed_on ?? "")).slice(0, 20);

  return (
    <div className="grid grid-cols-1 gap-[var(--spacing-lg)] xl:grid-cols-3">
      <div className="flex flex-col gap-[var(--spacing-lg)] xl:col-span-2">
        <section className={FCARD}>
          <CardTitle>Upcoming and overdue</CardTitle>
          {open.length === 0 ? (
            <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
              No deadlines yet.
            </p>
          ) : (
            <ul className="flex flex-col divide-y divide-[var(--color-border-subtle)]">
              {open.map((i) => {
                const d = daysBetween(today, i.due_date);
                return (
                  <li key={i.id} className="flex flex-wrap items-center justify-between gap-[var(--spacing-md)] py-[var(--spacing-lg)]">
                    <div className="min-w-0">
                      <p className="text-[length:var(--text-sm)] font-medium text-[var(--color-text-primary)]">{i.title}</p>
                      <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
                        {COMPLIANCE_KIND_LABEL[i.kind]} · due {fmtDate(i.due_date)}
                        {REC[i.recurrence] ? ` · ${REC[i.recurrence]}` : ""}
                        {i.notes ? ` · ${i.notes}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-[var(--spacing-md)]">
                      <Badge tone={d < 0 ? "error" : d <= 7 ? "warning" : "neutral"}>{d < 0 ? `${-d} days overdue` : d === 0 ? "Due today" : `In ${d} days`}</Badge>
                      <ComplianceActions id={i.id} status={i.status} today={today} title={i.title} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
        {done.length ? (
          <section className={cn(FCARD)}>
            <CardTitle>Done</CardTitle>
            <ul className="flex flex-col divide-y divide-[var(--color-border-subtle)]">
              {done.map((i) => (
                <li key={i.id} className="flex flex-wrap items-center justify-between gap-[var(--spacing-md)] py-[var(--spacing-md)] text-[length:var(--text-sm)]">
                  <span className="text-[var(--color-text-secondary)]">
                    {i.title} · due {fmtDate(i.due_date)}
                    {i.completed_on ? ` · done ${fmtDate(i.completed_on)}` : ""}
                  </span>
                  <ComplianceActions id={i.id} status={i.status} today={today} title={i.title} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
      <section className={FCARD}>
        <CardTitle>Add a deadline</CardTitle>
        <ComplianceForm today={today} />
      </section>
    </div>
  );
}
