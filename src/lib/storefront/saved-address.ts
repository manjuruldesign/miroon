import { createClient } from "@/lib/supabase/server";

export type SavedDelivery = {
  name: string;
  phone: string;
  email: string;
  line: string;
  area: string;
  district: string;
  postcode: string;
} | null;

/**
 * The address the customer used on their last order (stored by the order RPC as
 * "line, area, district, postcode"). Null for guests or first-time buyers.
 */
export async function getSavedDelivery(): Promise<SavedDelivery> {
  try {
    const supabase = await createClient();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return null;
    const { data } = await supabase.from("customers").select("full_name, phone, email, address").eq("id", auth.user.id).maybeSingle();
    if (!data) return null;
    const meta = (auth.user.user_metadata ?? {}) as Record<string, unknown>;
    const parts = String(data?.address ?? "").split(",").map((s) => s.trim()).filter(Boolean);
    const postcode = parts.length && /^\d{4}$/.test(parts[parts.length - 1]) ? parts.pop()! : "";
    const district = parts.length > 1 ? parts.pop()! : "";
    const area = parts.length > 1 ? parts.pop()! : "";
    const phone = String(data?.phone ?? (typeof meta.phone === "string" ? meta.phone : "") ?? "");
    return {
      name: String(data?.full_name ?? (typeof meta.full_name === "string" ? meta.full_name : "") ?? ""),
      phone: phone.replace(/^\+?880\s*/, ""),
      email: String(data?.email ?? auth.user.email ?? ""),
      line: parts.join(", "),
      area,
      district,
      postcode,
    };
  } catch {
    return null;
  }
}
