import "server-only";
import { formatTaka, type FinanceSettings } from "@/lib/finance/types";
import type { Pnl, PositionSnapshot } from "@/lib/finance/queries";

export type Severity = "critical" | "high" | "medium" | "low";

export interface FinanceAlert {
  id: string;
  severity: Severity;
  title: string;
  description: string;
  impact: number | null;
  action: { label: string; href: string } | null;
  source: string;
}

export const SEVERITY_ORDER: Severity[] = ["critical", "high", "medium", "low"];

/**
 * Rule-based alerts from real ledger and stock figures. Nothing here is estimated or invented:
 * each alert states what it compared and where the numbers come from.
 */
export function buildAlerts(input: {
  today: PositionSnapshot;
  current: Pnl;
  previous: Pnl;
  periodLabel: string;
  prevLabel: string;
  settings: FinanceSettings;
  stockValuation: number;
  drafts: number;
  partialOrders: number;
  compliance?: { id: string; title: string; due_date: string; overdue: boolean; daysLeft: number }[];
}): FinanceAlert[] {
  const { today, current, previous, settings } = input;
  const out: FinanceAlert[] = [];

  if (today.availableCash < 0) {
    out.push({
      id: "negative-cash",
      severity: "critical",
      title: "Your money accounts show a negative balance",
      description: "Payments recorded are more than the money recorded in. This usually means opening balances haven't been entered yet.",
      impact: today.availableCash,
      action: { label: "Enter opening balances", href: "/admin/finance/accounts" },
      source: "Ledger balances of bank, cash, bKash, Nagad and gateway accounts, today.",
    });
  } else if (settings.minCashReserve > 0 && today.availableCash < settings.minCashReserve) {
    out.push({
      id: "cash-reserve",
      severity: "critical",
      title: "Cash is below your minimum reserve",
      description: `Available cash is ${formatTaka(today.availableCash)} against a reserve of ${formatTaka(settings.minCashReserve)}.`,
      impact: today.availableCash - settings.minCashReserve,
      action: { label: "See cash flow", href: "/admin/finance/cash-flow" },
      source: "Ledger money accounts today vs. the reserve in Finance settings.",
    });
  }

  const variance = Math.round((today.inventory - input.stockValuation) * 100) / 100;
  if (Math.abs(variance) >= 1) {
    out.push({
      id: "inventory-variance",
      severity: "high",
      title: "Stock records and the ledger don't match",
      description: `The ledger values inventory at ${formatTaka(today.inventory)}, but stock on hand (incl. reserved) is worth ${formatTaka(input.stockValuation)}. Stock that left without a delivered order, such as a manual count change, isn't in the ledger yet.`,
      impact: variance,
      action: { label: "Review inventory value", href: "/admin/finance/inventory" },
      source: "Inventory account balance vs. remaining batch quantity × landed cost.",
    });
  }

  if (today.payables > 0) {
    out.push({
      id: "payables",
      severity: "medium",
      title: `${formatTaka(today.payables)} owed to suppliers`,
      description: "Stock received that hasn't been marked as paid. If you already paid, record the payment so cash and profit stay accurate.",
      impact: -today.payables,
      action: { label: "Record supplier payment", href: "/admin/finance/transactions/new?kind=supplier_payment" },
      source: "Supplier and other payables in the ledger.",
    });
  }

  if (today.pendingCod > 0) {
    out.push({
      id: "pending-cod",
      severity: "medium",
      title: `${formatTaka(today.pendingCod)} in COD is still with couriers`,
      description: "Cash collected on delivered COD orders that hasn't been settled to your account.",
      impact: today.pendingCod,
      action: { label: "Record COD settlement", href: "/admin/finance/cod" },
      source: "COD clearing account balance.",
    });
  }

  const gm = current.metrics.grossMargin;
  const pgm = previous.metrics.grossMargin;
  if (gm !== null && pgm !== null && pgm - gm >= 5) {
    out.push({
      id: "margin-drop",
      severity: "medium",
      title: "Gross margin fell",
      description: `Gross margin went from ${pgm.toFixed(1)}% (${input.prevLabel}) to ${gm.toFixed(1)}% (${input.periodLabel}).`,
      impact: null,
      action: { label: "Open profit & loss", href: "/admin/finance/profit-loss" },
      source: "Gross profit ÷ net sales, both periods.",
    });
  }

  const mp = current.metrics.marketingPct;
  if (settings.marketingCapPct && mp !== null && mp > settings.marketingCapPct) {
    out.push({
      id: "marketing-cap",
      severity: "medium",
      title: "Marketing spend is above your limit",
      description: `Marketing is ${mp.toFixed(1)}% of net sales this period; your limit is ${settings.marketingCapPct}%.`,
      impact: null,
      action: { label: "See expenses", href: "/admin/finance/expenses?group=operating" },
      source: "Marketing, Facebook ads and content production ÷ net sales.",
    });
  }

  for (const c of input.compliance ?? []) {
    out.push({
      id: `compliance-${c.id}`,
      severity: c.overdue ? "high" : c.daysLeft <= 7 ? "medium" : "low",
      title: c.overdue ? `Overdue: ${c.title}` : `${c.title} due ${c.daysLeft === 0 ? "today" : `in ${c.daysLeft} days`}`,
      description: `Due ${c.due_date}. Mark it done in the compliance calendar once it's handled.`,
      impact: null,
      action: { label: "Open calendar", href: "/admin/finance/tax/calendar" },
      source: "Compliance calendar dates you entered.",
    });
  }

  if (input.partialOrders > 0) {
    out.push({
      id: "partial-orders",
      severity: "low",
      title: `${input.partialOrders} order${input.partialOrders === 1 ? " is" : "s are"} partly paid`,
      description: "Orders don't store how much was paid, so partial payments aren't in the ledger. Mark them paid once the full amount is in.",
      impact: null,
      action: { label: "Open orders", href: "/admin/orders" },
      source: "Orders with payment status ‘partial’.",
    });
  }

  if (input.drafts > 0) {
    out.push({
      id: "drafts",
      severity: "low",
      title: `${input.drafts} draft transaction${input.drafts === 1 ? "" : "s"} not posted`,
      description: "Drafts don't count in any report until you post them.",
      impact: null,
      action: { label: "Review drafts", href: "/admin/finance/transactions?status=draft" },
      source: "Finance transactions with status draft.",
    });
  }

  return out.sort((a, b) => SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity));
}

export function healthFrom(alerts: FinanceAlert[]): { status: "healthy" | "attention" | "risk"; label: string } {
  if (alerts.some((a) => a.severity === "critical")) return { status: "risk", label: "At risk" };
  if (alerts.some((a) => a.severity === "high" || a.severity === "medium")) return { status: "attention", label: "Needs attention" };
  return { status: "healthy", label: "Healthy" };
}
