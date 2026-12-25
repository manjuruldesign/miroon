import Link from "next/link";
import { cn } from "@/lib/cn";
import { Badge } from "@/components/ui/badge";
import { CardTitle, FCARD, TextLink } from "@/components/admin/finance/ui";
import { complianceDue, documentChecklist, getIncomeTaxSummary, getTaxProfile, listIncomeRules, listVatReturns, listVatRules, outputVatByOrder } from "@/lib/finance/tax-queries";
import { listPurchaseVat } from "@/lib/finance/vat";
import { SectionCards, type SectionCard } from "@/components/admin/finance/section-cards";
import { RouteDrawer } from "@/components/admin/route-drawer";
import IncomeTaxPage from "./income/page";
import VatPage from "./vat/page";
import CompliancePage from "./calendar/page";
import TaxDocumentsPage from "./documents/page";
import TaxReportsPage from "./reports/page";
import TaxProfilePage from "./profile/page";
import TaxRulesPage from "./rules/page";
import { Calculator, Calendar, Chart, DocumentText, MoneySend, Profile, Receipt21, ReceiptText, Setting2 } from "@/lib/iconsax";
import { getAccountBalances } from "@/lib/finance/queries";
import { DOC_TYPE_LABEL, STRUCTURE_LABEL, VAT_STATUS_LABEL, taxYearLabel } from "@/lib/finance/tax";
import { formatTaka } from "@/lib/finance/types";
import { dhakaToday, fmtDate } from "@/lib/finance/period";

