import { CardHeading, PageTitle } from "@/components/admin/settings/settings-form";
import { SCARD } from "@/components/admin/settings/settings-styles";
import { cn } from "@/lib/cn";

type Item = { name: string; what: string; env: string[]; always?: boolean };

const GROUPS: { title: string; hint: string; items: Item[] }[] = [
  {
    title: "Platform",
    hint: "What the store runs on.",
    items: [
      { name: "Supabase", what: "Database, sign-in and photo storage", env: ["NEXT_PUBLIC_SUPABASE_URL"], always: true },
      { name: "Vercel", what: "Website hosting at miroon.example.com", env: [], always: true },
    ],
  },
  {
    title: "Couriers",
    hint: "Book parcels and get tracking numbers from the order page.",
    items: [
      { name: "Steadfast", what: "Courier booking and tracking", env: ["STEADFAST_API_KEY", "STEADFAST_SECRET_KEY"] },
      { name: "Pathao", what: "Courier booking and tracking", env: ["PATHAO_CLIENT_ID", "PATHAO_CLIENT_SECRET"] },
      { name: "RedX", what: "Courier booking and tracking", env: ["REDX_API_TOKEN"] },
    ],
  },
  {
    title: "Payments",
    hint: "Take bKash, Nagad and card payments online at checkout.",
    items: [
      { name: "bKash merchant", what: "bKash checkout", env: ["BKASH_APP_KEY", "BKASH_APP_SECRET", "BKASH_USERNAME", "BKASH_PASSWORD"] },
      { name: "Nagad merchant", what: "Nagad checkout", env: ["NAGAD_MERCHANT_ID", "NAGAD_PRIVATE_KEY"] },
      { name: "SSLCommerz", what: "Cards, bKash, Nagad, Rocket and net banking. Connect in Settings → Payments", env: ["SSLCOMMERZ_STORE_ID", "SSLCOMMERZ_STORE_PASSWORD"] },
    ],
  },
  {
    title: "Messages and analytics",
    hint: "",
    items: [
      { name: "Email (Resend)", what: "Order alerts to staff and receipts to customers", env: ["RESEND_API_KEY"] },
      { name: "SMS (SSL Wireless / BulkSMSBD)", what: "Order confirmation SMS", env: ["SMS_API_KEY"] },
      { name: "Meta Pixel", what: "Facebook and Instagram ad tracking", env: ["NEXT_PUBLIC_META_PIXEL_ID"] },
      { name: "Google Analytics", what: "Website traffic reports", env: ["NEXT_PUBLIC_GA_ID"] },
    ],
  },
];

/** Status is read from server environment variables — keys are never stored in the database or shown here. */
export default function IntegrationsPage() {
  const isSet = (it: Item) => it.always || (it.env.length > 0 && it.env.every((k) => Boolean(process.env[k])));
  const connected = GROUPS.flatMap((g) => g.items).filter(isSet).length;
  return (
    <>
      <PageTitle title="Integrations" subtitle={`${connected} connected. Keys live in Vercel's encrypted environment settings, never in the database.`} />
      {GROUPS.map((g) => (
        <section key={g.title} className={SCARD}>
          <CardHeading title={g.title} hint={g.hint} />
          <ul className="flex flex-col gap-2">
            {g.items.map((it) => {
              const on = isSet(it);
              return (
                <li key={it.name} className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-2xl)] border border-[var(--color-border-default)] p-[var(--spacing-lg)]">
                  <div className="flex items-center gap-3">
                    <span className="flex size-9 items-center justify-center rounded-[var(--radius-xl)] bg-[var(--color-bg-secondary)] text-[length:var(--text-xs)] font-medium">
                      {it.name.slice(0, 2).toUpperCase()}
                    </span>
                    <div>
                      <p className="text-[length:var(--text-sm)] font-medium">{it.name}</p>
                      <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">{it.what}</p>
                    </div>
                  </div>
                  <span className={cn("rounded-full px-2 py-0.5 text-[length:var(--text-xs)] font-medium", on ? "bg-[var(--color-success-100)] text-[var(--color-success-900)]" : "bg-[var(--color-neutral-100)] text-[var(--color-text-secondary)]")}>
                    {on ? "Connected" : "Not connected"}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      <section className={SCARD}>
        <CardHeading
          title="How to connect one"
          hint="Get the merchant or API credentials from the provider, add them in Vercel → Project → Settings → Environment Variables using the names above, then redeploy. The booking or payment screens are built once a provider is chosen — tell me which one you sign up with."
        />
      </section>
    </>
  );
}
