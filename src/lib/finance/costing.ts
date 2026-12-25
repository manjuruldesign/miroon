import { productPhoto } from "@/lib/catalog/photo";
import { createClient } from "@/lib/supabase/server";
import { computePricing, EMPTY_PROFILE, type CostProfile, type PricingResult } from "@/lib/finance/pricing";
import { getTaxProfile, listVatRules } from "@/lib/finance/tax-queries";
import { pickRule } from "@/lib/finance/tax";
import { dhakaToday } from "@/lib/finance/period";

type Row = Record<string, unknown>;
const n = (v: unknown) => Number(v ?? 0) || 0;
const one = <T,>(v: T | T[] | null | undefined): T | null => (Array.isArray(v) ? (v[0] ?? null) : (v ?? null));

function toProfile(r: Row | null | undefined): CostProfile {
  if (!r) return { ...EMPTY_PROFILE };
  return {
    packaging: n(r.packaging),
    outboundDelivery: n(r.outbound_delivery),
    customerDeliveryCharge: n(r.customer_delivery_charge),
    codFeePct: n(r.cod_fee_pct),
    gatewayFeePct: n(r.gateway_fee_pct),
    marketingPerOrder: n(r.marketing_per_order),
    returnAllowancePct: n(r.return_allowance_pct),
    otherPerUnit: n(r.other_per_unit),
    targetMarginPct: n(r.target_margin_pct),
  };
}

export async function getCostProfiles() {
  const db = await createClient();
  const { data } = await db.from("fin_cost_profiles").select("*");
  const rows = (data ?? []) as Row[];
  const def = rows.find((r) => r.variant_id == null);
  const byVariant = new Map<string, CostProfile>();
  for (const r of rows) if (r.variant_id) byVariant.set(String(r.variant_id), toProfile(r));
  return { defaults: toProfile(def), hasDefaults: !!def, byVariant };
}

/** Per-unit landed cost broken into its parts, weighted by units received across every batch. */
export interface LandedBreakdown {
  supplier: number;
  inbound: number;
  duties: number;
  other: number;
  total: number;
  units: number;
}

export interface ProductCostRow {
  variantId: string;
  productId: string;
  product: string;
  imageUrl: string | null;
  sku: string;
  label: string | null;
  price: number;
  landed: LandedBreakdown;
  vatRate: number;
  pricesIncludeVat: boolean;
  customProfile: boolean;
  estimate: PricingResult;
  soldQty: number;
  /** Delivered sales: (unit price − unit cost recorded at sale) per unit. Gross, before order-level costs. */
  actualGrossPerUnit: number | null;
  /** Estimated gross profit per unit on the same basis, for comparison. */
  estimatedGrossPerUnit: number;
}

