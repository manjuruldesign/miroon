"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { SETTINGS_TAG } from "@/lib/settings/store";
import {
  DEFAULT_SETTINGS,
  PAYMENT_LABEL,
  type BusinessSettings,
  type DeliverySettings,
  type GeneralSettings,
  type LoyaltySettings,
  type NotificationSettings,
  type PaymentMethodKey,
  type PaymentSettings,
  type SettingsKey,
  type SettingsMap,
} from "@/lib/settings/types";

export type SettingsResult = { success: true } | { success: false; error: string; fieldErrors?: Record<string, string> };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const isUrl = (v: string) => !v || /^https:\/\/[^\s]+\.[^\s]+/.test(v);
const bdMobile = (v: string) => {
  let d = v.replace(/\D/g, "");
  if (d.startsWith("880")) d = d.slice(3);
  if (d.length === 10) d = "0" + d;
  return /^01[3-9]\d{8}$/.test(d);
};
const trimAll = <T extends object>(o: T): T =>
  Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === "string" ? v.trim() : v])) as T;

function validate(key: SettingsKey, raw: unknown): { value: unknown; errors: Record<string, string> } {
  const e: Record<string, string> = {};
  switch (key) {
    case "business": {
      const v = trimAll({ ...DEFAULT_SETTINGS.business, ...(raw as BusinessSettings) });
      if (!v.name) e.name = "Business name is required.";
      if (v.tagline.length > 80) e.tagline = "Keep the tagline to 80 characters.";
      if (!EMAIL_RE.test(v.email)) e.email = "Enter a valid contact email.";
      if (!bdMobile(v.phone)) e.phone = "Use an 11-digit Bangladesh mobile number.";
      if (v.whatsapp && !bdMobile(v.whatsapp)) e.whatsapp = "Use an 11-digit Bangladesh mobile number, or leave it empty.";
      if (!v.address) e.address = "Address is required, couriers use it as the pickup address.";
      if (!v.city) e.city = "City / area is required.";
      if (v.postcode && !/^\d{4}$/.test(v.postcode)) e.postcode = "Bangladesh postcodes are 4 digits.";
      for (const k of ["facebook", "instagram", "tiktok", "youtube"] as const)
        if (!isUrl(v[k])) e[k] = "Use a full link starting with https://, or leave it empty.";
      return { value: v, errors: e };
    }
    case "general": {
      const v = trimAll({ ...DEFAULT_SETTINGS.general, ...(raw as GeneralSettings) });
      return { value: v, errors: e };
    }
    case "delivery": {
      const v = raw as DeliverySettings;
      const keys = new Set<string>();
      const zones = (v.zones ?? []).map((z, i) => {
        const label = (z.label ?? "").trim();
        const key = (z.key || label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || `zone-${i + 1}`).slice(0, 40);
        if (!label) e[`zones.${i}.label`] = "Name the zone.";
        if (keys.has(key)) e[`zones.${i}.label`] = "Two zones can't share a name.";
        keys.add(key);
        if (!Number.isFinite(z.fee) || z.fee < 0 || z.fee > 5000) e[`zones.${i}.fee`] = "Charge must be ৳0–৳5,000.";
        if (!Number.isInteger(z.eta_min) || !Number.isInteger(z.eta_max) || z.eta_min < 0 || z.eta_max < z.eta_min || z.eta_max > 30)
          e[`zones.${i}.eta`] = "Use whole days, e.g. 2–3.";
        return {
          key,
          label,
          areas: (z.areas ?? "").trim(),
          fee: Math.round(z.fee),
          eta_min: z.eta_min,
          eta_max: z.eta_max,
          courier: (z.courier ?? "").trim(),
          active: !!z.active,
          free_eligible: !!z.free_eligible,
        };
      });
      if (!zones.some((z) => z.active)) e.zones = "Keep at least one zone on, or customers can't check out.";
      if (!Number.isFinite(v.free_delivery_min) || v.free_delivery_min < 0) e.free_delivery_min = "Use ৳0 (off) or more.";
      if (!Number.isFinite(v.extra_per_kg) || v.extra_per_kg < 0) e.extra_per_kg = "Use ৳0 or more.";
      return {
        value: {
          zones,
          free_delivery_min: Math.round(v.free_delivery_min),
          extra_per_kg: Math.round(v.extra_per_kg),
          auto_book_courier: !!v.auto_book_courier,
          staff_can_change_fee: !!v.staff_can_change_fee,
        },
        errors: e,
      };
    }
    case "payments": {
      const v = raw as PaymentSettings;
      const out = Object.fromEntries(
        (Object.keys(DEFAULT_SETTINGS.payments) as PaymentMethodKey[]).map((m) => [
          m,
          { enabled: !!v[m]?.enabled, note: (v[m]?.note ?? "").trim().slice(0, 80) || DEFAULT_SETTINGS.payments[m].note },
        ])
      ) as PaymentSettings;
      if (!Object.values(out).some((m) => m.enabled)) e.methods = "Keep at least one payment method on.";
      return { value: out, errors: e };
    }
    case "loyalty": {
      const v = raw as LoyaltySettings;
      if (!Number.isFinite(v.points_per_100) || v.points_per_100 < 0 || v.points_per_100 > 20) e.points_per_100 = "Use 0–20 points.";
      if (!Number.isFinite(v.max_points_share) || v.max_points_share < 0 || v.max_points_share > 100) e.max_points_share = "Use 0–100%.";
      if (!Number.isFinite(v.max_voucher) || v.max_voucher < 0 || v.max_voucher > 100000) e.max_voucher = "Use ৳0–৳1,00,000.";
      return { value: { points_per_100: v.points_per_100, max_points_share: Math.round(v.max_points_share), max_voucher: Math.round(v.max_voucher) }, errors: e };
    }
    case "notifications": {
      const v = { ...DEFAULT_SETTINGS.notifications, ...(raw as NotificationSettings) };
      const emails = v.recipients.split(/[,\s]+/).filter(Boolean);
      if (emails.some((m) => !EMAIL_RE.test(m))) e.recipients = "Separate email addresses with commas.";
      return { value: { ...v, recipients: emails.join(", ") }, errors: e };
    }
  }
}

