import { TaxProfileForm } from "@/components/admin/finance/tax-forms";
import { FCARD, TextLink } from "@/components/admin/finance/ui";
import { getTaxProfile } from "@/lib/finance/tax-queries";
import { getFinanceSettings } from "@/lib/finance/queries";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export default async function TaxProfilePage() {
  const [profile, settings] = await Promise.all([getTaxProfile(), getFinanceSettings()]);
  return (
    <section className={FCARD}>
      <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
        Fiscal (income) year starts in {MONTHS[settings.fiscalYearStartMonth - 1]}. <TextLink href="/admin/finance/settings">Change in finance settings</TextLink>
      </p>
      <TaxProfileForm initial={profile} />
    </section>
  );
}
