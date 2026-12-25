"use client";

import * as React from "react";
import { XClose } from "@/components/ui/x-close";
import { useRouter } from "next/navigation";
import { Add, Eye, EyeSlash} from "@/lib/iconsax";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { createClient } from "@/lib/supabase/client";
import { grantStaff, logSecurityEvent, removeStaff, updateMyName } from "@/lib/settings/actions";
import { CardHeading } from "@/components/admin/settings/settings-form";
import { SCARD } from "@/components/admin/settings/settings-styles";
import { ConfirmDialog } from "@/components/admin/customers/customer-panels";

/* ------------------------------------------------------------ staff */

export type StaffRow = { user_id: string; email: string; full_name: string | null; role: string; created_at: string; last_sign_in_at: string | null };

export function StaffManager({ staff, meId, isAdmin }: { staff: StaffRow[]; meId: string; isAdmin: boolean }) {
  const router = useRouter();
  const [adding, setAdding] = React.useState(false);
  const [form, setForm] = React.useState({ email: "", name: "", role: "staff" as "admin" | "staff" });
  const [removing, setRemoving] = React.useState<StaffRow | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [pending, start] = React.useTransition();

  const add = () =>
    start(async () => {
      setError(null);
      const res = await grantStaff(form.email, form.role, form.name);
      if (!res.success) return setError(res.error);
      setAdding(false);
      setNotice(`${form.email} now has ${form.role} access. They sign in at miroon.example.com/admin with their own password.`);
      setForm({ email: "", name: "", role: "staff" });
      router.refresh();
    });
  const changeRole = (s: StaffRow, role: string) =>
    start(async () => {
      setError(null);
      const res = await grantStaff(s.email, role as "admin" | "staff", s.full_name ?? "");
      if (!res.success) setError(res.error);
      else router.refresh();
    });
  const remove = () =>
    start(async () => {
      if (!removing) return;
      setError(null);
      const res = await removeStaff(removing.user_id);
      setRemoving(null);
      if (!res.success) setError(res.error);
      else {
        setNotice(`${removing.email} can no longer open the admin. Their customer account still works.`);
        router.refresh();
      }
    });

  return (
    <>
      {error && <p role="alert" className="rounded-[var(--radius-2xl)] bg-[var(--color-error-50)] px-4 py-3 text-[length:var(--text-sm)] text-[var(--color-error-600)]">{error}</p>}
      {notice && <p role="status" className="rounded-[var(--radius-2xl)] bg-[var(--color-success-50)] px-4 py-3 text-[length:var(--text-sm)] text-[var(--color-success-800)]">{notice}</p>}
      <section className={SCARD}>
        <CardHeading
          title="Team members"
          hint={`${staff.length} with admin access`}
          action={isAdmin ? <Button type="button" size="small" onClick={() => { setError(null); setAdding(true); }}><Add size={16} color="currentColor" /> Add staff</Button> : undefined}
        />
        <div className="-mx-[var(--spacing-xl)] overflow-x-auto">
          <table className="w-full min-w-[620px] text-left">
            <thead className="bg-[var(--color-bg-secondary)] text-[length:var(--text-xs)] text-[var(--color-text-secondary)]">
              <tr>
                <th className="px-[var(--spacing-xl)] py-2.5 font-medium">Name</th>
                <th className="px-3 py-2.5 font-medium">Role</th>
                <th className="px-3 py-2.5 font-medium">Last signed in</th>
                <th className="px-[var(--spacing-xl)] py-2.5" />
              </tr>
            </thead>
            <tbody className="text-[length:var(--text-sm)]">
              {staff.map((s) => (
                <tr key={s.user_id} className="border-t border-[var(--color-border-default)]">
                  <td className="px-[var(--spacing-xl)] py-3">
                    <p className="font-medium">{s.full_name || s.email.split("@")[0]}{s.user_id === meId && <span className="ml-2 text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">You</span>}</p>
                    <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">{s.email}</p>
                  </td>
                  <td className="px-3 py-3">
                    {isAdmin && s.user_id !== meId ? (
                      <select value={s.role} disabled={pending} onChange={(e) => changeRole(s, e.target.value)} className="h-12 rounded-full border border-[var(--color-border-default)] bg-transparent px-4 text-[length:var(--text-sm)]" aria-label={`Role for ${s.email}`}>
                        <option value="admin">Admin</option>
                        <option value="staff">Staff</option>
                      </select>
                    ) : (
                      <span className="capitalize">{s.role}</span>
                    )}
                  </td>
                  <td className="px-3 py-3 text-[var(--color-text-secondary)]">
                    {s.last_sign_in_at ? new Date(s.last_sign_in_at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "Never"}
                  </td>
                  <td className="px-[var(--spacing-xl)] py-3 text-right">
                    {isAdmin && s.user_id !== meId && (
                      <button type="button" onClick={() => setRemoving(s)} className="text-[length:var(--text-sm)] font-medium text-[var(--color-error-500)] hover:underline">
                        Remove access
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {adding && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={() => setAdding(false)}>
          <div role="dialog" aria-modal="true" aria-label="Add staff" onClick={(e) => e.stopPropagation()} className="flex h-full w-full max-w-[440px] flex-col bg-[var(--color-bg-primary)]">
            <div className="flex items-start justify-between border-b border-[var(--color-border-default)] p-[var(--spacing-xl)]">
              <div>
                <h2 className="text-[length:var(--text-lg)] font-medium">Add staff</h2>
                <p className="mt-0.5 text-[length:var(--text-sm)] text-[var(--color-text-tertiary)]">They need a MIROON account first — ask them to sign up at miroon.example.com, then add their email here.</p>
              </div>
              <XClose onClick={() => setAdding(false)} />
            </div>
            <div className="flex flex-1 flex-col gap-[var(--spacing-lg)] overflow-y-auto p-[var(--spacing-xl)]">
              {error && <p role="alert" className="text-[length:var(--text-sm)] text-[var(--color-error-500)]">{error}</p>}
              <Input label="Their account email *" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              <Input label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="As shown in the admin" />
              <Select
                label="Role"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value as "admin" | "staff" })}
                options={[
                  { value: "staff", label: "Staff · runs orders, products, inventory, customers" },
                  { value: "admin", label: "Admin · everything, including Settings and staff" },
                ]}
              />
            </div>
            <div className="flex justify-end gap-2 border-t border-[var(--color-border-default)] p-[var(--spacing-xl)]">
              <Button type="button" variant="secondary" onClick={() => setAdding(false)}>Cancel</Button>
              <Button type="button" disabled={pending || !form.email.trim()} onClick={add}>{pending ? "Adding…" : "Give access"}</Button>
            </div>
          </div>
        </div>
      )}

      {removing && (
        <ConfirmDialog title={`Remove ${removing.email}?`} confirmLabel="Remove access" destructive pending={pending} onConfirm={remove} onClose={() => setRemoving(null)}>
          <p>They&apos;ll be signed out of the admin on their next page load. Their past actions stay in the activity log, and their customer account keeps working.</p>
        </ConfirmDialog>
      )}
    </>
  );
}

/* ------------------------------------------------------------ security */

export function SecurityPanel({ email }: { email: string }) {
  const [pw, setPw] = React.useState({ current: "", next: "", confirm: "" });
  const [show, setShow] = React.useState(false);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [msg, setMsg] = React.useState<{ ok: boolean; text: string } | null>(null);
  const [confirmOut, setConfirmOut] = React.useState(false);
  const [pending, start] = React.useTransition();

  const strength = [/.{10,}/, /[A-Z]/, /[a-z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(pw.next)).length;

  const change = () =>
    start(async () => {
      setMsg(null);
      const e: Record<string, string> = {};
      if (!pw.current) e.current = "Enter your current password.";
      if (pw.next.length < 10) e.next = "Use at least 10 characters.";
      else if (strength < 4) e.next = "Mix upper and lower case, numbers and a symbol.";
      if (pw.next !== pw.confirm) e.confirm = "Passwords don't match.";
      if (pw.next && pw.next === pw.current) e.next = "Choose a password you haven't used here.";
      setErrors(e);
      if (Object.keys(e).length) return;
      const supabase = createClient();
      const { error: authErr } = await supabase.auth.signInWithPassword({ email, password: pw.current });
      if (authErr) return setErrors({ current: "That isn't your current password." });
      const { error } = await supabase.auth.updateUser({ password: pw.next });
      if (error) return setMsg({ ok: false, text: error.message });
      await logSecurityEvent("Changed their admin password");
      setPw({ current: "", next: "", confirm: "" });
      setMsg({ ok: true, text: "Password changed. Use it next time you sign in." });
    });

  const signOutOthers = () =>
    start(async () => {
      const { error } = await createClient().auth.signOut({ scope: "others" });
      setConfirmOut(false);
      if (error) return setMsg({ ok: false, text: error.message });
      await logSecurityEvent("Signed out of all other devices");
      setMsg({ ok: true, text: "Signed out everywhere else. This browser stays signed in." });
    });

  const eye = (
    <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide passwords" : "Show passwords"} className="text-[var(--color-text-tertiary)]">
      {show ? <EyeSlash size={18} color="currentColor" /> : <Eye size={18} color="currentColor" />}
    </button>
  );

  return (
    <>
      {msg && <p role={msg.ok ? "status" : "alert"} className={`rounded-[var(--radius-2xl)] px-4 py-3 text-[length:var(--text-sm)] ${msg.ok ? "bg-[var(--color-success-50)] text-[var(--color-success-800)]" : "bg-[var(--color-error-50)] text-[var(--color-error-600)]"}`}>{msg.text}</p>}
      <section className={SCARD}>
        <CardHeading title="Change your password" hint={`Signed in as ${email}`} />
        <Input label="Current password" type={show ? "text" : "password"} autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} error={errors.current} trailingIcon={eye} />
        <div className="grid grid-cols-1 gap-[var(--spacing-lg)] sm:grid-cols-2">
          <Input label="New password" type={show ? "text" : "password"} autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} error={errors.next} hint={pw.next ? ["Too weak", "Too weak", "Weak", "Okay", "Strong", "Strong"][strength] : "At least 10 characters"} />
          <Input label="Confirm new password" type={show ? "text" : "password"} autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} error={errors.confirm} />
        </div>
        <div><Button type="button" disabled={pending} onClick={change}>{pending ? "Saving…" : "Change password"}</Button></div>
      </section>
      <section className={SCARD}>
        <CardHeading title="Sessions" hint="Use this if you signed in on a shared or lost device." />
        <div><Button type="button" variant="secondary" onClick={() => setConfirmOut(true)}>Sign out of all other devices</Button></div>
      </section>
      <section className={SCARD}>
        <CardHeading title="2-step verification" hint="Not available yet. Use a long, unique password in the meantime." />
      </section>
      {confirmOut && (
        <ConfirmDialog title="Sign out everywhere else?" confirmLabel="Sign out other devices" pending={pending} onConfirm={signOutOthers} onClose={() => setConfirmOut(false)}>
          <p>Any other browser or phone signed in to your account will need to sign in again. This one stays signed in.</p>
        </ConfirmDialog>
      )}
    </>
  );
}