function describe(key: SettingsKey, before: unknown, after: unknown): string {
  if (key === "delivery") {
    const a = before as DeliverySettings;
    const b = after as DeliverySettings;
    const changes: string[] = [];
    for (const z of b.zones) {
      const old = a?.zones?.find((x) => x.key === z.key);
      if (!old) changes.push(`added ${z.label}`);
      else {
        if (old.fee !== z.fee) changes.push(`${z.label} ৳${old.fee} → ৳${z.fee}`);
        if (old.active !== z.active) changes.push(`${z.label} ${z.active ? "on" : "off"}`);
      }
    }
    for (const z of a?.zones ?? []) if (!b.zones.some((x) => x.key === z.key)) changes.push(`removed ${z.label}`);
    if (a?.free_delivery_min !== b.free_delivery_min) changes.push(`free delivery from ৳${b.free_delivery_min}`);
    return changes.length ? `Delivery: ${changes.join(", ")}` : "Delivery settings saved";
  }
  if (key === "payments") {
    const a = before as PaymentSettings;
    const b = after as PaymentSettings;
    const flips = (Object.keys(b) as PaymentMethodKey[]).filter((m) => a?.[m]?.enabled !== b[m].enabled).map((m) => `${PAYMENT_LABEL[m]} ${b[m].enabled ? "on" : "off"}`);
    return flips.length ? `Payments: ${flips.join(", ")}` : "Payment settings saved";
  }
  const label: Record<SettingsKey, string> = {
    business: "Business profile",
    general: "General settings",
    delivery: "Delivery",
    payments: "Payments",
    loyalty: "Points and vouchers",
    notifications: "Notifications",
  };
  return `${label[key]} updated`;
}

/** Save one settings group. Admin only (enforced by RLS); storefront caches are refreshed. */
export async function saveSettings<K extends SettingsKey>(key: K, raw: SettingsMap[K]): Promise<SettingsResult> {
  const { value, errors } = validate(key, raw);
  if (Object.keys(errors).length) return { success: false, error: "Please fix the highlighted fields.", fieldErrors: errors };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Your session has expired. Sign in again." };
  const { data: me } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (me?.role !== "admin") return { success: false, error: "Only admins can change settings. Ask an admin to make this change." };

  const { data: before } = await supabase.from("app_settings").select("value").eq("key", key).maybeSingle();
  const { error } = await supabase
    .from("app_settings")
    .upsert({ key, value: value as never, updated_by: user.id, updated_at: new Date().toISOString() });
  if (error) return { success: false, error: error.message };

  await supabase.from("admin_activity").insert({
    area: key,
    action: describe(key, before?.value, value),
    sensitive: key === "payments" || key === "delivery",
    actor_id: user.id,
  });
  revalidateTag(SETTINGS_TAG, "max");
  revalidatePath("/admin/settings", "layout");
  return { success: true };
}

export async function grantStaff(email: string, role: "admin" | "staff", name: string): Promise<SettingsResult> {
  if (!EMAIL_RE.test(email.trim())) return { success: false, error: "Enter their email address.", fieldErrors: { email: "Enter a valid email." } };
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_grant_staff", { p_email: email.trim(), p_role: role, p_name: name.trim() || undefined });
  if (error) return { success: false, error: error.message };
  revalidatePath("/admin/settings", "layout");
  return { success: true };
}

export async function removeStaff(userId: string): Promise<SettingsResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_remove_staff", { p_user: userId });
  if (error) return { success: false, error: error.message };
  revalidatePath("/admin/settings", "layout");
  return { success: true };
}

export async function updateMyName(name: string): Promise<SettingsResult> {
  const n = name.trim();
  if (!n || n.length > 60) return { success: false, error: "Enter a name up to 60 characters.", fieldErrors: { name: "Enter your name." } };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Your session has expired. Sign in again." };
  const { error } = await supabase.rpc("update_my_staff_name", { p_name: n });
  if (error) return { success: false, error: error.message };
  revalidatePath("/admin", "layout");
  return { success: true };
}

/** Records a security event done in the browser (password change, sign-out elsewhere). */
export async function logSecurityEvent(action: string): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;
  await supabase.from("admin_activity").insert({ area: "security", action: action.slice(0, 200), sensitive: true, actor_id: user.id });
}
