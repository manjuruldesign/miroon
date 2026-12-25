import { Edit2, Image as ImageIcon, MessageText, Truck } from "@/lib/iconsax";
import type { PrintKind } from "@/lib/storefront/custom-frames-shared";

const STEPS: Record<PrintKind, { icon: typeof ImageIcon; title: string; body: string }[]> = {
  frame: [
    { icon: ImageIcon, title: "ডিজাইন বেছে নিন", body: "গ্যালারি থেকে পছন্দের ডিজাইন" },
    { icon: Edit2, title: "নামগুলো লিখুন", body: "একজন বা পুরো ক্লাস, একসাথে সব নাম" },
    { icon: MessageText, title: "প্রিভিউ দেখে নিন", body: "প্রিন্টের আগে WhatsApp-এ প্রিভিউ পাঠাই" },
    { icon: Truck, title: "ফ্রেমসহ ডেলিভারি", body: "সুন্দর বক্সে, সারা বাংলাদেশে" },
  ],
  nikahnama: [
    { icon: ImageIcon, title: "ডিজাইন বেছে নিন", body: "গ্যালারি থেকে পছন্দের ডিজাইন" },
    { icon: Edit2, title: "বর-কনের তথ্য দিন", body: "নাম, তারিখ, স্থান আর মোহরানা" },
    { icon: MessageText, title: "প্রিভিউ দেখে নিন", body: "প্রিন্টের আগে WhatsApp-এ প্রিভিউ পাঠাই" },
    { icon: Truck, title: "যত্নে ডেলিভারি", body: "সুন্দর প্যাকেটে, সারা বাংলাদেশে" },
  ],
};

/** The four steps of a made-to-order print, shown on the gallery page. */
export function PrintSteps({ kind }: { kind: PrintKind }) {
  return (
    <ol className="grid w-full grid-cols-2 gap-3 lg:grid-cols-4">
      {STEPS[kind].map((s, i) => {
        const IconC = s.icon;
        return (
          <li key={s.title} className="flex items-start gap-3 rounded-[20px] border border-[#e1e4ea] bg-white p-4">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#fdf1f4] text-[#89122e]">
              <IconC size={20} variant="Linear" />
            </span>
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="text-sm font-medium leading-5 text-[#181b25]">
                {i + 1}. {s.title}
              </span>
              <span className="text-xs leading-4 text-[#717784]">{s.body}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