/* ------------------------------------------------------------ preferences */

export function PreferencesPanel({ name, email, role }: { name: string; email: string; role: string }) {
  const router = useRouter();
  const [value, setValue] = React.useState(name);
  const [msg, setMsg] = React.useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = React.useTransition();
  return (
    <>
      {msg && <p role={msg.ok ? "status" : "alert"} className={`rounded-[var(--radius-2xl)] px-4 py-3 text-[length:var(--text-sm)] ${msg.ok ? "bg-[var(--color-success-50)] text-[var(--color-success-800)]" : "bg-[var(--color-error-50)] text-[var(--color-error-600)]"}`}>{msg.text}</p>}
      <section className={SCARD}>
        <CardHeading title="Your profile" hint="Shown in the admin header and on activity you log." />
        <Input label="Display name" value={value} onChange={(e) => setValue(e.target.value)} maxLength={60} />
        <div className="grid grid-cols-1 gap-[var(--spacing-lg)] sm:grid-cols-2">
          <Input label="Email" value={email} disabled hint="Change it from your customer account" />
          <Input label="Role" value={role === "admin" ? "Admin" : "Staff"} disabled />
        </div>
        <div>
          <Button
            type="button"
            disabled={pending || value.trim() === name}
            onClick={() =>
              start(async () => {
                const res = await updateMyName(value);
                setMsg(res.success ? { ok: true, text: "Name updated." } : { ok: false, text: res.error });
                if (res.success) router.refresh();
              })
            }
          >
            {pending ? "Saving…" : "Save"}
          </Button>
        </div>
      </section>
    </>
  );
}
