import "server-only";
import { createClient } from "@/lib/supabase/server";
import { dhakaToday, daysBetween } from "@/lib/finance/period";
import { fromPaisa, isMoneyAccount, toPaisa } from "@/lib/finance/types";

export const NO_COURIER = "Courier not set";

export interface CodOrder {
  orderId: string;
  orderNo: number;
  courier: string;
  tracking: string | null;
  customer: string | null;
  total: number;
  collected: number;
  writtenOff: number;
  outstanding: number;
  deliveredOn: string;
  ageDays: number;
}

export interface CourierSummary {
  courier: string;
  orders: number;
  outstanding: number;
  oldestDays: number;
  over14: number;
}

export interface CodSettlementRow {
  id: string;
  courier: string;
  settledOn: string;
  reference: string | null;
  collected: number;
  fee: number;
  writtenOff: number;
  received: number;
  depositTo: string;
  orders: number;
  entryId: string;
  entryNo: number | null;
  reversed: boolean;
}

export interface CodReconciliation {
  open: CodOrder[];
  couriers: CourierSummary[];
  settlements: CodSettlementRow[];
  totals: { outstanding: number; openOrders: number; collected: number; fees: number; writtenOff: number; feeRate: number | null };
  /** Ledger view: what 1050 COD clearing holds vs what the matched orders say is owed. */
  clearingBalance: number;
  unmatchedCleared: number;
  depositAccounts: { id: string; name: string }[];
}

const money = (n: number) => fromPaisa(toPaisa(n));

export async function getCodReconciliation(): Promise<CodReconciliation> {
  const supabase = await createClient();
  const today = dhakaToday();

  const [ordersRes, settlementsRes, accountsRes, clearingRes] = await Promise.all([
    supabase.rpc("fin_cod_orders"),
    supabase
      .from("fin_cod_settlements")
      .select("id, courier, settled_on, reference, collected, fee, written_off, received, entry_id, deposit_account_id, fin_cod_settlement_lines(id)")
      .order("settled_on", { ascending: false })
      .limit(100),
    supabase.from("fin_accounts").select("id, code, name, type, subtype, is_active").order("sort_order"),
    supabase
      .from("fin_entry_lines")
      .select("debit, credit, fin_accounts!inner(code), fin_entries!inner(status, kind, id, reverses_entry_id)")
      .eq("fin_accounts.code", "1050")
      .eq("fin_entries.status", "posted"),
  ]);
  if (ordersRes.error) throw new Error(ordersRes.error.message);
  if (settlementsRes.error) throw new Error(settlementsRes.error.message);

  const open: CodOrder[] = (ordersRes.data ?? [])
    .filter((o) => Number(o.outstanding) > 0.004)
    .map((o) => ({
      orderId: o.order_id,
      orderNo: Number(o.order_no),
      courier: o.courier?.trim() || NO_COURIER,
      tracking: o.tracking_number,
      customer: o.customer_name,
      total: Number(o.total),
      collected: Number(o.collected),
      writtenOff: Number(o.written_off),
      outstanding: Number(o.outstanding),
      deliveredOn: o.delivered_on,
      ageDays: Math.max(0, daysBetween(o.delivered_on, today)),
    }))
    .sort((a, b) => b.ageDays - a.ageDays || a.orderNo - b.orderNo);

  const byCourier = new Map<string, CourierSummary>();
  for (const o of open) {
    const c = byCourier.get(o.courier) ?? { courier: o.courier, orders: 0, outstanding: 0, oldestDays: 0, over14: 0 };
    c.orders += 1;
    c.outstanding = money(c.outstanding + o.outstanding);
    c.oldestDays = Math.max(c.oldestDays, o.ageDays);
    if (o.ageDays > 14) c.over14 = money(c.over14 + o.outstanding);
    byCourier.set(o.courier, c);
  }

  const accounts = accountsRes.data ?? [];
  const accName = new Map(accounts.map((a) => [a.id, a.name]));

  const entryIds = (settlementsRes.data ?? []).map((s) => s.entry_id);
  const [entriesRes, reversalsRes] = entryIds.length
    ? await Promise.all([
        supabase.from("fin_entries").select("id, entry_no").in("id", entryIds),
        supabase.from("fin_entries").select("reverses_entry_id").in("reverses_entry_id", entryIds),
      ])
    : [{ data: [] as { id: string; entry_no: number }[] }, { data: [] as { reverses_entry_id: string | null }[] }];
  const entryNo = new Map((entriesRes.data ?? []).map((e) => [e.id, e.entry_no]));
  const reversed = new Set((reversalsRes.data ?? []).map((r) => r.reverses_entry_id));

  const settlements: CodSettlementRow[] = (settlementsRes.data ?? []).map((s) => ({
    id: s.id,
    courier: s.courier,
    settledOn: s.settled_on,
    reference: s.reference,
    collected: Number(s.collected),
    fee: Number(s.fee),
    writtenOff: Number(s.written_off),
    received: Number(s.received),
    depositTo: accName.get(s.deposit_account_id) ?? "-",
    orders: Array.isArray(s.fin_cod_settlement_lines) ? s.fin_cod_settlement_lines.length : 0,
    entryId: s.entry_id,
    entryNo: entryNo.get(s.entry_id) ?? null,
    reversed: reversed.has(s.entry_id),
  }));

  const active = settlements.filter((s) => !s.reversed);
  const collected = money(active.reduce((t, s) => t + s.collected, 0));
  const fees = money(active.reduce((t, s) => t + s.fee, 0));
  const writtenOff = money(active.reduce((t, s) => t + s.writtenOff, 0));

  // 1050 balance, and how much of it was cleared by lump-sum settlements recorded without picking orders.
  const matchedEntries = new Set(settlements.map((s) => s.entryId));
  let clearing = 0;
  let unmatched = 0;
  for (const l of clearingRes.data ?? []) {
    const amt = Number(l.debit) - Number(l.credit);
    clearing += amt;
    const e = l.fin_entries as unknown as { kind: string; id: string; reverses_entry_id: string | null };
    const isCod = e.kind === "cod_settlement" || (e.kind === "reversal" && e.reverses_entry_id !== null);
    const linked = matchedEntries.has(e.id) || (e.reverses_entry_id !== null && matchedEntries.has(e.reverses_entry_id));
    if (isCod && !linked) unmatched -= amt;
  }

  return {
    open,
    couriers: [...byCourier.values()].sort((a, b) => b.outstanding - a.outstanding),
    settlements,
    totals: {
      outstanding: money(open.reduce((t, o) => t + o.outstanding, 0)),
      openOrders: open.length,
      collected,
      fees,
      writtenOff,
      feeRate: collected > 0 ? fees / collected : null,
    },
    clearingBalance: money(clearing),
    unmatchedCleared: money(Math.max(0, unmatched)),
    depositAccounts: accounts
      .filter((a) => a.is_active && isMoneyAccount({ type: a.type as never, subtype: a.subtype as never }))
      .map((a) => ({ id: a.id, name: a.name })),
  };
}
