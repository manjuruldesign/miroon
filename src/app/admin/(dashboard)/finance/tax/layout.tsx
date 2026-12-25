import { TaxTabs } from "@/components/admin/finance/tax-tabs";

export default function TaxLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-[var(--spacing-xl)]">
      <TaxTabs />
      {children}
    </div>
  );
}
