import { KeepView } from "@/components/admin/finance/keep-view";
import { Badge } from "@/components/ui/badge";
import { DeleteRow, DocumentForm } from "@/components/admin/finance/tax-forms";
import { CardTitle, FCARD, TableShell, TD, TH, TR } from "@/components/admin/finance/ui";
import { documentChecklist, listTaxDocuments } from "@/lib/finance/tax-queries";
import { getFinanceSettings } from "@/lib/finance/queries";
import { DOC_TYPE_LABEL, recentTaxYears, taxYearLabel } from "@/lib/finance/tax";
import { dhakaToday, fmtDate } from "@/lib/finance/period";
import { Select } from "@/components/ui/select";

export default async function TaxDocumentsPage({ searchParams }: { searchParams: Promise<{ type?: string; year?: string }> }) {
  const p = await searchParams;
  const settings = await getFinanceSettings();
  const years = recentTaxYears(dhakaToday(), settings.fiscalYearStartMonth, 6);
  const year = p.year && (p.year === "all" || years.includes(p.year)) ? p.year : "all";
  const [docs, checklist] = await Promise.all([listTaxDocuments({ type: p.type, taxYear: year }), documentChecklist(year === "all" ? years[0] : year)]);

  return (
    <div className="grid grid-cols-1 gap-[var(--spacing-lg)] xl:grid-cols-3">
      <div className="flex flex-col gap-[var(--spacing-lg)] xl:col-span-2">
        <form method="get" className="flex flex-wrap items-center gap-[var(--spacing-md)]">
          <KeepView />
          <Select name="type" aria-label="Type" defaultValue={p.type ?? "all"} containerClassName="w-[240px]" options={[{ value: "all", label: "All types" }, ...Object.entries(DOC_TYPE_LABEL).map(([value, label]) => ({ value, label }))]} />
          <Select name="year" aria-label="Tax year" defaultValue={year} containerClassName="w-[180px]" options={[{ value: "all", label: "All years" }, ...years.map((y) => ({ value: y, label: taxYearLabel(y) }))]} />
          <button type="submit" className="h-12 whitespace-nowrap rounded-[var(--radius-full)] border border-[var(--color-border-default)] bg-[var(--color-bg-primary)] px-[var(--spacing-xl)] text-[length:var(--text-sm)] font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-bg-secondary)]">
            Apply
          </button>
        </form>
        {docs.length === 0 ? (
          <p className={`${FCARD} text-[length:var(--text-sm)] text-[var(--color-text-secondary)]`}>No documents yet.</p>
        ) : (
          <TableShell>
            <thead>
              <tr className="border-b border-[var(--color-border-default)]">
                <th className={TH}>Document</th>
                <th className={TH}>Type</th>
                <th className={TH}>Tax year</th>
                <th className={TH}>Date</th>
                <th className={TH} />
              </tr>
            </thead>
            <tbody>
              {docs.map((d) => (
                <tr key={d.id} className={TR}>
                  <td className={TD}>
                    {d.url ? (
                      <a href={d.url} target="_blank" rel="noreferrer" className="font-medium text-[var(--color-text-primary)] hover:text-[var(--color-brand-text)]">
                        {d.title}
                      </a>
                    ) : (
                      <span className="font-medium text-[var(--color-text-primary)]">{d.title}</span>
                    )}
                    {d.file_name ? <span className="block text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">{d.file_name}</span> : null}
                  </td>
                  <td className={TD}>{DOC_TYPE_LABEL[d.doc_type]}</td>
                  <td className={TD}>{d.tax_year ? taxYearLabel(d.tax_year) : "—"}</td>
                  <td className={`${TD} whitespace-nowrap`}>{d.doc_date ? fmtDate(d.doc_date) : fmtDate(d.created_at.slice(0, 10))}</td>
                  <td className={TD}>
                    <DeleteRow kind="document" id={d.id} label={d.title} />
                  </td>
                </tr>
              ))}
            </tbody>
          </TableShell>
        )}
      </div>
      <div className="flex flex-col gap-[var(--spacing-lg)]">
        <section className={FCARD}>
          <CardTitle>Checklist · {taxYearLabel(year === "all" ? years[0] : year)}</CardTitle>
          <ul className="flex flex-col gap-[var(--spacing-xs)] text-[length:var(--text-sm)]">
            {checklist.map((c) => (
              <li key={c.type} className="flex items-center justify-between">
                <span>{DOC_TYPE_LABEL[c.type]}</span>
                <Badge tone={c.present ? "success" : "neutral"}>{c.present ? "On file" : "Missing"}</Badge>
              </li>
            ))}
          </ul>
        </section>
        <section className={FCARD}>
          <CardTitle>Upload a document</CardTitle>
          <DocumentForm taxYears={years} defaultYear={years[0]} />
        </section>
      </div>
    </div>
  );
}
