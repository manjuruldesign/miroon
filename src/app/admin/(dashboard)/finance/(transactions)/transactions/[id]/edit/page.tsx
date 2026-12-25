import { notFound, redirect } from "next/navigation";
import { EntryForm } from "@/components/admin/finance/entry-form";
import { getTaxProfile } from "@/lib/finance/tax-queries";
import { listCampaignOptions } from "@/lib/finance/queries";
import { recentTaxYears } from "@/lib/finance/tax";
import { dhakaToday } from "@/lib/finance/period";
import { FCARD, PageHeader } from "@/components/admin/finance/ui";
import { getFinanceSettings, getAccounts, getEntry, listSuppliers } from "@/lib/finance/queries";
import { initialFromEntry } from "@/lib/finance/form-initial";
import { entryNumber, MANUAL_KINDS } from "@/lib/finance/types";

export default async function EditTransactionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [data, accounts, suppliers, taxProfile, settings, campaigns] = await Promise.all([getEntry(id), getAccounts(), listSuppliers(), getTaxProfile(), getFinanceSettings(), listCampaignOptions()]);
  if (!data) notFound();
  const e = data.entry;
  if (e.status !== "draft" || e.source_type !== "manual" || !(MANUAL_KINDS as readonly string[]).includes(e.kind)) redirect(`/admin/finance/transactions/${id}`);
  const lines = (e.fin_entry_lines ?? []) as { account_id: string; debit: number; credit: number }[];
  return (
    <div className="flex flex-col gap-[var(--spacing-2xl)]">
      <PageHeader title={`Edit draft ${entryNumber(e.entry_no)}`} description="Post it or keep it as a draft" />
      <section className={FCARD}>
        <EntryForm initial={initialFromEntry(e, lines, accounts)} accounts={accounts} suppliers={suppliers} vatRegistered={taxProfile.vatStatus === "vat_registered"} taxYears={recentTaxYears(dhakaToday(), settings.fiscalYearStartMonth)} campaigns={campaigns} lockKind />
      </section>
    </div>
  );
}
