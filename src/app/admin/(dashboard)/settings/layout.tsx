import { SettingsNav } from "@/components/admin/settings/settings-nav";

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 items-start gap-[var(--spacing-xl)] lg:grid-cols-[232px_1fr]">
      <div className="order-2 lg:order-1">
        <SettingsNav />
      </div>
      <div className="order-1 flex min-w-0 flex-col gap-[var(--spacing-xl)] lg:order-2">{children}</div>
    </div>
  );
}
