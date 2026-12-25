import { EntryForm } from "@/components/admin/finance/entry-form";
import { getTaxProfile } from "@/lib/finance/tax-queries";
import { listCampaignOptions } from "@/lib/finance/queries";
import { recentTaxYears } from "@/lib/finance/tax";
import { dhakaToday } from "@/lib/finance/period";
import { FCARD } from "@/components/admin/finance/ui";
import { getFinanceSettings, getAccounts, listSuppliers } from "@/lib/finance/queries";
import { blankInitial } from "@/lib/finance/form-initial";
import { RouteDrawer } from "@/components/admin/route-drawer";
import TransactionsPage from "../page";

export const metadata = { title: "Record transaction · Finance" };

export default async function NewTransactionPage({ searchParams }: { searchParams: Promise<{ kind?: string; back?: string; supplier?: string; amount?: string }> }) {
  const { kind, back, supplier, amount } = await searchParams;
  const [accounts, suppliers, taxProfile, settings, campaigns] = await Promise.all([getAccounts(), listSuppliers(), getTaxProfile(), getFinanceSettings(), listCampaignOptions()]);
  const returnTo = back && back.startsWith("/admin/finance") ? back : undefined;
  return (
    <>
      <TransactionsPage searchParams={Promise.resolve({})} />
      <RouteDrawer
        title="Record transaction"
        description="Expenses, payments, transfers and owner money"
        closeHref={returnTo ?? "/admin/finance/transactions"}
      >
        <section className={FCARD}>
          <EntryForm initial={{ ...blankInitial(kind), ...(supplier ? { supplierId: supplier } : {}), ...(amount && Number(amount) > 0 ? { amount } : {}) }} accounts={accounts} suppliers={suppliers} vatRegistered={taxProfile.vatStatus === "vat_registered"} taxYears={recentTaxYears(dhakaToday(), settings.fiscalYearStartMonth)} campaigns={campaigns} returnTo={returnTo} />
        </section>
      </RouteDrawer>
    </>
  );
}
