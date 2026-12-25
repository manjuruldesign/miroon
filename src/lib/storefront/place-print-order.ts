"use server";

import { createClient } from "@/lib/supabase/server";
import {
  MAX_DETAIL_LENGTH,
  MAX_FRAME_NAMES,
  MAX_NAME_LENGTH,
  MAX_NIKAHNAMA_COPIES,
  type PrintKind,
} from "@/lib/storefront/custom-frames-shared";

export type PlacePrintOrderInput = {
  kind: PrintKind;
  design: string;
  /** Frame: one name per frame. Nikahnama: empty. */
  names: string[];
  /** Frame: institution, year. Nikahnama: groom, groom_father, bride, bride_father, date, venue, mahr. */
  details: Record<string, string>;
  /** Nikahnama only. */
  copies: number;
  instructions: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  zone: string;
};

export type PlacePrintOrderResult =
  | { ok: true; id: string; number: string; subtotal: number; shippingFee: number; total: number }
  | { ok: false; error: string };

const FALLBACK = "অর্ডার করা যায়নি। আবার চেষ্টা করুন, অথবা আমাদের ফোন দিন।";

/** Places a frame or nikahnama order (cash on delivery) and stores what to print with it. */
export async function placePrintOrder(input: PlacePrintOrderInput): Promise<PlacePrintOrderResult> {
  const names = input.kind === "frame" ? input.names.map((n) => n.trim()).filter(Boolean) : [];
  if (input.kind === "frame") {
    if (names.length === 0) return { ok: false, error: "অন্তত একটি নাম লিখুন।" };
    if (names.length > MAX_FRAME_NAMES) return { ok: false, error: `এক অর্ডারে সর্বোচ্চ ${MAX_FRAME_NAMES}টি নাম দেওয়া যায়।` };
    if (names.some((n) => n.length > MAX_NAME_LENGTH)) return { ok: false, error: "একটি নাম অনেক লম্বা হয়ে গেছে।" };
  } else {
    const d = input.details;
    if (!d.groom?.trim() || !d.bride?.trim() || !d.date?.trim()) return { ok: false, error: "বর, কনের নাম আর বিয়ের তারিখ লিখুন।" };
    if (!Number.isInteger(input.copies) || input.copies < 1 || input.copies > MAX_NIKAHNAMA_COPIES)
      return { ok: false, error: `১ থেকে ${MAX_NIKAHNAMA_COPIES}টি কপি বেছে নিন।` };
  }
  if (Object.values(input.details).some((v) => v.length > MAX_DETAIL_LENGTH)) return { ok: false, error: "কিছু তথ্য অনেক লম্বা হয়ে গেছে।" };

  try {
    const supabase = await createClient();
    // Not yet in the generated database types.
    const rpc = supabase.rpc.bind(supabase) as unknown as (
      fn: string,
      args: Record<string, unknown>
    ) => Promise<{ data: unknown; error: { message: string } | null }>;
    const { data, error } = await rpc("place_print_order", {
      p_kind: input.kind,
      p_design: input.design,
      p_names: names,
      p_details: input.details,
      p_copies: input.kind === "nikahnama" ? input.copies : null,
      p_instructions: input.instructions,
      p_name: input.name,
      p_phone: input.phone,
      p_email: input.email,
      p_address: input.address,
      p_zone: input.zone,
      p_payment: "cod",
    });
    if (error) return { ok: false, error: friendly(error.message) };
    const row = (Array.isArray(data) ? data[0] : data) as
      | { order_id: string; order_no: number | null; subtotal: number; shipping_fee: number; total: number }
      | undefined;
    if (!row) return { ok: false, error: FALLBACK };
    return {
      ok: true,
      id: row.order_id,
      number: row.order_no ? `MQ-${row.order_no}` : `MQ-${row.order_id.slice(0, 8).toUpperCase()}`,
      subtotal: Number(row.subtotal),
      shippingFee: Number(row.shipping_fee),
      total: Number(row.total),
    };
  } catch {
    return { ok: false, error: FALLBACK };
  }
}

const ERRORS: [string, string][] = [
  ["That design is no longer available", "এই ডিজাইনটি এখন পাওয়া যাচ্ছে না। আরেকটি ডিজাইন বেছে নিন।"],
  ["Add at least one name", "অন্তত একটি নাম লিখুন।"],
  ["Too many names", `এক অর্ডারে সর্বোচ্চ ${MAX_FRAME_NAMES}টি নাম দেওয়া যায়।`],
  ["A name is too long", "একটি নাম অনেক লম্বা হয়ে গেছে।"],
  ["Add the groom, bride and date", "বর, কনের নাম আর বিয়ের তারিখ লিখুন।"],
  ["Choose between 1 and 10 copies", `১ থেকে ${MAX_NIKAHNAMA_COPIES}টি কপি বেছে নিন।`],
  ["Name, phone and address are required", "আপনার নাম, ফোন নম্বর আর ঠিকানা দিন।"],
  ["Some details are too long", "কিছু তথ্য অনেক লম্বা হয়ে গেছে।"],
  ["Too many orders from this number", "এই নম্বর থেকে অনেকগুলো অর্ডার হয়েছে। অর্ডার করতে আমাদের ফোন দিন।"],
  ["That payment method isn't available", "ক্যাশ অন ডেলিভারি এখন চালু নেই। অর্ডার করতে আমাদের ফোন দিন।"],
  ["We don't deliver to that area", "এই এলাকায় এখন ডেলিভারি দিচ্ছি না।"],
  ["An item in your bag is no longer available", "এই ডিজাইনটি এখন পাওয়া যাচ্ছে না। আরেকটি ডিজাইন বেছে নিন।"],
];
const friendly = (m: string) => ERRORS.find(([k]) => m.includes(k))?.[1] ?? FALLBACK;
