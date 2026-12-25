import Link from "next/link";
import { Danger } from "@/lib/iconsax";
import { getAdminMe, getAllSettings, listAdminActivity, listStaff } from "@/lib/settings/admin";
import { PAYMENT_LABEL, type PaymentMethodKey } from "@/lib/settings/types";
import { CardHeading, PageTitle } from "@/components/admin/settings/settings-form";
import { SCARD } from "@/components/admin/settings/settings-styles";
import { SETTINGS_NAV } from "@/components/admin/settings/settings-nav-items";
import { Initials } from "@/components/admin/customers/ui";
import { cn } from "@/lib/cn";

export default async function SettingsOverviewPage() {
  const [{ settings: s }, me, { staff }, { rows: activity }] = await Promise.all([
    getAllSettings(),
    getAdminMe(),
    listStaff(),
    listAdminActivity({ limit: 50 }),
  ]);
  const weekAgo = new Date(Date.parse(new Date().toISOString()) - 7 * 86_400_000).toISOString();
  const sensitiveWeek = activity.filter((a) => a.sensitive && a.created_at >= weekAgo).length;
  const methodsOn = (Object.keys(s.payments) as PaymentMethodKey[]).filter((m) => s.payments[m].enabled);
  const zonesOn = s.delivery.zones.filter((z) => z.active);
  const notificationsOn = Object.entries(s.notifications).filter(([k, v]) => k !== "recipients" && v === true).length;

  const summary: Record<string, { text: string; warn?: boolean }> = {
    "/admin/settings/business": { text: `${s.business.name} · ${s.business.city}` },
    "/admin/settings/general": { text: "BDT · Asia/Dhaka · English" },
    "/admin/settings/staff": { text: `${staff.length} with access` },
    "/admin/settings/roles": { text: "2 roles · Admin and Staff" },
    "/admin/settings/orders": { text: `${s.loyalty.points_per_100} point per ৳100 · up to ${s.loyalty.max_points_share}%` },
    "/admin/settings/payments": { text: methodsOn.map((m) => (m === "cod" ? "COD" : PAYMENT_LABEL[m])).join(", ") + " on" },
    "/admin/settings/delivery": { text: `${zonesOn.length} zone${zonesOn.length === 1 ? "" : "s"} · free from ৳${s.delivery.free_delivery_min.toLocaleString("en-IN")}` },
    "/admin/settings/notifications": { text: `${notificationsOn} alerts on · email not connected`, warn: true },
    "/admin/settings/integrations": { text: "Couriers and payment gateways not connected", warn: true },
    "/admin/settings/security": { text: "Password and sessions" },
    "/admin/settings/activity": { text: `${sensitiveWeek} sensitive change${sensitiveWeek === 1 ? "" : "s"} this week` },
    "/admin/settings/preferences": { text: "Your display name" },
  };

  const status = [
    { label: "Website", state: "Online", tone: "ok", text: "miroon.example.com" },
    { label: "Payments", state: "Manual", tone: "warn", text: "COD works · online gateways not connected" },
    { label: "Couriers", state: "Manual", tone: "warn", text: "Book from the courier's own panel" },
    { label: "Email alerts", state: "Off", tone: "warn", text: "No email service connected" },
  ];

  return (
    <>
      <PageTitle title="Settings" subtitle="Business, team, store and system settings for the MIROON admin" />
      {me && (
        <section className={cn(SCARD, "flex-row items-center justify-between")}>
          <div className="flex items-center gap-3">
            <Initials name={me.name} size={40} />
            <div>
              <p className="text-[length:var(--text-sm)] font-medium">{me.name}</p>
              <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
                {me.email} · {me.role === "admin" ? "Admin · full access to every setting" : "Staff · settings are view only"}
              </p>
            </div>
          </div>
          <Link href="/admin/settings/preferences" className="inline-flex h-12 whitespace-nowrap items-center rounded-full border border-[var(--color-border-default)] px-4 text-[length:var(--text-sm)] font-medium hover:bg-[var(--color-bg-secondary)]">
            Your preferences
          </Link>
        </section>
      )}

      <section className="flex items-start justify-between gap-3 rounded-[var(--radius-3xl)] border border-[var(--color-warning-200)] bg-[var(--color-warning-50)] p-[var(--spacing-xl)]">
        <div className="flex gap-2">
          <Danger size={18} color="var(--color-warning-700)" className="mt-0.5 shrink-0" />
          <div>
            <p className="text-[length:var(--text-sm)] font-medium text-[var(--color-warning-800)]">Online payments, couriers and email aren&apos;t connected</p>
            <p className="text-[length:var(--text-sm)] text-[var(--color-warning-800)]">Orders still work: customers choose a method, staff confirm by phone and book couriers manually.</p>
          </div>
        </div>
        <Link href="/admin/settings/integrations" className="inline-flex h-12 whitespace-nowrap shrink-0 items-center rounded-full bg-white px-5 text-[length:var(--text-sm)] font-medium">Review</Link>
      </section>

      <section className={SCARD}>
        <CardHeading title="System status" />
        <div className="grid grid-cols-1 gap-[var(--spacing-md)] sm:grid-cols-2 lg:grid-cols-4">
          {status.map((x) => (
            <div key={x.label} className="flex flex-col gap-1 rounded-[var(--radius-2xl)] bg-[var(--color-bg-secondary)] p-[var(--spacing-lg)]">
              <span className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">{x.label}</span>
              <span className={cn("w-fit rounded-full px-2 py-0.5 text-[length:var(--text-xs)] font-medium", x.tone === "ok" ? "bg-[var(--color-success-100)] text-[var(--color-success-900)]" : "bg-[var(--color-warning-100)] text-[var(--color-warning-800)]")}>{x.state}</span>
              <span className="text-[length:var(--text-xs)] text-[var(--color-text-secondary)]">{x.text}</span>
            </div>
          ))}
        </div>
      </section>

      <section className={SCARD}>
        <CardHeading title="All settings" hint="System-wide settings apply to everyone. Your own preferences are under Your account." />
        <div className="grid grid-cols-1 gap-[var(--spacing-md)] md:grid-cols-2">
          {SETTINGS_NAV.flatMap((g) => g.items)
            .filter((it) => it.href !== "/admin/settings")
            .map((it) => {
              const I = it.icon;
              const sum = summary[it.href];
              return (
                <Link key={it.href} href={it.href} className="flex gap-3 rounded-[var(--radius-2xl)] border border-[var(--color-border-default)] p-[var(--spacing-lg)] transition-colors hover:bg-[var(--color-bg-secondary)]">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-xl)] bg-[var(--color-brand-50)] text-[var(--color-brand-500)]">
                    <I size={18} color="currentColor" />
                  </span>
                  <span className="flex flex-col gap-0.5">
                    <span className="text-[length:var(--text-sm)] font-medium">{it.label}</span>
                    <span className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">{it.hint}</span>
                    {sum && <span className={cn("mt-1 text-[length:var(--text-xs)]", sum.warn ? "font-medium text-[var(--color-warning-700)]" : "text-[var(--color-text-secondary)]")}>{sum.text}</span>}
                  </span>
                </Link>
              );
            })}
        </div>
      </section>
    </>
  );
}
