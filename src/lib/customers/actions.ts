"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  BD_DISTRICTS,
  DEFAULT_SEGMENT_RULES,
  normalizeBdMobile,
  phoneKey,
  STAFF_SOURCES,
  type ContactChannel,
  type CustomerAddressInput,
  type CustomerFormInput,
  type SegmentRules,
} from "@/lib/customers/types";

export type Result<T = undefined> =
  | ({ success: true } & (T extends undefined ? object : { data: T }))
  | { success: false; error: string; fieldErrors?: Record<string, string> };

async function staff() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, uid: user?.id ?? null };
}

const EXPIRED = { success: false as const, error: "Your session has expired. Sign in again." };

function refresh(id?: string) {
  revalidatePath("/admin/customers", "layout");
  if (id) revalidatePath(`/admin/customers/${id}`);
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateContact(input: CustomerFormInput, errors: Record<string, string>) {
  if (!input.full_name.trim()) errors.full_name = "Enter the customer's name.";
  else if (input.full_name.trim().length > 80) errors.full_name = "Keep the name under 80 characters.";
  if (!normalizeBdMobile(input.phone)) errors.phone = "Use an 11-digit Bangladesh mobile number starting 013–019.";
  if (input.alt_phone.trim() && !normalizeBdMobile(input.alt_phone))
    errors.alt_phone = "Use an 11-digit Bangladesh mobile number, or leave it empty.";
  if (input.email.trim() && !EMAIL_RE.test(input.email.trim())) errors.email = "Enter a valid email, or leave it empty.";
}

function validateAddress(a: CustomerAddressInput, errors: Record<string, string>, prefix = "address.") {
  if (!a.label.trim()) errors[`${prefix}label`] = "Give the address a label, e.g. Home.";
  if (!BD_DISTRICTS.includes(a.district)) errors[`${prefix}district`] = "Choose a district.";
  if (a.address.trim().length < 8) errors[`${prefix}address`] = "Enter the full address: house, road, area.";
}

const addressRow = (a: CustomerAddressInput) => ({
  label: a.label.trim(),
  district: a.district,
  area: a.area.trim() || null,
  address: a.address.trim(),
  landmark: a.landmark.trim() || null,
});

/** Customer added by staff (phone, social, walk-in). Website customers are created at checkout. */
export async function createCustomer(
  input: CustomerFormInput,
  opts: { allowDuplicatePhone?: boolean } = {}
): Promise<Result<{ id: string }>> {
  const errors: Record<string, string> = {};
  validateContact(input, errors);
  if (!STAFF_SOURCES.some((s) => s.value === input.source)) errors.source = "Choose how they reached you.";
  if (input.address) validateAddress(input.address, errors);
  if (Object.keys(errors).length) return { success: false, error: "Please fix the highlighted fields.", fieldErrors: errors };

  const { supabase, uid } = await staff();
  if (!uid) return EXPIRED;

  const phone = normalizeBdMobile(input.phone)!;
  if (!opts.allowDuplicatePhone) {
    const key = phoneKey(phone);
    const { data: all } = await supabase.from("customers").select("id, full_name, phone, alt_phone, status");
    const match = (all ?? []).find((c) => c.status !== "merged" && [c.phone, c.alt_phone].some((p) => phoneKey(p) === key));
    if (match)
      return {
        success: false,
        error: `DUPLICATE:${match.id}:${match.full_name}`,
        fieldErrors: { phone: `${match.full_name} already uses this number.` },
      };
  }

  const { data: created, error } = await supabase
    .from("customers")
    .insert({
      full_name: input.full_name.trim(),
      phone,
      alt_phone: input.alt_phone.trim() ? normalizeBdMobile(input.alt_phone) : null,
      email: input.email.trim().toLowerCase() || null,
      source: input.source,
      social_handle: input.social_handle.trim() || null,
      created_by: uid,
    })
    .select("id")
    .single();
  if (error) return { success: false, error: error.message };

  const id = created.id;
  if (input.address) {
    // Address row first, then the checkout copy on the customer (the sync trigger sees it already exists).
    await supabase.from("customer_addresses").insert({ ...addressRow(input.address), customer_id: id, is_default: true, created_by: uid });
    await supabase.from("customers").update({ address: input.address.address.trim() }).eq("id", id);
  }
  if (input.note.trim()) {
    await supabase.from("customer_notes").insert({ customer_id: id, body: input.note.trim().slice(0, 2000), author_id: uid });
  }
  await supabase.from("customer_activity").insert({
    customer_id: id,
    kind: "created",
    summary: `Customer created · via ${STAFF_SOURCES.find((s) => s.value === input.source)?.label ?? "staff"}`,
    actor_id: uid,
  });

  refresh();
  return { success: true, data: { id } };
}

export async function updateCustomer(id: string, input: Omit<CustomerFormInput, "address" | "note">): Promise<Result> {
  const errors: Record<string, string> = {};
  validateContact({ ...input, address: null, note: "" }, errors);
  if (Object.keys(errors).length) return { success: false, error: "Please fix the highlighted fields.", fieldErrors: errors };

  const { supabase, uid } = await staff();
  if (!uid) return EXPIRED;

  const { data: before } = await supabase.from("customers").select("full_name, phone, alt_phone, email").eq("id", id).maybeSingle();
  if (!before) return { success: false, error: "Customer not found." };

  const next = {
    full_name: input.full_name.trim(),
    phone: normalizeBdMobile(input.phone)!,
    alt_phone: input.alt_phone.trim() ? normalizeBdMobile(input.alt_phone) : null,
    email: input.email.trim().toLowerCase() || null,
    social_handle: input.social_handle.trim() || null,
    updated_at: new Date().toISOString(),
  };
  const { error } = await supabase.from("customers").update(next).eq("id", id);
  if (error) return { success: false, error: error.message };

  const changed = (["full_name", "phone", "alt_phone", "email"] as const)
    .filter((k) => (before[k] ?? null) !== (next[k] ?? null))
    .map((k) => ({ full_name: "name", phone: "phone", alt_phone: "alternate phone", email: "email" })[k]);
  if (changed.length) {
    await supabase.from("customer_activity").insert({
      customer_id: id,
      kind: "updated",
      summary: `Profile updated · ${changed.join(", ")} changed`,
      detail: changed.includes("phone") ? "Past orders keep the phone used at the time." : null,
      actor_id: uid,
    });
  }
  refresh(id);
  return { success: true };
}

export async function saveAddress(customerId: string, input: CustomerAddressInput): Promise<Result> {
  const errors: Record<string, string> = {};
  validateAddress(input, errors, "");
  if (Object.keys(errors).length) return { success: false, error: "Please fix the highlighted fields.", fieldErrors: errors };
  const { supabase, uid } = await staff();
  if (!uid) return EXPIRED;

  const { count } = await supabase.from("customer_addresses").select("id", { count: "exact", head: true }).eq("customer_id", customerId);
  const makeDefault = input.is_default || (count ?? 0) === 0;
  if (makeDefault) await supabase.from("customer_addresses").update({ is_default: false }).eq("customer_id", customerId);

  const row = { ...addressRow(input), is_default: makeDefault };
  const { error } = input.id
    ? await supabase.from("customer_addresses").update(row).eq("id", input.id).eq("customer_id", customerId)
    : await supabase.from("customer_addresses").insert({ ...row, customer_id: customerId, created_by: uid });
  if (error) return { success: false, error: error.message };

  if (makeDefault) await supabase.from("customers").update({ address: row.address }).eq("id", customerId);
  await supabase.from("customer_activity").insert({
    customer_id: customerId,
    kind: "address",
    summary: `${input.id ? "Address updated" : "Address added"} · ${row.label}`,
    actor_id: uid,
  });
  refresh(customerId);
  return { success: true };
}

/** An address can't be removed while it's the only one and an order is still open. */
export async function deleteAddress(customerId: string, addressId: string): Promise<Result> {
  const { supabase, uid } = await staff();
  if (!uid) return EXPIRED;
  const [{ data: addrs }, { count: open }] = await Promise.all([
    supabase.from("customer_addresses").select("id, label, is_default").eq("customer_id", customerId),
    supabase
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("customer_id", customerId)
      .in("status", ["pending", "confirmed", "shipped"]),
  ]);
  const target = addrs?.find((a) => a.id === addressId);
  if (!target) return { success: false, error: "Address not found." };
  if ((addrs?.length ?? 0) === 1 && (open ?? 0) > 0)
    return { success: false, error: "This is the only address and an order is still open. Add another address first." };

  const { error } = await supabase.from("customer_addresses").delete().eq("id", addressId);
  if (error) return { success: false, error: error.message };
  if (target.is_default) {
    const next = addrs!.find((a) => a.id !== addressId);
    if (next) await supabase.from("customer_addresses").update({ is_default: true }).eq("id", next.id);
  }
  await supabase.from("customer_activity").insert({ customer_id: customerId, kind: "address", summary: `Address removed · ${target.label}`, actor_id: uid });
  refresh(customerId);
  return { success: true };
}

export async function addNote(customerId: string, body: string, pinned = false): Promise<Result> {
  const text = body.trim();
  if (!text) return { success: false, error: "Write a note first." };
  if (text.length > 2000) return { success: false, error: "Keep notes under 2,000 characters." };
  const { supabase, uid } = await staff();
  if (!uid) return EXPIRED;
  if (pinned) await supabase.from("customer_notes").update({ pinned: false }).eq("customer_id", customerId);
  const { error } = await supabase.from("customer_notes").insert({ customer_id: customerId, body: text, pinned, author_id: uid });
  if (error) return { success: false, error: error.message };
  refresh(customerId);
  return { success: true };
}

export async function setNotePinned(customerId: string, noteId: string, pinned: boolean): Promise<Result> {
  const { supabase, uid } = await staff();
  if (!uid) return EXPIRED;
  if (pinned) await supabase.from("customer_notes").update({ pinned: false }).eq("customer_id", customerId);
  const { error } = await supabase.from("customer_notes").update({ pinned }).eq("id", noteId);
  if (error) return { success: false, error: error.message };
  refresh(customerId);
  return { success: true };
}

export async function deleteNote(customerId: string, noteId: string): Promise<Result> {
  const { supabase, uid } = await staff();
  if (!uid) return EXPIRED;
  const { error } = await supabase.from("customer_notes").delete().eq("id", noteId);
  if (error) return { success: false, error: error.message };
  refresh(customerId);
  return { success: true };
}

export async function logContact(
  customerId: string,
  input: { channel: ContactChannel; direction: "inbound" | "outbound"; summary: string; detail: string }
): Promise<Result> {
  const errors: Record<string, string> = {};
  if (!input.summary.trim()) errors.summary = "Say what it was about.";
  else if (input.summary.trim().length > 200) errors.summary = "Keep the summary under 200 characters.";
  if (input.detail.length > 2000) errors.detail = "Keep details under 2,000 characters.";
  if (Object.keys(errors).length) return { success: false, error: "Please fix the highlighted fields.", fieldErrors: errors };
  const { supabase, uid } = await staff();
  if (!uid) return EXPIRED;
  const { error } = await supabase.from("customer_activity").insert({
    customer_id: customerId,
    kind: "contact",
    channel: input.channel,
    direction: input.direction,
    summary: input.summary.trim(),
    detail: input.detail.trim() || null,
    actor_id: uid,
  });
  if (error) return { success: false, error: error.message };
  refresh(customerId);
  return { success: true };
}

/** Archive hides a customer from lists; blocked while an order is open. Orders are untouched. */
export async function archiveCustomer(customerId: string): Promise<Result> {
  const { supabase, uid } = await staff();
  if (!uid) return EXPIRED;
  const { count } = await supabase
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("customer_id", customerId)
    .in("status", ["pending", "confirmed", "shipped"]);
  if ((count ?? 0) > 0)
    return { success: false, error: `This customer has ${count} open order${count === 1 ? "" : "s"}. Finish or cancel them first.` };
  const { error } = await supabase
    .from("customers")
    .update({ status: "archived", archived_at: new Date().toISOString() })
    .eq("id", customerId)
    .eq("status", "active");
  if (error) return { success: false, error: error.message };
  await supabase.from("customer_activity").insert({ customer_id: customerId, kind: "archived", summary: "Customer archived", actor_id: uid });
  refresh(customerId);
  return { success: true };
}

export async function restoreCustomer(customerId: string): Promise<Result> {
  const { supabase, uid } = await staff();
  if (!uid) return EXPIRED;
  const { error } = await supabase
    .from("customers")
    .update({ status: "active", archived_at: null })
    .eq("id", customerId)
    .eq("status", "archived");
  if (error) return { success: false, error: error.message };
  await supabase.from("customer_activity").insert({ customer_id: customerId, kind: "restored", summary: "Customer restored", actor_id: uid });
  refresh(customerId);
  return { success: true };
}

export async function dismissDuplicate(a: string, b: string): Promise<Result> {
  const { supabase, uid } = await staff();
  if (!uid) return EXPIRED;
  const [x, y] = [a, b].sort();
  const { error } = await supabase.from("customer_duplicate_dismissals").upsert({ customer_a: x, customer_b: y, dismissed_by: uid });
  if (error) return { success: false, error: error.message };
  refresh();
  return { success: true };
}

/**
 * Merge `otherId` into `mainId`. Chosen contact fields are copied onto the
 * main record; orders, addresses, notes and activity move across; the other
 * record is closed as "merged" (never deleted).
 */
export async function mergeCustomers(
  mainId: string,
  otherId: string,
  keep: { full_name: "main" | "other"; phone: "main" | "other"; alt_phone: "main" | "other"; email: "main" | "other" }
): Promise<Result> {
  if (mainId === otherId) return { success: false, error: "Pick two different customers." };
  const { supabase, uid } = await staff();
  if (!uid) return EXPIRED;

  const { data: pair } = await supabase.from("customers").select("*").in("id", [mainId, otherId]);
  const main = pair?.find((c) => c.id === mainId);
  const other = pair?.find((c) => c.id === otherId);
  if (!main || !other) return { success: false, error: "One of these customers no longer exists." };
  if (main.status !== "active" || other.status !== "active") return { success: false, error: "Only active customers can be merged." };
  // A website customer's record id is their login; closing it would orphan their account.
  if (other.source === "website")
    return { success: false, error: "The website account must be the main record. Swap them and try again." };

  const pick = <K extends "full_name" | "phone" | "alt_phone" | "email">(k: K) => (keep[k] === "other" ? other[k] : main[k]);
  const { error: upErr } = await supabase
    .from("customers")
    .update({
      full_name: pick("full_name"),
      phone: pick("phone"),
      alt_phone: pick("alt_phone") ?? (keep.phone === "other" ? main.phone : other.phone),
      email: pick("email") ?? other.email ?? main.email,
      social_handle: main.social_handle ?? other.social_handle,
      updated_at: new Date().toISOString(),
    })
    .eq("id", mainId);
  if (upErr) return { success: false, error: upErr.message };

  await supabase.from("customer_addresses").update({ is_default: false }).eq("customer_id", otherId);
  const moves = await Promise.all([
    supabase.from("orders").update({ customer_id: mainId }).eq("customer_id", otherId),
    supabase.from("customer_addresses").update({ customer_id: mainId }).eq("customer_id", otherId),
    supabase.from("customer_notes").update({ customer_id: mainId }).eq("customer_id", otherId),
    supabase.from("customer_activity").update({ customer_id: mainId }).eq("customer_id", otherId),
  ]);
  const moveErr = moves.find((m) => m.error)?.error;
  if (moveErr) return { success: false, error: moveErr.message };

  await supabase.from("customers").update({ status: "merged", merged_into: mainId, updated_at: new Date().toISOString() }).eq("id", otherId);
  await supabase.from("customer_activity").insert([
    { customer_id: mainId, kind: "merged", summary: `Merged with ${other.full_name}`, detail: "Orders, addresses and notes combined.", actor_id: uid },
    { customer_id: otherId, kind: "merged", summary: `Merged into ${main.full_name}`, actor_id: uid },
  ]);
  refresh(mainId);
  return { success: true };
}

export async function saveSegmentRules(rules: SegmentRules): Promise<Result> {
  const errors: Record<string, string> = {};
  const intIn = (k: keyof SegmentRules, min: number, max: number, msg: string) => {
    const v = rules[k];
    if (!Number.isFinite(v) || v < min || v > max || Math.floor(v) !== v) errors[k] = msg;
  };
  intIn("vip_min_spent", 1000, 10_000_000, "Use a whole amount between ৳1,000 and ৳1,00,00,000.");
  intIn("vip_min_orders", 2, 100, "Use 2–100 orders.");
  intIn("vip_window_months", 1, 36, "Use 1–36 months.");
  intIn("inactive_days", 30, 730, "Use 30–730 days.");
  intIn("returning_min_orders", 2, 50, "Use 2–50 orders.");
  intIn("new_days", 7, 180, "Use 7–180 days.");
  if (!errors.new_days && !errors.inactive_days && rules.new_days >= rules.inactive_days)
    errors.new_days = "“New” must be shorter than the inactive period.";
  if (!errors.vip_min_orders && !errors.returning_min_orders && rules.vip_min_orders <= rules.returning_min_orders)
    errors.vip_min_orders = "VIP needs more orders than Returning.";
  if (Object.keys(errors).length) return { success: false, error: "Please fix the highlighted rules.", fieldErrors: errors };

  const { supabase, uid } = await staff();
  if (!uid) return EXPIRED;
  const value = Object.fromEntries(Object.keys(DEFAULT_SEGMENT_RULES).map((k) => [k, rules[k as keyof SegmentRules]]));
  const { error } = await supabase
    .from("app_settings")
    .upsert({ key: "customer_segments", value, updated_by: uid, updated_at: new Date().toISOString() });
  if (error) return { success: false, error: error.message };
  refresh();
  return { success: true };
}

/**
 * Erases personal details on request (name, contacts, addresses, notes).
 * Orders are kept for accounting but no longer show who placed them.
 */
export async function deletePersonalData(customerId: string, confirmName: string): Promise<Result> {
  const { supabase, uid } = await staff();
  if (!uid) return EXPIRED;
  const { data: c } = await supabase.from("customers").select("full_name, customer_no").eq("id", customerId).maybeSingle();
  if (!c) return { success: false, error: "Customer not found." };
  if (confirmName.trim() !== c.full_name) return { success: false, error: "Type the customer's name exactly to confirm." };
  const { count } = await supabase
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("customer_id", customerId)
    .in("status", ["pending", "confirmed", "shipped"]);
  if ((count ?? 0) > 0) return { success: false, error: "Finish or cancel this customer's open orders first." };

  await Promise.all([
    supabase.from("customer_addresses").delete().eq("customer_id", customerId),
    supabase.from("customer_notes").delete().eq("customer_id", customerId),
    supabase.from("orders").update({ shipping_address: null }).eq("customer_id", customerId),
  ]);
  const { error } = await supabase
    .from("customers")
    .update({
      full_name: `Deleted customer ${c.customer_no}`,
      phone: null,
      alt_phone: null,
      email: null,
      address: null,
      social_handle: null,
      status: "archived",
      archived_at: new Date().toISOString(),
    })
    .eq("id", customerId);
  if (error) return { success: false, error: error.message };
  await supabase.from("customer_activity").delete().eq("customer_id", customerId).neq("kind", "data_deleted");
  await supabase.from("customer_activity").insert({ customer_id: customerId, kind: "data_deleted", summary: "Personal data deleted on request", actor_id: uid });
  refresh(customerId);
  return { success: true };
}

/** Live duplicate-phone check for the add form. */
export async function checkPhone(phone: string, excludeId?: string): Promise<{ id: string; name: string }[]> {
  const key = phoneKey(phone);
  if (!key) return [];
  const { supabase } = await staff();
  const { data } = await supabase.from("customers").select("id, full_name, phone, alt_phone, status");
  return (data ?? [])
    .filter((c) => c.id !== excludeId && c.status !== "merged" && [c.phone, c.alt_phone].some((p) => phoneKey(p) === key))
    .map((c) => ({ id: c.id, name: c.full_name }));
}
