/**
 * Pricing maths, shared by the server (product cost list) and the calculator in the browser.
 *
 * Conventions:
 * - `price` is the selling price shown to customers. With VAT-inclusive pricing it already
 *   contains VAT; otherwise VAT is added on top at checkout.
 * - Net revenue is the price without VAT: the business's own income.
 * - Percentage costs (COD, gateway, return allowance) are charged on what the customer pays.
 * - Delivery the customer pays is income kept apart from delivery the business pays; only the
 *   shortfall (business-paid delivery above the customer charge) is a cost of the order.
 * - Per-order costs are spread over the units in a typical order.
 */
export interface CostProfile {
  packaging: number;
  outboundDelivery: number;
  customerDeliveryCharge: number;
  codFeePct: number;
  gatewayFeePct: number;
  marketingPerOrder: number;
  returnAllowancePct: number;
  otherPerUnit: number;
  targetMarginPct: number;
}

export const EMPTY_PROFILE: CostProfile = {
  packaging: 0,
  outboundDelivery: 0,
  customerDeliveryCharge: 0,
  codFeePct: 0,
  gatewayFeePct: 0,
  marketingPerOrder: 0,
  returnAllowancePct: 0,
  otherPerUnit: 0,
  targetMarginPct: 0,
};

export interface PricingInput extends CostProfile {
  /** Weighted average landed cost per unit: supplier cost, inbound delivery, duties and other procurement costs. */
  mainCost: number;
  price: number;
  vatRate: number;
  pricesIncludeVat: boolean;
  /** Units in a typical order, to spread per-order costs. At least 1. */
  unitsPerOrder: number;
}

export interface PricingResult {
  customerPays: number;
  netRevenue: number;
  vat: number;
  mainCost: number;
  packaging: number;
  delivery: number;
  paymentFees: number;
  marketing: number;
  returnAllowance: number;
  other: number;
  totalCost: number;
  profit: number;
  /** Profit ÷ net revenue, %. Null when there's no revenue. */
  marginPct: number | null;
  /** Lowest price (same VAT basis as `price`) that covers every cost. Null when percentage costs leave nothing to cover fixed ones. */
  breakEvenPrice: number | null;
  /** Price that earns the target margin. Null when the target is unreachable with these percentage costs. */
  recommendedPrice: number | null;
}

const r2 = (n: number) => Math.round(n * 100) / 100;

export function computePricing(i: PricingInput): PricingResult {
  const units = Math.max(1, i.unitsPerOrder || 1);
  const vatF = 1 + Math.max(0, i.vatRate) / 100;
  const customerPays = i.pricesIncludeVat ? i.price : i.price * vatF;
  const netRevenue = customerPays / vatF;
  const vat = customerPays - netRevenue;

  const packaging = i.packaging / units;
  const delivery = Math.max(0, i.outboundDelivery - i.customerDeliveryCharge) / units;
  const marketing = i.marketingPerOrder / units;
  const pct = (i.codFeePct + i.gatewayFeePct + i.returnAllowancePct) / 100;
  const paymentFees = (customerPays * (i.codFeePct + i.gatewayFeePct)) / 100;
  const returnAllowance = (customerPays * i.returnAllowancePct) / 100;
  const fixed = i.mainCost + packaging + delivery + marketing + i.otherPerUnit;
  const totalCost = fixed + paymentFees + returnAllowance;
  const profit = netRevenue - totalCost;

  // Net revenue n; customer pays n·vatF; profit = n − fixed − pct·n·vatF.
  const toPrice = (net: number) => (i.pricesIncludeVat ? net * vatF : net);
  const beDen = 1 - pct * vatF;
  const recDen = 1 - i.targetMarginPct / 100 - pct * vatF;

  return {
    customerPays: r2(customerPays),
    netRevenue: r2(netRevenue),
    vat: r2(vat),
    mainCost: r2(i.mainCost),
    packaging: r2(packaging),
    delivery: r2(delivery),
    paymentFees: r2(paymentFees),
    marketing: r2(marketing),
    returnAllowance: r2(returnAllowance),
    other: r2(i.otherPerUnit),
    totalCost: r2(totalCost),
    profit: r2(profit),
    marginPct: netRevenue > 0 ? r2((profit / netRevenue) * 100) : null,
    breakEvenPrice: beDen > 0 ? r2(toPrice(fixed / beDen)) : null,
    recommendedPrice: recDen > 0 ? r2(toPrice(fixed / recDen)) : null,
  };
}
