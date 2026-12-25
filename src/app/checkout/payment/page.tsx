import Link from "next/link";
import type { Metadata } from "next";
import { Navbar } from "@/components/storefront/navbar";
import { Footer } from "@/components/storefront/footer";
import { getCategoriesCached } from "@/lib/storefront/cached";
import { createClient } from "@/lib/supabase/server";
import { CloseCircle, InfoCircle, TickCircle } from "@/lib/iconsax";
import { formatBDT } from "@/lib/storefront/account";

export const metadata: Metadata = { title: "পেমেন্ট | MIROON", robots: { index: false } };
export const dynamic = "force-dynamic";

type View = { tone: "ok" | "warn" | "bad"; title: string; body: string; retry: boolean };

const VIEWS: Record<string, View> = {
  paid: { tone: "ok", title: "পেমেন্ট পেয়েছি", body: "ধন্যবাদ। আপনার অর্ডারের পেমেন্ট হয়েছে, আমরা প্যাকিং শুরু করছি।", retry: false },
  risk_review: { tone: "warn", title: "পেমেন্ট পেয়েছি, যাচাই চলছে", body: "SSLCommerz পেমেন্টটি আরেকবার যাচাই করতে বলেছে। শিগগিরই অর্ডার কনফার্ম করব; আপনার কিছু করতে হবে না।", retry: false },
  amount_mismatch: { tone: "warn", title: "পেমেন্ট পেয়েছি, যাচাই চলছে", body: "পেমেন্টের অঙ্ক অর্ডারের সাথে মেলেনি। আমরা ফোন করে ঠিক করে দেব।", retry: false },
  failed: { tone: "bad", title: "পেমেন্ট হয়নি", body: "আপনার ব্যাংক পেমেন্টটি গ্রহণ করেনি। কোনো টাকা কাটা হয়নি। আবার চেষ্টা করুন বা অন্য পদ্ধতি বেছে নিন।", retry: true },
  cancelled: { tone: "bad", title: "পেমেন্ট বাতিল", body: "আপনি পেমেন্ট বাতিল করেছেন, কোনো টাকা কাটা হয়নি। অর্ডার সেভ আছে; সুবিধামতো পেমেন্ট করুন।", retry: true },
  expired: { tone: "bad", title: "পেমেন্টের সময় শেষ", body: "পেমেন্ট শেষ হওয়ার আগেই পেজের মেয়াদ শেষ হয়েছে। কোনো টাকা কাটা হয়নি।", retry: true },
  unattempted: { tone: "bad", title: "পেমেন্ট শুরু হয়নি", body: "পেমেন্ট পেজে কোনো পদ্ধতি বাছাই করা হয়নি। অর্ডার সেভ আছে।", retry: true },
  rejected: { tone: "bad", title: "পেমেন্ট গ্রহণ করা যায়নি", body: "এই পেমেন্ট গ্রহণ করা যায়নি। অর্ডারের ব্যাপারে আমরা যোগাযোগ করব।", retry: false },
};
const WAITING: View = { tone: "warn", title: "পেমেন্ট কনফার্ম হচ্ছে", body: "SSLCommerz-এর কনফার্মেশনের অপেক্ষায় আছি। পেজ রিফ্রেশ করলে আপডেট হবে; আমার অর্ডারেও দেখতে পাবেন।", retry: false };

export default async function PaymentResultPage({ searchParams }: { searchParams: Promise<{ ref?: string; result?: string }> }) {
  const { ref, result } = await searchParams;
  const [categories, supabase] = await Promise.all([getCategoriesCached(), createClient()]);
  const { data: p } = ref
    ? await supabase.from("payment_transactions").select("status, amount, order_id, orders(order_no)").eq("tran_id", ref.slice(0, 60)).maybeSingle()
    : { data: null };
  const o = p?.orders as { order_no: number } | { order_no: number }[] | null | undefined;
  const orderNo = (Array.isArray(o) ? o[0] : o)?.order_no;
  const view = p ? (VIEWS[p.status] ?? WAITING) : result === "success" ? WAITING : result === "cancel" ? VIEWS.cancelled : result === "fail" ? VIEWS.failed : WAITING;
  const Icon = view.tone === "ok" ? TickCircle : view.tone === "bad" ? CloseCircle : InfoCircle;
  const iconTone = view.tone === "ok" ? "text-[#1fa565] bg-[#e7f7ef]" : view.tone === "bad" ? "text-[#d54033] bg-[#fdecea]" : "text-[#b46a00] bg-[#fff4e0]";

  return (
    <>
      <Navbar categories={categories} />
      <main className="flex w-full flex-1 justify-center px-4 py-16 sm:px-5 md:px-10">
        <section className="flex w-full max-w-[520px] flex-col items-center gap-5 rounded-3xl bg-white p-8 text-center shadow-[0_2px_12px_rgba(24,27,37,0.06)]">
          <span className={`flex size-14 items-center justify-center rounded-full ${iconTone}`}>
            <Icon size={28} variant="Bold" color="currentColor" />
          </span>
          <div className="flex flex-col gap-2">
            <h1 className="text-2xl font-medium leading-8 text-[#181b25]">{view.title}</h1>
            <p className="text-base leading-6 text-[#525866]">{view.body}</p>
          </div>
          {p ? (
            <p className="text-sm text-[#717784]">
              {orderNo ? `Order MQ-${orderNo} · ` : ""}
              {formatBDT(Number(p.amount))}
            </p>
          ) : null}
          <div className="flex w-full flex-col gap-3 sm:flex-row">
            {view.retry && p ? (
              <Link href={`/checkout/pay?order=${p.order_id}`} className="flex h-12 flex-1 items-center justify-center rounded-full bg-[#89122e] px-5 text-base font-medium text-white hover:bg-[#750d2e]">
                আবার চেষ্টা করুন
              </Link>
            ) : null}
            <Link href="/account/orders" className="flex h-12 flex-1 items-center justify-center rounded-full border border-[#e1e4ea] px-5 text-base font-medium text-[#181b25] hover:bg-[#f5f7fa]">
              আমার অর্ডার
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
