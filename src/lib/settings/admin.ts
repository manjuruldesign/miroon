import "server-only";
import { createClient } from "@/lib/supabase/server";
import { DEFAULT_SETTINGS, withDefaults, type SettingsKey, type SettingsMap } from "@/lib/settings/types";

export async function getAllSettings(): Promise<{ settings: SettingsMap; updated: Partial<Record<SettingsKey, string>>; error: string | null }> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("app_settings").select("key, value, updated_at");
  const by = new Map((data ?? []).map((r) => [r.key, r]));
  const settings = Object.fromEntries(
    (Object.keys(DEFAULT_SETTINGS) as SettingsKey[]).map((k) => [k, withDefaults(k, by.get(k)?.value)])
  ) as unknown as SettingsMap;
  const updated = Object.fromEntries([...by.entries()].map(([k, r]) => [k, r.updated_at])) as Partial<Record<SettingsKey, string>>;
  return { settings, updated, error: error?.message ?? null };
}

export interface AdminMe {
  id: string;
  email: string;
  name: string;
  role: "admin" | "staff";
}

export async function getAdminMe(): Promise<AdminMe | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: p } = await supabase.from("profiles").select("full_name, role").eq("id", user.id).maybeSingle();
  return {
    id: user.id,
    email: user.email ?? "",
    name: p?.full_name || user.email?.split("@")[0] || "Admin",
    role: (p?.role as "admin" | "staff") ?? "staff",
  };
}

export async function listStaff() {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_list_staff");
  return { staff: data ?? [], error: error?.message ?? null };
}

export async function listAdminActivity(opts: { area?: string; q?: string; limit?: number } = {}) {
  const supabase = await createClient();
  let query = supabase.from("admin_activity").select("*").order("created_at", { ascending: false }).limit(opts.limit ?? 100);
  if (opts.area && opts.area !== "all") query = query.eq("area", opts.area);
  if (opts.q?.trim()) query = query.ilike("action", `%${opts.q.trim()}%`);
  const [{ data, error }, staff] = await Promise.all([query, supabase.from("profiles").select("id, full_name")]);
  const name = new Map((staff.data ?? []).map((p) => [p.id, p.full_name ?? "Staff"]));
  return {
    rows: (data ?? []).map((r) => ({ ...r, actor: r.actor_id ? name.get(r.actor_id) ?? "Former staff" : "System" })),
    error: error?.message ?? null,
  };
}
