"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { CardHeading } from "@/components/admin/settings/settings-form";
import { connectGateway, testGateway } from "@/lib/payments/actions";
import { cn } from "@/lib/cn";

export interface GatewayStatus {
  configured: boolean;
  mode: "sandbox" | "live";
  storeId: string;
  linked: boolean;
  linkedMode: string | null;
  linkedAt: string | null;
  /** The database link was made with the credentials the server has now. */
  current: boolean;
  urls: { ipn: string; success: string; fail: string; cancel: string };
}

const STEPS = [
  "Create a store at SSLCommerz (sandbox first, then live).",
  "In Vercel → Project → Settings → Environment Variables, add SSLCOMMERZ_STORE_ID and SSLCOMMERZ_STORE_PASSWORD, and SSLCOMMERZ_MODE = sandbox or live. Redeploy.",
  "Come back here and press Connect gateway, then Test connection.",
  "In the SSLCommerz merchant panel, set the IPN URL below.",
  "Turn on “Pay online” in Checkout methods and save.",
];

function CopyRow({ label, value }: { label: string; value: string }) {
  const [done, setDone] = React.useState(false);
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-xl)] bg-[var(--color-bg-secondary)] px-[var(--spacing-lg)] py-[var(--spacing-md)]">
      <div className="min-w-0">
        <p className="text-[length:var(--text-xs)] text-[var(--color-text-secondary)]">{label}</p>
        <p className="truncate font-mono text-[length:var(--text-xs)] text-[var(--color-text-primary)]">{value}</p>
      </div>
      <Button
        type="button"
        size="xsmall"
        variant="secondary"
        onClick={() => {
          void navigator.clipboard?.writeText(value);
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        }}
      >
        {done ? "Copied" : "Copy"}
      </Button>
    </div>
  );
}

export function SslcommerzPanel({ status, readOnly }: { status: GatewayStatus; readOnly: boolean }) {
  const router = useRouter();
  const [msg, setMsg] = React.useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = React.useTransition();
  const ready = status.configured && status.linked && status.current;
  const state = ready ? { label: status.mode === "live" ? "Live" : "Sandbox (test payments)", tone: status.mode === "live" ? "ok" : "warn" } : status.configured ? { label: status.linked ? "Needs reconnecting" : "Not connected", tone: "warn" } : { label: "Waiting for credentials", tone: "off" };

  const run = (fn: () => Promise<{ ok: true; data?: { message: string } } | { ok: false; error: string }>, okText: string) =>
    start(async () => {
      const r = await fn();
      setMsg(r.ok ? { ok: true, text: r.data?.message ?? okText } : { ok: false, text: r.error });
      if (r.ok) router.refresh();
    });

  return (
    <section className="flex flex-col gap-[var(--spacing-lg)] rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)] p-[var(--spacing-xl)]">
      <CardHeading
        title="SSLCommerz online payments"
        hint="Cards, bKash, Nagad, Rocket and net banking."
        action={
          <span
            className={cn(
              "shrink-0 rounded-full px-2 py-0.5 text-[length:var(--text-xs)] font-medium",
              state.tone === "ok" ? "bg-[var(--color-success-100)] text-[var(--color-success-900)]" : state.tone === "warn" ? "bg-[var(--color-warning-50)] text-[var(--color-warning-800)]" : "bg-[var(--color-neutral-100)] text-[var(--color-text-secondary)]"
            )}
          >
            {state.label}
          </span>
        }
      />

      <dl className="grid grid-cols-1 gap-[var(--spacing-md)] text-[length:var(--text-sm)] sm:grid-cols-3">
        <div>
          <dt className="text-[length:var(--text-xs)] text-[var(--color-text-secondary)]">Credentials on the server</dt>
          <dd className="font-medium">{status.configured ? `Store ${status.storeId}` : "Not added yet"}</dd>
        </div>
        <div>
          <dt className="text-[length:var(--text-xs)] text-[var(--color-text-secondary)]">Mode</dt>
          <dd className="font-medium">{status.mode === "live" ? "Live: real money" : "Sandbox: test cards only"}</dd>
        </div>
        <div>
          <dt className="text-[length:var(--text-xs)] text-[var(--color-text-secondary)]">Connected</dt>
          <dd className="font-medium">{status.linked ? `${status.linkedMode === "live" ? "Live" : "Sandbox"} · ${status.linkedAt ? new Date(status.linkedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : ""}` : "No"}</dd>
        </div>
      </dl>

      {status.linked && !status.current && status.configured ? (
        <Alert status="warning" title="Credentials changed. Reconnect the gateway." />
      ) : null}

      {!readOnly ? (
        <div className="flex flex-wrap gap-[var(--spacing-md)]">
          <Button type="button" size="small" disabled={pending || !status.configured} onClick={() => run(connectGateway, "Gateway connected.")}>
            {status.linked ? "Reconnect gateway" : "Connect gateway"}
          </Button>
          <Button type="button" size="small" variant="secondary" disabled={pending || !status.configured} onClick={() => run(testGateway, "Connection works.")}>
            Test connection
          </Button>
        </div>
      ) : null}
      {msg ? <Alert status={msg.ok ? "success" : "error"} title={msg.text} /> : null}

      <div className="flex flex-col gap-[var(--spacing-sm)]">
        <p className="text-[length:var(--text-sm)] font-medium">Addresses for the SSLCommerz panel</p>
        <CopyRow label="IPN listener URL" value={status.urls.ipn} />
        <CopyRow label="Success URL" value={status.urls.success} />
        <CopyRow label="Fail URL" value={status.urls.fail} />
        <CopyRow label="Cancel URL" value={status.urls.cancel} />
        <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">Only the IPN URL needs setting in SSLCommerz.</p>
      </div>

      {!ready ? (
        <ol className="flex list-decimal flex-col gap-[var(--spacing-xs)] pl-5 text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
          {STEPS.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      ) : null}
    </section>
  );
}
