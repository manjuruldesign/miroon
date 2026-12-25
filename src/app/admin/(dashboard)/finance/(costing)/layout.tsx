import { SectionHeader, type SectionPage } from "@/components/admin/finance/section-header";

export const COSTING_ROOT: SectionPage = { href: "/admin/finance/costing", title: "Cost & pricing", subtitle: "What products cost, what they earn, what to charge" };
export const COSTING_PAGES: SectionPage[] = [
  { href: "/admin/finance/costing/products", title: "Product costs", subtitle: "Cost, profit and margin per product" },
  { href: "/admin/finance/costing/order-costs", title: "Order costs", subtitle: "Default costs added to every order" },
  { href: "/admin/finance/costing/break-even", title: "Break-even", subtitle: "Sales needed to cover your fixed costs" },
];

/** Cost & pricing: a card landing page, with each page behind its card. */
export default function FinanceCostingSection({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-[var(--spacing-xl)]">
      <SectionHeader root={COSTING_ROOT} pages={COSTING_PAGES} />
      {children}
    </div>
  );
}