export default async function TaxOverviewPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const today = dhakaToday();
  const monthStart = `${today.slice(0, 7)}-01`;
  const [profile, income, due, balances, returns, purchases, sales, vatRules, incomeRules] = await Promise.all([
    getTaxProfile(),
    getIncomeTaxSummary(),
    complianceDue(),
    getAccountBalances(today),
    listVatReturns(),
    listPurchaseVat(),
    outputVatByOrder(monthStart, today),
    listVatRules(),
    listIncomeRules(),
  ]);
  const checklist = await documentChecklist(income.taxYear);
  const vatPayable = balances.find((a) => a.code === "2200")?.balance ?? 0;
  const taxPayable = balances.find((a) => a.code === "2100")?.balance ?? 0;
  const missingProfile = [
    !profile.businessName && "business name",
    !profile.tin && "e-TIN",
    !profile.tradeLicenseNo && "trade license number",
    profile.vatStatus === "vat_registered" && !profile.bin && "BIN",
  ].filter(Boolean) as string[];
  const done = checklist.filter((c) => c.present).length;
  const purchaseAttention = purchases.filter((p) => p.status === "not_assessed" || p.status === "pending").length;
  const overdue = due.filter((d) => d.overdue).length;
  const vatOn = profile.vatStatus === "vat_registered";

  // Single-screen pages open in a drawer over this page; Purchase and Sales VAT are lists and stay full pages.
  const p = Promise.resolve(sp as Record<string, string>);
  const VIEWS: Record<string, { title: string; description: string; node: React.ReactNode; wide?: boolean }> = {
    income: { title: "Income tax", description: "Year-to-date estimate and payments", node: <IncomeTaxPage searchParams={p} />, wide: true },
    vat: { title: "VAT", description: "VAT position and monthly returns", node: <VatPage />, wide: true },
    calendar: { title: "Calendar", description: "Deadlines and reminders", node: <CompliancePage /> },
    documents: { title: "Documents", description: "Certificates, invoices and returns", node: <TaxDocumentsPage searchParams={p} />, wide: true },
    reports: { title: "Reports", description: "Tax summaries to export", node: <TaxReportsPage searchParams={p} />, wide: true },
    profile: { title: "Tax profile", description: "e-TIN, BIN and business details", node: <TaxProfilePage /> },
    rules: { title: "Tax rules", description: "Rates from your accountant", node: <TaxRulesPage />, wide: true },
  };
  const openView = sp.view ? VIEWS[sp.view] : undefined;

  const cards: SectionCard[] = [
    {
      href: "/admin/finance/tax?view=income",
      title: "Income tax",
      description: "Estimate and payments.",
      icon: Chart,
      stat: income.remaining === null ? "Add rates to estimate" : income.remaining < 0 ? `${formatTaka(-income.remaining)} paid above estimate` : `${formatTaka(income.remaining)} estimated to pay`,
      alert: income.remaining === null,
    },
    { href: "/admin/finance/tax?view=vat", title: "VAT", description: "Position and returns.", icon: MoneySend, stat: vatOn ? `${formatTaka(vatPayable)} payable` : "Not VAT registered" },
    {
      href: "/admin/finance/tax/purchases",
      title: "Purchase VAT",
      description: "Input VAT per purchase.",
      icon: Receipt21,
      stat: purchaseAttention ? `${purchaseAttention} need attention` : `${purchases.length} assessed`,
      alert: purchaseAttention > 0,
    },
    {
      href: "/admin/finance/tax/sales",
      title: "Sales VAT",
      description: "Output VAT per order.",
      icon: ReceiptText,
      stat: `${formatTaka(sales.reduce((a, r) => a + r.vat, 0))} this month`,
      alert: sales.some((r) => !r.covered),
    },
    {
      href: "/admin/finance/tax?view=calendar",
      title: "Calendar",
      description: "Deadlines and reminders.",
      icon: Calendar,
      stat: overdue ? `${overdue} overdue` : due.length ? `${due.length} coming up` : "Nothing due soon",
      alert: overdue > 0,
    },
    { href: "/admin/finance/tax?view=documents", title: "Documents", description: "Certificates and invoices.", icon: DocumentText, stat: `${done} of ${checklist.length} on file`, alert: done < checklist.length },
    { href: "/admin/finance/tax?view=reports", title: "Reports", description: "Summaries to export.", icon: Calculator },
    {
      href: "/admin/finance/tax?view=profile",
      title: "Tax profile",
      description: "e-TIN, BIN and licence.",
      icon: Profile,
      stat: missingProfile.length ? `${missingProfile.length} missing` : "Complete",
      alert: missingProfile.length > 0,
    },
    {
      href: "/admin/finance/tax?view=rules",
      title: "Tax rules",
      description: "Income tax and VAT rates.",
      icon: Setting2,
      stat: `${incomeRules.length + vatRules.length} rule${incomeRules.length + vatRules.length === 1 ? "" : "s"}`,
      alert: incomeRules.length + vatRules.length === 0,
    },
  ];

  return (
    <div className="flex flex-col gap-[var(--spacing-lg)]">
      <SectionCards label="Tax and compliance pages" cards={cards} />

      <h2 className="mt-[var(--spacing-md)] text-[length:var(--text-lg)] font-medium text-[var(--color-text-primary)]">At a glance</h2>
      {missingProfile.length ? (
        <section className={cn(FCARD, "flex-row flex-wrap items-center justify-between")}>
          <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">Your tax profile is missing the {missingProfile.join(", ")}.</p>
          <TextLink href="/admin/finance/tax?view=profile">Complete tax profile</TextLink>
        </section>
      ) : null}

      <div className="grid grid-cols-1 gap-[var(--spacing-lg)] xl:grid-cols-3">
        <section className={cn(FCARD, "xl:col-span-2")}>
          <CardTitle action={<TextLink href="/admin/finance/tax?view=income">Details</TextLink>}>Income tax · {taxYearLabel(income.taxYear)}</CardTitle>
          <p className="-mt-[var(--spacing-md)] text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
            {fmtDate(income.from)} – {fmtDate(income.asOf)}
          </p>
          {income.rule ? (
            <dl className="grid grid-cols-2 gap-[var(--spacing-lg)] md:grid-cols-4">
              {[
                ["Taxable income (est.)", formatTaka(income.taxableIncome)],
                ["Estimated tax", formatTaka(income.estimatedTax ?? 0)],
                ["Paid and deducted", formatTaka(income.credits)],
                [income.remaining !== null && income.remaining < 0 ? "Paid above estimate" : "Estimated still to pay", formatTaka(Math.abs(income.remaining ?? 0))],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-[length:var(--text-xs)] text-[var(--color-text-secondary)]">{k}</dt>
                  <dd className="text-[length:var(--text-lg)] font-medium tabular-nums text-[var(--color-text-primary)]">{v}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
              No estimate yet.{" "}
              <Link href="/admin/finance/tax?view=rules" className="font-medium text-[var(--color-brand-text)] hover:underline">
                Add the rates from your accountant
              </Link>
              .
            </p>
          )}
          <div className="flex flex-wrap gap-[var(--spacing-md)]">
            {income.confirmedTax !== null ? <Badge tone="success">Confirmed: {formatTaka(income.confirmedTax)}</Badge> : <Badge tone="neutral">Estimate, not confirmed</Badge>}
            {income.rule && !income.rule.reviewed_by_accountant ? <Badge tone="warning">Rule not reviewed by an accountant</Badge> : null}
            {taxPayable > 0 ? <Badge tone="warning">Income tax payable {formatTaka(taxPayable)}</Badge> : null}
          </div>
        </section>

        <section className={FCARD}>
          <CardTitle action={<TextLink href="/admin/finance/tax?view=profile">Edit</TextLink>}>Business</CardTitle>
          <dl className="flex flex-col gap-[var(--spacing-md)] text-[length:var(--text-sm)]">
            {[
              ["Structure", STRUCTURE_LABEL[profile.structure]],
              ["e-TIN", profile.tin || "—"],
              ["Trade license", profile.tradeLicenseNo || "—"],
              ["VAT", VAT_STATUS_LABEL[profile.vatStatus]],
              ["BIN", profile.bin || "—"],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-[var(--spacing-md)]">
                <dt className="text-[var(--color-text-secondary)]">{k}</dt>
                <dd className="text-right text-[var(--color-text-primary)]">{v}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      <div className="grid grid-cols-1 gap-[var(--spacing-lg)] xl:grid-cols-3">
        <section className={FCARD}>
          <CardTitle action={<TextLink href="/admin/finance/tax?view=calendar">Calendar</TextLink>}>Coming up</CardTitle>
          {due.length === 0 ? (
            <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">Nothing due soon.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-[var(--color-border-subtle)]">
              {due.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-[var(--spacing-md)] py-[var(--spacing-md)] text-[length:var(--text-sm)]">
                  <span className="text-[var(--color-text-primary)]">{d.title}</span>
                  <Badge tone={d.overdue ? "error" : d.daysLeft <= 7 ? "warning" : "neutral"}>
                    {d.overdue ? `${-d.daysLeft} days overdue` : d.daysLeft === 0 ? "Due today" : `${fmtDate(d.due_date, { day: "numeric", month: "short" })} · ${d.daysLeft} days`}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={FCARD}>
          <CardTitle action={<TextLink href="/admin/finance/tax?view=vat">VAT</TextLink>}>VAT</CardTitle>
          {profile.vatStatus !== "vat_registered" ? (
            <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
              {VAT_STATUS_LABEL[profile.vatStatus]}.
            </p>
          ) : (
            <dl className="flex flex-col gap-[var(--spacing-md)] text-[length:var(--text-sm)]">
              <div className="flex justify-between">
                <dt className="text-[var(--color-text-secondary)]">VAT payable (ledger)</dt>
                <dd className="tabular-nums text-[var(--color-text-primary)]">{formatTaka(vatPayable)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--color-text-secondary)]">Latest return</dt>
                <dd className="text-[var(--color-text-primary)]">{returns[0] ? `${fmtDate(returns[0].period_month, { month: "short", year: "numeric" })} · ${returns[0].status}` : "None yet"}</dd>
              </div>
            </dl>
          )}
        </section>

        <section className={FCARD}>
          <CardTitle action={<TextLink href="/admin/finance/tax?view=documents">Documents</TextLink>}>
            Document checklist · {done}/{checklist.length}
          </CardTitle>
          <ul className="flex flex-col gap-[var(--spacing-xs)] text-[length:var(--text-sm)]">
            {checklist.map((c) => (
              <li key={c.type} className="flex items-center justify-between">
                <span className={c.present ? "text-[var(--color-text-primary)]" : "text-[var(--color-text-secondary)]"}>{DOC_TYPE_LABEL[c.type]}</span>
                <Badge tone={c.present ? "success" : "neutral"}>{c.present ? "On file" : "Missing"}</Badge>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">Estimates only. Confirm with your accountant.</p>

      {openView ? (
        <RouteDrawer title={openView.title} description={openView.description} closeHref="/admin/finance/tax" size={openView.wide ? "wide" : "default"}>
          {openView.node}
        </RouteDrawer>
      ) : null}
    </div>
  );
}
