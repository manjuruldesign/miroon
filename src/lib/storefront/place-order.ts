"use server";

import { createClient } from "@/lib/supabase/server";
import type { GiftPayload } from "@/lib/gifts/shared";

export type PlaceOrderInput = {
  items: { slug: string; qty: number; variant?: string | null; gift?: GiftPayload }[];
  name: string;
  phone: string;
  email: string;
  address: string;
  zone: string;
  payment: string;
  points: number;
  voucherCode: string | null;
  voucherAmount: number;
  note: string;
};

export type PlaceOrderResult =
  | { ok: true; id: string; number: string; subtotal: number; shippingFee: number; discount: number; total: number }
  | { ok: false; error: string };

/** Writes a real pending order (orders + order_items) via place_order_v2, or place_order_v3 when it holds custom gifts. Guests can order too (cash on delivery). */
export async function placeOrder(input: PlaceOrderInput): Promise<PlaceOrderResult> {
  try {
    const supabase = await createClient();
    // Not yet in the generated database types.
    const rpc = supabase.rpc.bind(supabase) as unknown as (
      fn: string,
      args: Record<string, unknown>
    ) => Promise<{ data: unknown; error: { message: string } | null }>;
    const { data, error } = await rpc(input.items.some((i) => i.gift) ? "place_order_v3" : "place_order_v2", {
      p_items: input.items,
      p_name: input.name,
      p_phone: input.phone,
      p_email: input.email,
      p_address: input.address,
      p_zone: input.zone,
      p_payment: input.payment,
      p_note: input.note,
    });
    if (error) return { ok: false, error: friendly(error.message) };
    const row = (Array.isArray(data) ? data[0] : data) as
      | { order_id: string; order_no: number | null; subtotal: number; shipping_fee: number; discount: number; total: number }
      | undefined;
    if (!row) return { ok: false, error: "অর্ডার করা যায়নি। আবার চেষ্টা করুন।" };
    return {
      ok: true,
      id: row.order_id,
      number: row.order_no ? `MQ-${row.order_no}` : `MQ-${row.order_id.slice(0, 8).toUpperCase()}`,
      subtotal: Number(row.subtotal),
      shippingFee: Number(row.shipping_fee),
      discount: Number(row.discount),
      total: Number(row.total),
    };
  } catch {
    return { ok: false, error: "অর্ডার করা যায়নি। আবার চেষ্টা করুন।" };
  }
}

const ERRORS: [string, string][] = [
  ["That design is no longer available", "কার্টের একটি গিফট ডিজাইন আর পাওয়া যাচ্ছে না। সেটি সরিয়ে আরেকটি বেছে নিন।"],
  ["That template is no longer available", "কার্টের একটি গিফট টেমপ্লেট আর নেই। কার্ট থেকে লেখা বদলে নিন।"],
  ["Choose a template for this gift", "কার্টের একটি গিফটের জন্য টেমপ্লেট বেছে নিন।"],
  ["Tell us what to print", "কার্টের একটি গিফটে কী লেখা থাকবে তা দিন।"],
  ["Fill in every required field", "কার্টের একটি গিফটে কিছু তথ্য বাকি আছে। কার্ট থেকে লেখা বদলে নিন।"],
  ["Too many names", "এক অর্ডারে সর্বোচ্চ ৩০০টি নাম দেওয়া যায়।"],
  ["A name is too long", "গিফটের একটি নাম অনেক লম্বা হয়ে গেছে।"],
  ["Too many items in one order", "এক অর্ডারে এত পণ্য নেওয়া যাচ্ছে না। কয়েকটি অর্ডারে ভাগ করুন, অথবা আমাদের ফোন দিন।"],
  ["Your bag is empty", "আপনার কার্ট খালি।"],
  ["Name, phone and address are required", "নাম, ফোন নম্বর আর ঠিকানা দিন।"],
  ["Some details are too long", "কিছু তথ্য অনেক লম্বা হয়ে গেছে।"],
  ["Too many orders from this number", "এই নম্বর থেকে অনেকগুলো অর্ডার হয়েছে। অর্ডার করতে আমাদের ফোন দিন।"],
  ["That payment method isn't available", "এই পেমেন্ট পদ্ধতি এখন চালু নেই।"],
  ["Please sign in to pay online", "অনলাইনে পেমেন্টের জন্য লগইন করুন, অথবা ক্যাশ অন ডেলিভারি বেছে নিন।"],
  ["We don't deliver to that area", "এই এলাকায় এখন ডেলিভারি দিচ্ছি না।"],
  ["An item in your bag is no longer available", "কার্টের একটি পণ্য আর পাওয়া যাচ্ছে না।"],
];
const friendly = (m: string) => ERRORS.find(([k]) => m.includes(k))?.[1] ?? "অর্ডার করা যায়নি। আবার চেষ্টা করুন।";