export async function getProductCosts(filter?: { variantIds?: string[]; productId?: string }) {
  const db = await createClient();
  const today = dhakaToday();
  let vq = db.from("product_variants").select("id, sku_code, variant_label, selling_price, product_id, products!inner(name, category_id, slug, product_images(url, sort_order))");
  if (filter?.variantIds) vq = vq.in("id", filter.variantIds);
  if (filter?.productId) vq = vq.eq("product_id", filter.productId);
  const [{ data: variants }, { data: batches }, { data: sold }, profiles, taxProfile, rules] = await Promise.all([
    vq,
    db.from("inventory_batches").select("variant_id, purchase_quantity, supplier_unit_cost, freight_allocated, duties_allocated, other_cost_allocated"),
    db.from("order_items").select("order_id, variant_id, quantity, unit_price, unit_cost_at_sale, orders!inner(status)").eq("orders.status", "delivered"),
    getCostProfiles(),
    getTaxProfile(),
    listVatRules(),
  ]);

  const landed = new Map<string, LandedBreakdown>();
  for (const b of (batches ?? []) as Row[]) {
    const k = String(b.variant_id);
    const q = n(b.purchase_quantity);
    const l = landed.get(k) ?? { supplier: 0, inbound: 0, duties: 0, other: 0, total: 0, units: 0 };
    l.supplier += q * n(b.supplier_unit_cost);
    l.inbound += n(b.freight_allocated);
    l.duties += n(b.duties_allocated);
    l.other += n(b.other_cost_allocated);
    l.units += q;
    landed.set(k, l);
  }
  for (const l of landed.values()) {
    if (l.units > 0) {
      l.supplier /= l.units;
      l.inbound /= l.units;
      l.duties /= l.units;
      l.other /= l.units;
    }
    l.total = l.supplier + l.inbound + l.duties + l.other;
  }

  const orders = new Set<string>();
  let units = 0;
  const actual = new Map<string, { qty: number; gp: number }>();
  for (const s of (sold ?? []) as Row[]) {
    orders.add(String(s.order_id));
    units += n(s.quantity);
    const a = actual.get(String(s.variant_id)) ?? { qty: 0, gp: 0 };
    a.qty += n(s.quantity);
    a.gp += n(s.quantity) * (n(s.unit_price) - n(s.unit_cost_at_sale));
    actual.set(String(s.variant_id), a);
  }
  const unitsPerOrder = orders.size > 0 ? units / orders.size : 1;
  const vatOn = taxProfile.vatStatus === "vat_registered";

  const rows: ProductCostRow[] = ((variants ?? []) as Row[]).map((v) => {
    const p = one(v.products as Row | Row[]) ?? {};
    const id = String(v.id);
    const l = landed.get(id) ?? { supplier: 0, inbound: 0, duties: 0, other: 0, total: 0, units: 0 };
    const rule = vatOn
      ? (pickRule(rules.filter((r) => r.category_id === (p.category_id ?? null)), today, today) ?? pickRule(rules.filter((r) => r.category_id === null), today, today))
      : null;
    const profile = profiles.byVariant.get(id) ?? profiles.defaults;
    const price = n(v.selling_price);
    const estimate = computePricing({ ...profile, mainCost: l.total, price, vatRate: rule?.vat_rate ?? 0, pricesIncludeVat: rule?.prices_include_vat ?? true, unitsPerOrder });
    const a = actual.get(id);
    return {
      variantId: id,
      productId: String(v.product_id),
      product: String(p.name ?? "Unknown product"),
      imageUrl: productPhoto(p as { slug: string; product_images: { url: string; sort_order: number }[] | null }),
      sku: String(v.sku_code ?? "-"),
      label: (v.variant_label as string | null) ?? null,
      price,
      landed: l,
      vatRate: rule?.vat_rate ?? 0,
      pricesIncludeVat: rule?.prices_include_vat ?? true,
      customProfile: profiles.byVariant.has(id),
      estimate,
      soldQty: a?.qty ?? 0,
      actualGrossPerUnit: a && a.qty > 0 ? a.gp / a.qty : null,
      estimatedGrossPerUnit: estimate.netRevenue - l.total,
    };
  });
  return { rows, unitsPerOrder, defaults: profiles.defaults, hasDefaults: profiles.hasDefaults, byVariant: profiles.byVariant, vatOn };
}

export async function getPriceHistory(variantId: string) {
  const db = await createClient();
  const { data } = await db.from("product_price_history").select("old_price, new_price, changed_at").eq("variant_id", variantId).order("changed_at", { ascending: false }).limit(20);
  return ((data ?? []) as Row[]).map((r) => ({ old: r.old_price == null ? null : n(r.old_price), price: n(r.new_price), at: String(r.changed_at) }));
}

export async function getVariantBatches(variantId: string) {
  const db = await createClient();
  const { data } = await db
    .from("inventory_batches")
    .select("id, purchase_date, purchase_quantity, remaining_quantity, supplier_unit_cost, freight_allocated, duties_allocated, other_cost_allocated, landed_unit_cost, suppliers(name)")
    .eq("variant_id", variantId)
    .order("purchase_date", { ascending: false });
  return ((data ?? []) as Row[]).map((b) => ({
    id: String(b.id),
    date: String(b.purchase_date),
    qty: n(b.purchase_quantity),
    remaining: n(b.remaining_quantity),
    supplier: (one(b.suppliers as Row | Row[]) as { name?: string } | null)?.name ?? null,
    supplierUnit: n(b.supplier_unit_cost),
    inboundUnit: n(b.purchase_quantity) ? n(b.freight_allocated) / n(b.purchase_quantity) : 0,
    dutiesUnit: n(b.purchase_quantity) ? n(b.duties_allocated) / n(b.purchase_quantity) : 0,
    otherUnit: n(b.purchase_quantity) ? n(b.other_cost_allocated) / n(b.purchase_quantity) : 0,
    landed: n(b.landed_unit_cost),
  }));
}
