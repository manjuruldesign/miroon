import Link from "next/link";
import { Call, MessageText, Sms } from "@/lib/iconsax";
import { PageHeader } from "@/components/storefront/account/ui";

const FAQ = [
  { q: "অর্ডার কবে পৌঁছাবে?", a: "সারা বাংলাদেশে ২–৪ দিনে। পাঠানোর আগে ফোন করে কনফার্ম করি।" },
  { q: "পণ্য হাতে পেয়ে টাকা দেওয়া যায়?", a: "হ্যাঁ, সারা বাংলাদেশে ক্যাশ অন ডেলিভারি আছে। বিকাশেও পেমেন্ট করা যায়।" },
  { q: "রিটার্ন কীভাবে করব?", a: "ডেলিভারির ৭ দিনের মধ্যে জানান। না খোলা বা না পরা পণ্য ফেরত বা এক্সচেঞ্জ করা যায়।" },
];

export default function HelpPage() {
  return (
    <>
      <PageHeader title="সাহায্য" subtitle="সকাল ১০টা থেকে রাত ৮টা, সাধারণত এক ঘণ্টার মধ্যে উত্তর।" />
      <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { icon: Call, title: "কল করুন", body: "+880 1700-000000", href: "tel:+8801700000000" },
          { icon: Sms, title: "ইমেইল", body: "hello@miroon.example.com", href: "mailto:hello@miroon.example.com" },
          { icon: MessageText, title: "WhatsApp", body: "আমাদের পাওয়ার সবচেয়ে দ্রুত উপায়", href: "https://wa.me/8801700000000" },
          { icon: Sms, title: "মেসেজ পাঠান", body: "যোগাযোগ ফর্ম, ২৪ ঘণ্টার মধ্যে উত্তর", href: "/contact" },
        ].map((c) => {
          const IconC = c.icon;
          const inner = (
            <>
              <span className="flex size-10 items-center justify-center rounded-full bg-[#fdf1f4] text-[#89122e]">
                <IconC size={20} variant="Linear" />
              </span>
              <span className="text-base font-medium text-[#181b25]">{c.title}</span>
              <span className="text-sm text-[#525866]">{c.body}</span>
            </>
          );
          return c.href ? (
            <a key={c.title} href={c.href} {...(c.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="flex flex-col gap-2 rounded-[20px] border border-[#e1e4ea] p-6 transition-colors hover:border-[#f2a39e]">
              {inner}
            </a>
          ) : (
            <div key={c.title} className="flex flex-col gap-2 rounded-[20px] border border-[#e1e4ea] p-6">
              {inner}
            </div>
          );
        })}
      </div>
      <section className="flex w-full flex-col rounded-[20px] border border-[#e1e4ea] px-6 pb-2 pt-6">
        <h2 className="pb-2 text-lg font-medium text-[#181b25]">সাধারণ প্রশ্ন</h2>
        {FAQ.map((f, i) => (
          <details key={f.q} className={`group py-4 ${i ? "border-t border-[#f2f5f8]" : ""}`}>
            <summary className="flex cursor-pointer list-none items-center justify-between text-base font-medium text-[#181b25]">
              {f.q}
              <span className="text-xl text-[#717784] transition-transform group-open:rotate-45">+</span>
            </summary>
            <p className="pt-2 text-sm leading-5 text-[#525866]">{f.a}</p>
          </details>
        ))}
      </section>
      <p className="text-sm text-[#525866]">
        অর্ডার খুঁজছেন? <Link href="/account/orders" className="font-medium text-[#750d2e] hover:underline">আমার অর্ডারে যান</Link>
        {" · "}More answers in our <Link href="/faqs" className="font-medium text-[#750d2e] hover:underline">FAQs</Link>
      </p>
    </>
  );
}
