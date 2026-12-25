import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, DocumentText } from "@/lib/iconsax";
import { Badge } from "@/components/ui/badge";
import { EntryActions } from "@/components/admin/finance/entry-actions";
import { CardTitle, FCARD, TableShell, TD, TH, TR } from "@/components/admin/finance/ui";
import { getEntry } from "@/lib/finance/queries";
import { KIND_LABEL, entryNumber, formatTaka, type EntryKind } from "@/lib/finance/types";
import { fmtDate } from "@/lib/finance/period";

type LineRow = { id: string; account_id: string; debit: number; credit: number; memo: string | null; fin_accounts: { code: string; name: string; type: string } | null };
const one = <T,>(x: T | T[] | null | undefined): T | null => (Array.isArray(x) ? (x[0] ?? null) : (x ?? null));

export default async function TransactionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await getEntry(id);
  if (!data) notFound();
  const { entry: e, reversal, original, creatorName, attachmentUrl } = data;
  const lines = ((e.fin_entry_lines ?? []) as unknown as LineRow[]).map((l) => ({ ...l, fin_accounts: one(l.fin_accounts) }));
  const order = one(e.orders as { order_no: number } | null);
  const supplier = one(e.suppliers as { name: string } | null);
  const customer = one(e.customers as { full_name: string } | null);
  const totalDebit = lines.reduce((s, l) => s + Number(l.debit), 0);
  const label = entryNumber(e.entry_no);
  const canReverse = e.status === "posted" && e.source_type === "manual" && e.kind !== "reversal" && !reversal;

  const facts: [string, React.ReactNode][] = [
    ["Type", KIND_LABEL[e.kind as EntryKind]],
    ["Date", fmtDate(e.entry_date)],
    ["Amount", formatTaka(Number(e.amount))],
    ["Recorded", e.source_type === "manual" ? `${creatorName ?? "Owner"} · ${new Date(e.created_at).toLocaleString("en-GB", { timeZone: "Asia/Dhaka" })}` : "Automatically"],
  ];
  if (order) facts.push(["Order", <Link key="o" href={`/admin/orders/${e.order_id}`} className="text-[var(--color-brand-text)] hover:underline">#{order.order_no}</Link>]);
  if (e.source_type === "inventory_batch") facts.push(["Stock batch", <Link key="b" href={`/admin/inventory/${e.source_id}`} className="text-[var(--color-brand-text)] hover:underline">Open batch</Link>]);
  if (supplier) facts.push(["Supplier", supplier.name]);
  if (customer) facts.push(["Customer", <Link key="c" href={`/admin/customers/${e.customer_id}`} className="text-[var(--color-brand-text)] hover:underline">{customer.full_name}</Link>]);
  if (e.counterparty && !supplier) facts.push(["Paid to / from", e.counterparty]);
  if (e.payment_method) facts.push(["Payment method", e.payment_method]);
  if (e.reference) facts.push(["Reference", e.reference]);

  return (
    <div className="flex flex-col gap-[var(--spacing-2xl)]">
      <Link href="/admin/finance/transactions" className="inline-flex w-fit items-center gap-[var(--spacing-xs)] text-[length:var(--text-sm)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]">
        <ArrowLeft size={16} color="currentColor" />
        Transactions
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-[var(--spacing-lg)]">
        <div>
          <p className="text-[length:var(--text-sm)] text-[var(--color-text-tertiary)]">{label}</p>
          <h1 className="text-[length:var(--text-display-xs)] font-medium leading-[var(--leading-display-xs)] text-[var(--color-text-primary)]">{e.title}</h1>
          <div className="mt-[var(--spacing-md)] flex flex-wrap gap-[var(--spacing-md)]">
            {e.status === "draft" ? <Badge tone="neutral">Draft · not in reports</Badge> : reversal ? <Badge tone="warning">Reversed</Badge> : <Badge tone="success">Posted</Badge>}
            {e.source_type !== "manual" ? <Badge tone="neutral">Automatic</Badge> : null}
          </div>
        </div>
        <div className="flex flex-wrap gap-[var(--spacing-md)]">
          <EntryActions id={e.id} status={e.status as "draft" | "posted"} canReverse={canReverse} label={label} />
        </div>
      </div>

      {e.source_type !== "manual" ? (
        <p className="rounded-[var(--radius-2xl)] bg-[var(--color-bg-primary)] px-[var(--spacing-xl)] py-[var(--spacing-lg)] text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
          {e.source_type === "vat_return" ? (
            <>
              This entry follows its <Link href="/admin/finance/tax/vat" className="text-[var(--color-brand-text)] hover:underline">VAT return</Link>. Edit the return and the ledger posts the difference.
            </>
          ) : (
            <>
              This entry follows its {e.source_type === "order" ? "order" : "stock batch"}. To correct it, change the {e.source_type === "order" ? "order (status, payment or refund)" : "batch"} and the ledger adjusts itself with a new entry.
            </>
          )}
        </p>
      ) : null}
      {reversal ? (
        <p className="rounded-[var(--radius-2xl)] bg-[var(--color-bg-primary)] px-[var(--spacing-xl)] py-[var(--spacing-lg)] text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
          Reversed on {fmtDate(reversal.entry_date)} by{" "}
          <Link href={`/admin/finance/transactions/${reversal.id}`} className="text-[var(--color-brand-text)] hover:underline">
            {entryNumber(reversal.entry_no)}
          </Link>
          {reversal.reversal_reason ? ` · ${reversal.reversal_reason}` : ""}
        </p>
      ) : null}
      {original ? (
        <p className="rounded-[var(--radius-2xl)] bg-[var(--color-bg-primary)] px-[var(--spacing-xl)] py-[var(--spacing-lg)] text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
          Reverses{" "}
          <Link href={`/admin/finance/transactions/${original.id}`} className="text-[var(--color-brand-text)] hover:underline">
            {entryNumber(original.entry_no)}
          </Link>
          {e.reversal_reason ? ` · ${e.reversal_reason}` : ""}
        </p>
      ) : null}

      <div className="grid grid-cols-1 gap-[var(--spacing-lg)] lg:grid-cols-3">
        <section className={`${FCARD} lg:col-span-1`}>
          <CardTitle>Details</CardTitle>
          <dl className="flex flex-col gap-[var(--spacing-md)] text-[length:var(--text-sm)]">
            {facts.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-[var(--spacing-lg)]">
                <dt className="text-[var(--color-text-secondary)]">{k}</dt>
                <dd className="text-right text-[var(--color-text-primary)]">{v}</dd>
              </div>
            ))}
          </dl>
          {e.notes ? <p className="whitespace-pre-wrap border-t border-[var(--color-border-subtle)] pt-[var(--spacing-md)] text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">{e.notes}</p> : null}
          {attachmentUrl ? (
            <a href={attachmentUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-[var(--spacing-xs)] text-[length:var(--text-sm)] font-medium text-[var(--color-brand-text)] hover:underline">
              <DocumentText size={16} color="currentColor" />
              Open receipt
            </a>
          ) : null}
        </section>

        <section className="flex flex-col gap-[var(--spacing-md)] lg:col-span-2">
          <CardTitle>Ledger lines</CardTitle>
          <TableShell>
            <thead>
              <tr className="border-b border-[var(--color-border-default)]">
                <th className={TH}>Account</th>
                <th className={`${TH} text-right`}>Debit</th>
                <th className={`${TH} text-right`}>Credit</th>
              </tr>
            </thead>
            <tbody>
              {lines.map((l) => (
                <tr key={l.id} className={TR}>
                  <td className={TD}>
                    <Link href={`/admin/finance/transactions?account=${l.account_id}`} className="text-[var(--color-text-primary)] hover:text-[var(--color-brand-text)]">
                      {l.fin_accounts?.name ?? "Account"}
                    </Link>
                    {l.memo ? <span className="block text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">{l.memo}</span> : null}
                  </td>
                  <td className={`${TD} text-right tabular-nums`}>{Number(l.debit) ? formatTaka(Number(l.debit)) : ""}</td>
                  <td className={`${TD} text-right tabular-nums`}>{Number(l.credit) ? formatTaka(Number(l.credit)) : ""}</td>
                </tr>
              ))}
              <tr className="font-medium">
                <td className={`${TD} text-[var(--color-text-primary)]`}>Total</td>
                <td className={`${TD} text-right tabular-nums text-[var(--color-text-primary)]`}>{formatTaka(totalDebit)}</td>
                <td className={`${TD} text-right tabular-nums text-[var(--color-text-primary)]`}>{formatTaka(lines.reduce((s, l) => s + Number(l.credit), 0))}</td>
              </tr>
            </tbody>
          </TableShell>
        </section>
      </div>
    </div>
  );
}
