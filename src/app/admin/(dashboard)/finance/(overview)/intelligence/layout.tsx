import { SectionTabs } from "@/components/admin/finance/section-tabs";
import { PageHeader } from "@/components/admin/finance/ui";

const TABS = [
  { href: "/admin/finance/intelligence", label: "Risks" },
  { href: "/admin/finance/intelligence/forecast", label: "Cash forecast" },
  { href: "/admin/finance/intelligence/working-capital", label: "Working capital" },
  { href: "/admin/finance/intelligence/inventory", label: "Inventory risk" },
  { href: "/admin/finance/intelligence/budget", label: "Budget" },
  { href: "/admin/finance/intelligence/targets", label: "Targets" },
  { href: "/admin/finance/intelligence/capital", label: "Capital & profit" },
  { href: "/admin/finance/intelligence/campaigns", label: "Campaigns" },
];

export default function IntelligenceLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-[var(--spacing-2xl)]">
      <PageHeader
        title="Business intelligence"
        description="Risks, forecasts and planning"
      />
      <SectionTabs label="Business intelligence" tabs={TABS} />
      {children}
    </div>
  );
}
