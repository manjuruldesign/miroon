import Link from "next/link";
import { cn } from "@/lib/cn";
import { createClient } from "@/lib/supabase/server";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { RiskActions, RunScanButton } from "@/components/admin/finance/bi-forms";
import { FCARD } from "@/components/admin/finance/ui";
import { syncRiskRegister } from "@/lib/finance/bi";
import { formatTaka } from "@/lib/finance/types";

const SEV_TONE: Record<string, BadgeTone> = { critical: "error", high: "error", medium: "warning", low: "neutral" };
const SEV_ORDER = ["critical", "high", "medium", "low"];
const CAT_LABEL: Record<string, string> = { cash: "Cash flow", profitability: "Profitability", inventory: "Inventory", sales: "Sales & customers", compliance: "Financial & compliance" };
const STATUS_LABEL: Record<string, string> = { open: "Open", in_progress: "In progress", resolved: "Resolved" };
const SCAN_EVERY_MS = 60 * 60 * 1000;

export default async function RisksPage({ searchParams }: { searchParams: Promise<{ status?: string; category?: string }> }) {
  const p = await searchParams;
  const db = await createClient();

  // Rescan when the register is more than an hour old, so the page is current without a manual step.
  const { data: last } = await db.from("app_settings").select("value").eq("key", "finance_risk_scan").maybeSingle();
  const lastAt = (last?.value as { at?: string } | null)?.at;
  let scanError: string | null = null;
  if (!lastAt || Date.parse(lastAt) < new Date().getTime() - SCAN_EVERY_MS) {
    try {
      await syncRiskRegister();
    } catch (e) {
      scanError = e instanceof Error ? e.message : "Scan failed";
    }
  }
  const { data: scan } = await db.from("app_settings").select("value").eq("key", "finance_risk_scan").maybeSingle();
  const scannedAt = (scan?.value as { at?: string } | null)?.at;

  const status = ["open", "in_progress", "resolved", "active"].includes(p.status ?? "") ? p.status! : "active";
  let q = db.from("fin_risk_alerts").select("*").order("last_detected_at", { ascending: false });
  if (status === "active") q = q.in("status", ["open", "in_progress"]);
  else q = q.eq("status", status);
  if (p.category && CAT_LABEL[p.category]) q = q.eq("category", p.category);
  const { data: risks } = await q;
  const rows = (risks ?? []).sort((a, b) => SEV_ORDER.indexOf(a.severity) - SEV_ORDER.indexOf(b.severity));
  const { data: all } = await db.from("fin_risk_alerts").select("severity, status");
  const activeCount = (sev: string) => (all ?? []).filter((r) => r.severity === sev && r.status !== "resolved").length;
  const link = (patch: Record<string, string | undefined>) => {
    const next = new URLSearchParams(Object.entries({ status, category: p.category, ...patch }).filter(([, v]) => v) as [string, string][]);
    return `/admin/finance/intelligence?${next}`;
  };

  return (
    <div className="flex flex-col gap-[var(--spacing-lg)]">
      <div className="grid grid-cols-2 gap-[var(--spacing-md)] md:grid-cols-4">
        {SEV_ORDER.map((s) => (
          <div key={s} className="flex flex-col gap-[var(--spacing-xxs)] rounded-[var(--radius-2xl)] bg-[var(--color-bg-primary)] p-[var(--spacing-lg)]">
            <span className="text-[length:var(--text-xs)] font-medium capitalize text-[var(--color-text-secondary)]">{s}</span>
            <span className="text-[length:var(--text-display-xs)] leading-[var(--leading-display-xs)] tabular-nums text-[var(--color-text-primary)]">{activeCount(s)}</span>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-[var(--spacing-md)]">
        <div className="flex flex-wrap gap-[var(--spacing-xs)]">
          {[
            ["active", "Active"],
            ["open", "Open"],
            ["in_progress", "In progress"],
            ["resolved", "Resolved"],
          ].map(([v, l]) => (
            <Link
              key={v}
              href={link({ status: v })}
              className={cn(
                "rounded-[var(--radius-full)] px-[var(--spacing-lg)] py-[var(--spacing-md)] text-[length:var(--text-sm)] font-medium",
                status === v ? "bg-[var(--color-brand-50)] text-[var(--color-brand-text)]" : "bg-[var(--color-bg-primary)] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-tertiary)]"
              )}
            >
              {l}
            </Link>
          ))}
          <span className="mx-[var(--spacing-xs)] self-center text-[var(--color-border-strong)]">|</span>
          {[["", "All areas"], ...Object.entries(CAT_LABEL)].map(([v, l]) => (
            <Link
              key={v || "all"}
              href={link({ category: v || undefined })}
              className={cn(
                "rounded-[var(--radius-full)] px-[var(--spacing-lg)] py-[var(--spacing-md)] text-[length:var(--text-sm)] font-medium",
                (p.category ?? "") === v ? "bg-[var(--color-brand-50)] text-[var(--color-brand-text)]" : "bg-[var(--color-bg-primary)] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-tertiary)]"
              )}
            >
              {l}
            </Link>
          ))}
        </div>
        <div className="flex items-center gap-[var(--spacing-md)]">
          <span className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
            {scannedAt ? `Scanned ${new Date(scannedAt).toLocaleString("en-GB", { timeZone: "Asia/Dhaka", dateStyle: "medium", timeStyle: "short" })}` : "Not scanned yet"}
          </span>
          <RunScanButton />
        </div>
      </div>
      {scanError ? <p className="text-[length:var(--text-sm)] text-[var(--color-status-error-text)]">The automatic scan failed: {scanError}</p> : null}

      {rows.length === 0 ? (
        <section className={cn(FCARD, "items-center py-[var(--spacing-5xl)] text-center")}>
          <p className="text-[length:var(--text-md)] font-medium">{status === "resolved" ? "Nothing resolved yet" : "No active risks"}</p>
        </section>
      ) : (
        <ul className="flex flex-col gap-[var(--spacing-md)]">
          {rows.map((r) => (
            <li key={r.id} className={cn(FCARD, "gap-[var(--spacing-md)]")}>
              <div className="flex flex-wrap items-start justify-between gap-[var(--spacing-md)]">
                <div className="flex min-w-0 flex-1 flex-col gap-[var(--spacing-xs)]">
                  <div className="flex flex-wrap items-center gap-[var(--spacing-md)]">
                    <Badge tone={SEV_TONE[r.severity]} className="capitalize">
                      {r.severity}
                    </Badge>
                    <Badge tone="neutral">{CAT_LABEL[r.category]}</Badge>
                    <Badge tone={r.status === "resolved" ? "success" : r.status === "in_progress" ? "warning" : "neutral"}>{STATUS_LABEL[r.status]}</Badge>
                  </div>
                  <h3 className="text-[length:var(--text-md)] font-medium text-[var(--color-text-primary)]">{r.title}</h3>
                  <p className="text-[length:var(--text-sm)] leading-[var(--leading-sm)] text-[var(--color-text-secondary)]">{r.description}</p>
                </div>
                {r.impact !== null ? (
                  <div className="text-right">
                    <span className="block text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">Financial impact</span>
                    <span className={cn("text-[length:var(--text-lg)] font-medium tabular-nums", Number(r.impact) < 0 ? "text-[var(--color-status-error-text)]" : "text-[var(--color-text-primary)]")}>
                      {formatTaka(Number(r.impact))}
                    </span>
                  </div>
                ) : null}
              </div>
              <p className="text-[length:var(--text-sm)] text-[var(--color-text-primary)]">
                <span className="font-medium">Recommended: </span>
                {r.recommendation}
                {r.action_href ? (
                  <>
                    {" "}
                    <Link href={r.action_href} className="font-medium text-[var(--color-brand-text)] hover:underline">
                      Open
                    </Link>
                  </>
                ) : null}
              </p>
              <div className="flex flex-wrap items-center justify-between gap-[var(--spacing-md)] border-t border-[var(--color-border-subtle)] pt-[var(--spacing-md)]">
                <span className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
                  Detected {new Date(r.first_detected_at).toLocaleDateString("en-GB", { timeZone: "Asia/Dhaka", dateStyle: "medium" })}
                  {r.status === "resolved" && r.resolved_at
                    ? ` · resolved ${new Date(r.resolved_at).toLocaleDateString("en-GB", { timeZone: "Asia/Dhaka", dateStyle: "medium" })}${r.resolution_note ? ` · ${r.resolution_note}` : ""}`
                    : ""}
                </span>
                <RiskActions id={r.id} status={r.status} title={r.title} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
