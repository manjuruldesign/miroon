import Link from "next/link";
import { Add, Profile2User } from "@/lib/iconsax";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { EmptyState } from "@/components/admin/empty-state";
import { RouteDrawer } from "@/components/admin/route-drawer";
import { ListBody, ListPagination, paginate } from "@/components/admin/list-frame";
import { MetricTile, PageHeader, TD, TH, TR } from "@/components/admin/finance/ui";
import { getSupplierBalances, getSupplierHistory, type SupplierFinanceRow } from "@/lib/finance/suppliers";
import { PURCHASE_VAT_STATUS } from "@/lib/finance/vat";
import { entryNumber, formatTaka } from "@/lib/finance/types";
import { fmtDate } from "@/lib/finance/period";

const BASE = "/admin/finance/suppliers";

export default async function SupplierFinancePage({ searchParams }: { searchParams: Promise<{ page?: string; supplier?: string }> }) {
  const sp = await searchParams;
  const all = await getSupplierBalances();
  const { page, pages, total, rows } = paginate(all, sp.page);
  const closeHref = sp.page ? `${BASE}?page=${sp.page}` : BASE;
  const selected = sp.supplier ? (all.find((r) => r.id === sp.supplier) ?? null) : null;
  const sum = (k: "purchases" | "paid" | "outstanding" | "advance") => all.reduce((s, r) => s + r[k], 0);

  return (
    <div className="flex flex-col gap-[var(--spacing-2xl)]">
      <PageHeader
        title="Suppliers"
        description="Purchases, payments and what you owe"
        actions={
          <LinkButton href={`/admin/finance/transactions/new?kind=supplier_payment&back=${encodeURIComponent(BASE)}`} size="small">
            <Add size={18} color="currentColor" />
            Pay a supplier
          </LinkButton>
        }
      />
      <div className="grid grid-cols-2 gap-[var(--spacing-md)] xl:grid-cols-4">
        <MetricTile label="Purchases" value={formatTaka(sum("purchases"))} hint="All time, at landed cost" />
        <MetricTile label="Paid" value={formatTaka(sum("paid"))} />
        <MetricTile label="Outstanding" value={formatTaka(sum("outstanding"))} hint="Owed to suppliers" />
        <MetricTile label="Advances" value={formatTaka(sum("advance"))} hint="Paid ahead of stock" />
      </div>
      <section className="overflow-hidden rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)]">
        <ListBody empty={all.length === 0}>
          {all.length === 0 ? (
            <EmptyState icon={Profile2User} title="No suppliers yet" description="Add a supplier when you receive stock in Inventory." actionLabel="Receive stock" actionHref="/admin/inventory/new" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left">
                <thead>
                  <tr className="border-b border-[var(--color-border-default)]">
                    <th className={TH}>Supplier</th>
                    <th className={`${TH} text-right`}>Batches</th>
                    <th className={`${TH} text-right`}>Purchases</th>
                    <th className={`${TH} text-right`}>Paid</th>
                    <th className={`${TH} text-right`}>Outstanding</th>
                    <th className={`${TH} text-right`}>Advance</th>
                    <th className={TH}>Last purchase</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id ?? "none"} className={TR}>
                      <td className={TD}>
                        {r.id ? (
                          <Link href={`${BASE}?${new URLSearchParams({ ...(sp.page ? { page: sp.page } : {}), supplier: r.id })}`} scroll={false} className="font-medium text-[var(--color-text-primary)] hover:text-[var(--color-brand-text)]">
                            {r.name}
                          </Link>
                        ) : (
                          <span className="text-[var(--color-text-secondary)]">{r.name}</span>
                        )}
                      </td>
                      <td className={`${TD} text-right tabular-nums`}>{r.batches}</td>
                      <td className={`${TD} text-right tabular-nums`}>{formatTaka(r.purchases)}</td>
                      <td className={`${TD} text-right tabular-nums`}>{formatTaka(r.paid)}</td>
                      <td className={`${TD} text-right tabular-nums text-[var(--color-text-primary)]`}>{formatTaka(r.outstanding)}</td>
                      <td className={`${TD} text-right tabular-nums`}>{r.advance > 0 ? formatTaka(r.advance) : "—"}</td>
                      <td className={`${TD} whitespace-nowrap`}>{r.lastPurchase ? fmtDate(r.lastPurchase) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </ListBody>
        <ListPagination page={page} pages={pages} total={total} noun="supplier" hrefFor={(n) => `${BASE}?page=${n}`} />
      </section>
      {selected?.id ? (
        <RouteDrawer title={selected.name} description={selected.phone ?? undefined} closeHref={closeHref}>
          <SupplierDetail s={selected} />
        </RouteDrawer>
      ) : null}
    </div>
  );
}

const H3 = "text-[length:var(--text-md)] font-medium text-[var(--color-text-primary)]";

async function SupplierDetail({ s }: { s: SupplierFinanceRow }) {
  const { purchases, payments } = await getSupplierHistory(s.id!);
  const invoices = purchases.filter((p) => p.invoiceNo);
  return (
    <div className="flex flex-col gap-[var(--spacing-2xl)]">
      <dl className="grid grid-cols-2 gap-[var(--spacing-md)] @xl:grid-cols-4">
        {(
          [
            ["Purchases", s.purchases],
            ["Paid", s.paid],
            ["Outstanding", s.outstanding],
            ["Advance", s.advance],
          ] as const
        ).map(([k, v]) => (
          <div key={k} className="flex flex-col gap-[var(--spacing-xxs)] rounded-[var(--radius-xl)] bg-[var(--color-bg-secondary)] p-[var(--spacing-md)]">
            <dt className="text-[length:var(--text-xs)] text-[var(--color-text-secondary)]">{k}</dt>
            <dd className="text-[length:var(--text-sm)] font-medium tabular-nums text-[var(--color-text-primary)]">{formatTaka(v)}</dd>
          </div>
        ))}
      </dl>
      {s.outstanding > 0 ? (
        <LinkButton
          href={`/admin/finance/transactions/new?kind=supplier_payment&supplier=${s.id}&amount=${s.outstanding}&back=${encodeURIComponent(`${BASE}?supplier=${s.id}`)}`}
          size="small"
          className="w-fit"
        >
          Pay {formatTaka(s.outstanding)}
        </LinkButton>
      ) : null}

      <section className="flex flex-col gap-[var(--spacing-md)]">
        <h3 className={H3}>Purchase history</h3>
        {purchases.length === 0 ? (
          <p className="text-[length:var(--text-sm)] text-[var(--color-text-tertiary)]">No stock received from this supplier.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-[var(--color-border-subtle)] text-[length:var(--text-sm)]">
            {purchases.map((p) => (
              <li key={p.batchId} className="flex flex-wrap items-center justify-between gap-[var(--spacing-md)] py-[var(--spacing-md)]">
                <span className="flex flex-col">
                  <Link href={`/admin/inventory?batch=${p.batchId}`} className="font-medium text-[var(--color-text-primary)] hover:text-[var(--color-brand-text)]">
                    {p.ref} · {p.product}
                  </Link>
                  <span className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
                    {fmtDate(p.date)} · {p.qty} units
                  </span>
                </span>
                <span className="flex items-center gap-[var(--spacing-md)]">
                  <span className="tabular-nums text-[var(--color-text-primary)]">{formatTaka(p.purchaseAmount)}</span>
                  <Link href={`/admin/finance/tax/purchases?batch=${p.batchId}&period=custom&from=${p.date}&to=${p.date}`}>
                    <Badge tone={PURCHASE_VAT_STATUS[p.status].tone}>{PURCHASE_VAT_STATUS[p.status].label}</Badge>
                  </Link>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-[var(--spacing-md)]">
        <h3 className={H3}>Payment history</h3>
        {payments.length === 0 ? (
          <p className="text-[length:var(--text-sm)] text-[var(--color-text-tertiary)]">No payments recorded.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-[var(--color-border-subtle)] text-[length:var(--text-sm)]">
            {payments.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-[var(--spacing-md)] py-[var(--spacing-md)]">
                <span className="flex flex-col">
                  <Link href={`/admin/finance/transactions/${p.id}`} className="font-medium text-[var(--color-text-primary)] hover:text-[var(--color-brand-text)]">
                    {p.title}
                  </Link>
                  <span className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
                    {entryNumber(p.entryNo)} · {fmtDate(p.date)}
                    {p.reference ? ` · ${p.reference}` : ""}
                  </span>
                </span>
                <span className="flex items-center gap-[var(--spacing-md)]">
                  <span className={`tabular-nums ${p.reversed ? "text-[#99A0AE] line-through" : "text-[var(--color-text-primary)]"}`}>{formatTaka(p.amount)}</span>
                  {p.reversed ? <Badge tone="warning">Reversed</Badge> : null}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-[var(--spacing-md)]">
        <h3 className={H3}>Tax invoices</h3>
        {invoices.length === 0 ? (
          <p className="text-[length:var(--text-sm)] text-[var(--color-text-tertiary)]">No VAT invoices yet.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-[var(--color-border-subtle)] text-[length:var(--text-sm)]">
            {invoices.map((p) => (
              <li key={p.batchId} className="flex items-center justify-between gap-[var(--spacing-md)] py-[var(--spacing-md)]">
                <span className="flex flex-col">
                  <span className="font-medium text-[var(--color-text-primary)]">Invoice {p.invoiceNo}</span>
                  <span className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
                    {p.invoiceDate ? fmtDate(p.invoiceDate) : "No date"} · {p.ref}
                  </span>
                </span>
                <span className="text-right">
                  <span className="block tabular-nums text-[var(--color-text-primary)]">VAT {formatTaka(p.vatAmount)}</span>
                  <span className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">Eligible {formatTaka(p.eligibleInput)}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
