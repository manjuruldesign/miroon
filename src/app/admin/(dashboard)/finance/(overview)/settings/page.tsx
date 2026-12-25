import { FinanceSettingsForm } from "@/components/admin/finance/accounts-manager";
import { FCARD, PageHeader } from "@/components/admin/finance/ui";
import { getFinanceSettings } from "@/lib/finance/queries";

export default async function FinanceSettingsPage() {
  const settings = await getFinanceSettings();
  return (
    <div className="flex flex-col gap-[var(--spacing-2xl)]">
      <PageHeader title="Finance settings" description="Reporting year and alert limits" />
      <section className={FCARD}>
        <FinanceSettingsForm initial={settings} />
      </section>
    </div>
  );
}
