"use client";

import * as React from "react";
import { XClose } from "@/components/ui/x-close";
import { useRouter } from "next/navigation";
import { Add, Edit2, Trash} from "@/lib/iconsax";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import {
  addNote,
  archiveCustomer,
  deleteAddress,
  deleteNote,
  deletePersonalData,
  logContact,
  restoreCustomer,
  saveAddress,
  setNotePinned,
} from "@/lib/customers/actions";
import { CHANNEL_LABEL, type ContactChannel, type CustomerAddressInput } from "@/lib/customers/types";
import { AddressFields, emptyAddress } from "@/components/admin/customers/customer-form";
import { cn } from "@/lib/cn";

/* ------------------------------------------------------------ shared shells */

function Drawer({ title, subtitle, onClose, children, footer }: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  React.useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-[440px] flex-col bg-[var(--color-bg-primary)] shadow-xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--color-border-default)] p-[var(--spacing-xl)]">
          <div>
            <h2 className="text-[length:var(--text-lg)] font-medium text-[var(--color-text-primary)]">{title}</h2>
            {subtitle && <p className="mt-0.5 text-[length:var(--text-sm)] text-[var(--color-text-tertiary)]">{subtitle}</p>}
          </div>
          <XClose onClick={onClose} />
        </div>
        <div className="flex flex-1 flex-col gap-[var(--spacing-lg)] overflow-y-auto p-[var(--spacing-xl)]">{children}</div>
        <div className="flex justify-end gap-[var(--spacing-md)] border-t border-[var(--color-border-default)] p-[var(--spacing-xl)]">{footer}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({ title, children, confirmLabel, destructive, pending, onConfirm, onClose, disabled }: {
  title: string;
  children: React.ReactNode;
  confirmLabel: string;
  destructive?: boolean;
  pending?: boolean;
  disabled?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="flex w-full max-w-[480px] flex-col gap-[var(--spacing-lg)] rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)] p-[var(--spacing-2xl)]"
      >
        <h2 className="text-[length:var(--text-lg)] font-medium text-[var(--color-text-primary)]">{title}</h2>
        <div className="flex flex-col gap-3 text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">{children}</div>
        <div className="flex justify-end gap-[var(--spacing-md)]">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" variant={destructive ? "destructive" : "primary"} disabled={pending || disabled} onClick={onConfirm}>
            {pending ? "Working…" : confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

const ErrorLine = ({ text }: { text: string | null }) =>
  text ? (
    <p role="alert" className="text-[length:var(--text-sm)] text-[var(--color-error-500)]">
      {text}
    </p>
  ) : null;

/* ------------------------------------------------------------ addresses */

export type AddressView = CustomerAddressInput & { id: string; usedIn: number };

export function AddressManager({ customerId, addresses }: { customerId: string; addresses: AddressView[] }) {
  const router = useRouter();
  const [editing, setEditing] = React.useState<CustomerAddressInput | null>(null);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [error, setError] = React.useState<string | null>(null);
  const [pending, start] = React.useTransition();

  function save() {
    if (!editing) return;
    setError(null);
    start(async () => {
      const res = await saveAddress(customerId, editing);
      if (!res.success) {
        setError(res.error);
        setErrors(res.fieldErrors ?? {});
        return;
      }
      setEditing(null);
      router.refresh();
    });
  }
  function remove(id: string) {
    setError(null);
    start(async () => {
      const res = await deleteAddress(customerId, id);
      if (!res.success) setError(res.error);
      else router.refresh();
    });
  }
  function makeDefault(a: AddressView) {
    start(async () => {
      const res = await saveAddress(customerId, { ...a, is_default: true });
      if (!res.success) setError(res.error);
      else router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-[var(--spacing-md)]">
      <ErrorLine text={editing ? null : error} />
      {addresses.length === 0 && (
        <p className="text-[length:var(--text-sm)] text-[var(--color-text-tertiary)]">No saved addresses yet.</p>
      )}
      {addresses.map((a) => (
        <div
          key={a.id}
          className={cn(
            "flex flex-col gap-1 rounded-[var(--radius-2xl)] border p-[var(--spacing-lg)]",
            a.is_default ? "border-[var(--color-brand-300)] bg-[var(--color-brand-50)]/40" : "border-[var(--color-border-default)]"
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[length:var(--text-sm)] font-medium text-[var(--color-text-primary)]">{a.label}</span>
            {a.is_default ? (
              <span className="rounded-full bg-[var(--color-brand-50)] px-2 py-0.5 text-[length:var(--text-xs)] font-medium text-[var(--color-brand-600)]">Default</span>
            ) : (
              <button type="button" disabled={pending} onClick={() => makeDefault(a)} className="text-[length:var(--text-xs)] font-medium text-[var(--color-brand-text)] hover:underline">
                Make default
              </button>
            )}
          </div>
          <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
            {[a.address, a.area, a.district !== "Not set" ? a.district : null].filter(Boolean).join(", ")}
          </p>
          {a.landmark && <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">Landmark: {a.landmark}</p>}
          <div className="mt-1 flex items-center justify-between">
            <span className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
              {a.usedIn ? `Used in ${a.usedIn} order${a.usedIn === 1 ? "" : "s"}` : "Not used yet"}
            </span>
            <span className="flex gap-3">
              <button type="button" onClick={() => { setErrors({}); setError(null); setEditing({ ...a, district: a.district === "Not set" ? "Dhaka" : a.district }); }} className="flex items-center gap-1 text-[length:var(--text-xs)] font-medium text-[var(--color-text-primary)] hover:text-[var(--color-brand-text)]">
                <Edit2 size={14} color="currentColor" /> Edit
              </button>
              <button type="button" disabled={pending} onClick={() => remove(a.id)} className="flex items-center gap-1 text-[length:var(--text-xs)] font-medium text-[var(--color-error-500)]">
                <Trash size={14} color="currentColor" /> Remove
              </button>
            </span>
          </div>
        </div>
      ))}
      <Button type="button" variant="secondary" size="small" onClick={() => { setErrors({}); setError(null); setEditing({ ...emptyAddress(), is_default: addresses.length === 0 }); }}>
        <Add size={16} color="currentColor" /> Add address
      </Button>

      {editing && (
        <Drawer
          title={editing.id ? "Edit address" : "Add address"}
          subtitle="Past orders keep the address used at the time."
          onClose={() => setEditing(null)}
          footer={
            <>
              <Button type="button" variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
              <Button type="button" disabled={pending} onClick={save}>{pending ? "Saving…" : "Save address"}</Button>
            </>
          }
        >
          <ErrorLine text={error} />
          <AddressFields value={editing} onChange={setEditing} errors={errors} prefix="" />
          <Checkbox checked={editing.is_default} onChange={(e) => setEditing({ ...editing, is_default: e.target.checked })} label="Use as default for new orders" />
        </Drawer>
      )}
    </div>
  );
}

/* ------------------------------------------------------------ notes */

export function NotesPanel({ customerId, notes }: {
  customerId: string;
  notes: { id: string; body: string; pinned: boolean; author: string; created_at: string }[];
}) {
  const router = useRouter();
  const [body, setBody] = React.useState("");
  const [pin, setPin] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [pending, start] = React.useTransition();

  const run = (fn: () => Promise<{ success: boolean; error?: string }>, after?: () => void) =>
    start(async () => {
      setError(null);
      const res = await fn();
      if (!res.success) setError((res as { error: string }).error);
      else {
        after?.();
        router.refresh();
      }
    });

  return (
    <div className="flex flex-col gap-[var(--spacing-lg)]">
      <div className="flex flex-col gap-2">
        <Textarea aria-label="New note" rows={3} value={body} placeholder="Add a note for the team — delivery preferences, what they asked for…" onChange={(e) => setBody(e.target.value)} maxLength={2000} />
        <div className="flex items-center justify-between gap-3">
          <Checkbox checked={pin} onChange={(e) => setPin(e.target.checked)} label="Pin to the top of the profile" />
          <Button type="button" size="small" disabled={pending || !body.trim()} onClick={() => run(() => addNote(customerId, body, pin), () => { setBody(""); setPin(false); })}>
            Add note
          </Button>
        </div>
        <ErrorLine text={error} />
      </div>
      {notes.length === 0 ? (
        <p className="text-[length:var(--text-sm)] text-[var(--color-text-tertiary)]">No notes yet. Notes are visible to staff only.</p>
      ) : (
        <ul className="flex flex-col gap-[var(--spacing-md)]">
          {notes.map((n) => (
            <li key={n.id} className={cn("flex flex-col gap-2 rounded-[var(--radius-2xl)] border p-[var(--spacing-lg)]", n.pinned ? "border-[var(--color-warning-300)] bg-[var(--color-warning-50)]" : "border-[var(--color-border-default)]")}>
              <p className="whitespace-pre-line text-[length:var(--text-sm)] text-[var(--color-text-primary)]">{n.body}</p>
              <div className="flex items-center justify-between text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
                <span>
                  {n.pinned && "Pinned · "}
                  {n.author} · {new Date(n.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                </span>
                <span className="flex gap-3">
                  <button type="button" disabled={pending} onClick={() => run(() => setNotePinned(customerId, n.id, !n.pinned))} className="font-medium text-[var(--color-text-primary)] hover:text-[var(--color-brand-text)]">
                    {n.pinned ? "Unpin" : "Pin"}
                  </button>
                  <button type="button" disabled={pending} onClick={() => run(() => deleteNote(customerId, n.id))} className="font-medium text-[var(--color-error-500)]">
                    Delete
                  </button>
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ------------------------------------------------------------ contact log */

export function LogContactButton({ customerId }: { customerId: string }) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [form, setForm] = React.useState({ channel: "whatsapp" as ContactChannel, direction: "outbound" as "inbound" | "outbound", summary: "", detail: "" });
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [error, setError] = React.useState<string | null>(null);
  const [pending, start] = React.useTransition();

  function save() {
    start(async () => {
      setError(null);
      const res = await logContact(customerId, form);
      if (!res.success) {
        setError(res.error);
        setErrors(res.fieldErrors ?? {});
        return;
      }
      setOpen(false);
      setForm({ ...form, summary: "", detail: "" });
      router.refresh();
    });
  }

  return (
    <>
      <Button type="button" size="small" onClick={() => setOpen(true)}>
        <Add size={16} color="currentColor" /> Log contact
      </Button>
      {open && (
        <Drawer
          title="Log contact"
          subtitle="Record a call or message so the team knows what was said."
          onClose={() => setOpen(false)}
          footer={
            <>
              <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="button" disabled={pending} onClick={save}>{pending ? "Saving…" : "Save"}</Button>
            </>
          }
        >
          <ErrorLine text={error} />
          <Select label="Channel" value={form.channel} onChange={(e) => setForm({ ...form, channel: e.target.value as ContactChannel })} options={(Object.keys(CHANNEL_LABEL) as ContactChannel[]).map((c) => ({ value: c, label: CHANNEL_LABEL[c] }))} />
          <Select label="Direction" value={form.direction} onChange={(e) => setForm({ ...form, direction: e.target.value as "inbound" | "outbound" })} options={[{ value: "outbound", label: "We contacted them" }, { value: "inbound", label: "They contacted us" }]} />
          <Input label="Summary *" value={form.summary} placeholder="e.g. Confirmed delivery time for #MQ order" onChange={(e) => setForm({ ...form, summary: e.target.value })} error={errors.summary} maxLength={200} />
          <Textarea label="Details" rows={5} value={form.detail} placeholder="Optional" onChange={(e) => setForm({ ...form, detail: e.target.value })} error={errors.detail} maxLength={2000} />
        </Drawer>
      )}
    </>
  );
}

/* ------------------------------------------------------------ archive / delete */

export function CustomerDangerZone({ customerId, name, status, openOrders }: {
  customerId: string;
  name: string;
  status: "active" | "archived" | "merged";
  openOrders: number;
}) {
  const router = useRouter();
  const [dialog, setDialog] = React.useState<"archive" | "delete" | null>(null);
  const [confirmName, setConfirmName] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [pending, start] = React.useTransition();

  const run = (fn: () => Promise<{ success: boolean; error?: string }>) =>
    start(async () => {
      setError(null);
      const res = await fn();
      if (!res.success) setError((res as { error: string }).error);
      else {
        setDialog(null);
        router.refresh();
      }
    });

  if (status === "merged") return null;

  return (
    <div className="flex flex-col gap-3">
      <ErrorLine text={dialog ? null : error} />
      <div className="flex flex-wrap gap-2">
        {status === "archived" ? (
          <Button type="button" variant="secondary" size="small" disabled={pending} onClick={() => run(() => restoreCustomer(customerId))}>
            Restore customer
          </Button>
        ) : (
          <Button type="button" variant="secondary" size="small" onClick={() => { setError(null); setDialog("archive"); }}>
            Archive customer
          </Button>
        )}
        <Button type="button" variant="tertiary" size="small" className="text-[var(--color-error-500)]" onClick={() => { setError(null); setConfirmName(""); setDialog("delete"); }}>
          Delete personal data
        </Button>
      </div>

      {dialog === "archive" && (
        <ConfirmDialog
          title={openOrders ? `${name} has an open order` : `Archive ${name}?`}
          confirmLabel="Archive"
          disabled={openOrders > 0}
          pending={pending}
          onConfirm={() => run(() => archiveCustomer(customerId))}
          onClose={() => setDialog(null)}
        >
          {openOrders > 0 ? (
            <p>Finish or cancel their {openOrders} open order{openOrders === 1 ? "" : "s"} before archiving.</p>
          ) : (
            <>
              <p>They&apos;ll be hidden from the customer list and reports. Orders and history are kept, and you can restore them any time.</p>
              <p>If they order on the website again, their account still works.</p>
            </>
          )}
          <ErrorLine text={error} />
        </ConfirmDialog>
      )}

      {dialog === "delete" && (
        <ConfirmDialog
          title={`Delete ${name}'s personal data?`}
          confirmLabel="Delete personal data"
          destructive
          disabled={confirmName.trim() !== name || openOrders > 0}
          pending={pending}
          onConfirm={() => run(() => deletePersonalData(customerId, confirmName))}
          onClose={() => setDialog(null)}
        >
          <p>Use this only when the customer asks for their data to be removed. This can&apos;t be undone.</p>
          <ul className="list-disc pl-5">
            <li>Name, phone numbers, email, social profile, addresses and notes are erased.</li>
            <li>Orders stay for accounting, but no longer show who placed them or where they went.</li>
          </ul>
          {openOrders > 0 && <p className="text-[var(--color-error-500)]">Finish or cancel the open order first.</p>}
          <Input label={`Type “${name}” to confirm`} value={confirmName} onChange={(e) => setConfirmName(e.target.value)} />
          <ErrorLine text={error} />
        </ConfirmDialog>
      )}
    </div>
  );
}
