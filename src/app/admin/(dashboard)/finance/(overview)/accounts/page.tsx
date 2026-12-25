import Link from "next/link";
import { cn } from "@/lib/cn";
import { Add } from "@/lib/iconsax";
import { LinkButton } from "@/components/ui/button";
import { AddAccountForm, OpeningBalanceForm } from "@/components/admin/finance/accounts-manager";
import { CardTitle, FCARD, PageHeader } from "@/components/admin/finance/ui";
import { getAccountBalances } from "@/lib/finance/queries";
import { ACCOUNT_SUBTYPE_LABEL, formatTaka, isMoneyAccount, type AccountType } from "@/lib/finance/types";
import { dhakaToday } from "@/lib/finance/period";

const SECTIONS: { type: AccountType; title: string; hint: string }[] = [
  { type: "asset", title: "What the business owns", hint: "" },
  { type: "liability", title: "What the business owes", hint: "" },
  { type: "equity", title: "Owner's stake", hint: "" },
];

export default async function AccountsPage() {
  const today = dhakaToday();
  const balances = await getAccountBalances(today);
  const money = balances.filter((a) => isMoneyAccount(a) && a.is_active);
  const capital = balances.find((a) => a.code === "3000")?.balance ?? 0;
  const drawings = -(balances.find((a) => a.code === "3100")?.balance ?? 0);
  const opening = balances.find((a) => a.code === "3900")?.balance ?? 0;
  const assets = balances.filter((a) => a.type === "asset").reduce((s, a) => s + a.balance, 0);
  const liabilities = balances.filter((a) => a.type === "liability").reduce((s, a) => s + a.balance, 0);

  return (
    <div className="flex flex-col gap-[var(--spacing-2xl)]">
      <PageHeader
        title="Accounts and capital"
        description={`Balances as of today, ${today}`}
        actions={
          <>
            <LinkButton href="/admin/finance/transactions/new?kind=transfer" size="small" variant="secondary">
              Transfer
            </LinkButton>
            <LinkButton href="/admin/finance/transactions/new?kind=owner_capital" size="small">
              <Add size={18} color="currentColor" />
              Add capital
            </LinkButton>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-[var(--spacing-lg)] md:grid-cols-4">
        {[
          ["Owner capital put in", capital],
          ["Owner withdrawals", drawings],
          ["Opening balances", opening],
          ["Net worth (assets − liabilities)", assets - liabilities],
        ].map(([l, v]) => (
          <div key={l as string} className={cn(FCARD, "gap-[var(--spacing-xs)]")}>
            <span className="text-[length:var(--text-xs)] font-medium text-[var(--color-text-secondary)]">{l}</span>
            <span className="text-[length:var(--text-display-xs)] leading-[var(--leading-display-xs)] tabular-nums text-[var(--color-text-primary)]">{formatTaka(v as number)}</span>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-[var(--spacing-lg)] xl:grid-cols-3">
        <div className="flex flex-col gap-[var(--spacing-lg)] xl:col-span-2">
          {SECTIONS.map((sec) => {
            const rows = balances.filter((a) => a.type === sec.type && (a.balance !== 0 || isMoneyAccount(a)) && a.is_active);
            return (
              <section key={sec.type} className={FCARD}>
                <CardTitle>{sec.title}</CardTitle>
                <ul className="flex flex-col divide-y divide-[var(--color-border-subtle)]">
                  {rows.map((a) => (
                    <li key={a.id} className="flex items-center justify-between gap-[var(--spacing-lg)] py-[var(--spacing-md)] text-[length:var(--text-sm)]">
                      <div className="min-w-0">
                        <Link href={`/admin/finance/transactions?account=${a.id}`} className="text-[var(--color-text-primary)] hover:text-[var(--color-brand-text)]">
                          {a.name}
                        </Link>
                        <span className="block text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
                          {ACCOUNT_SUBTYPE_LABEL[a.subtype] ?? a.subtype}
                          {a.description ? ` · ${a.description}` : ""}
                        </span>
                      </div>
                      <span className={cn("shrink-0 tabular-nums", a.balance < 0 ? "text-[var(--color-status-error-text)]" : "text-[var(--color-text-primary)]")}>
                        {formatTaka(a.balance)}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
        <div className="flex flex-col gap-[var(--spacing-lg)]">
          <section className={FCARD}>
            <CardTitle>Opening balance</CardTitle>
            <OpeningBalanceForm accounts={money.map((a) => ({ id: a.id, name: a.name }))} today={today} />
          </section>
          <section className={FCARD}>
            <CardTitle>Add a money account</CardTitle>
            <AddAccountForm />
          </section>
        </div>
      </div>
    </div>
  );
}
