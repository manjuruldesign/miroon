import Link from "next/link";
import { cn } from "@/lib/cn";
import { FCARD, TD, TH } from "@/components/admin/finance/ui";
import { formatTaka } from "@/lib/finance/types";
import { fmtDate } from "@/lib/finance/period";
import type { CellFormat, Report, Row } from "@/lib/finance/reports";

export function formatCell(v: string | number | null | undefined, f?: CellFormat) {
  if (v === null || v === undefined || v === "") return f === "text" || !f ? (v ?? "") : "—";
  if (typeof v === "string") return f === "date" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? fmtDate(v) : v;
  if (f === "money") return formatTaka(v);
  if (f === "pct") return `${v.toFixed(1)}%`;
  if (f === "number") return v.toLocaleString("en-IN");
  return String(v);
}

/** Renders any report built by lib/finance/reports, on screen and in the print view. */
export function ReportView({ report, print }: { report: Report; print?: boolean }) {
  if (report.unavailable)
    return (
      <section className={cn(FCARD, "items-start")}>
        <p className="text-[length:var(--text-md)] font-medium text-[var(--color-text-primary)]">Not available yet</p>
        <p className="max-w-[640px] text-[length:var(--text-sm)] leading-[var(--leading-sm)] text-[var(--color-text-secondary)]">{report.unavailable}</p>
      </section>
    );

  return (
    <div className="flex flex-col gap-[var(--spacing-lg)]">
      {report.sections.map((s) => (
        <section key={s.title} className={cn(FCARD, print && "break-inside-avoid gap-[var(--spacing-md)] p-0")}>
          <h2 className="text-[length:var(--text-md)] font-medium text-[var(--color-text-primary)]">{s.title}</h2>
          {s.note ? <p className="-mt-[var(--spacing-md)] text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">{s.note}</p> : null}
          {s.rows.length === 0 ? (
            <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">{s.empty ?? "Nothing to show."}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-[var(--color-border-default)]">
                    {s.columns.map((c, i) => (
                      <th key={c.key} className={cn(TH, "px-[var(--spacing-md)]", i > 0 && c.format && c.format !== "text" && c.format !== "date" && "text-right")}>
                        {c.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {s.rows.map((r: Row, ri) => (
                    <tr
                      key={ri}
                      className={cn(
                        "border-b border-[var(--color-border-subtle)] last:border-b-0",
                        r._level === "subtotal" && "font-medium",
                        r._level === "total" && "border-t-2 border-t-[var(--color-border-default)] font-medium"
                      )}
                    >
                      {s.columns.map((c, i) => {
                        const f = i > 0 && r._format && c.format && c.format !== "text" && c.format !== "date" ? r._format : c.format;
                        const v = formatCell(r[c.key] as string | number | null | undefined, f);
                        const numeric = i > 0 && c.format && c.format !== "text" && c.format !== "date";
                        const negative = typeof r[c.key] === "number" && (r[c.key] as number) < 0 && (r._level === "total" || r._level === "subtotal");
                        return (
                          <td
                            key={c.key}
                            className={cn(
                              TD,
                              "px-[var(--spacing-md)] py-[var(--spacing-md)]",
                              numeric && "text-right tabular-nums",
                              r._level ? "text-[var(--color-text-primary)]" : i === 0 ? "text-[var(--color-text-primary)]" : "",
                              negative && "text-[var(--color-status-error-text)]"
                            )}
                          >
                            {i === 0 && r._href && !print ? (
                              <Link href={r._href} className="hover:text-[var(--color-brand-text)]">
                                {v}
                              </Link>
                            ) : (
                              v
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ))}
      {report.notes?.length ? (
        <ul className="flex flex-col gap-[var(--spacing-xs)] text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
          {report.notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
