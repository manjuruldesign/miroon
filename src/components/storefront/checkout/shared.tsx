import Link from "next/link";
import type { ReactNode } from "react";
import { Location } from "@/lib/iconsax";
import type { Icon } from "iconsax-react";

/** Figma "Promo Banner" used on Cart (4440:11829) and Checkout (4482:137850). */
export function FlowBanner({ title, subtitle, chips }: { title: string; subtitle: string; chips: { icon: Icon; label: string }[] }) {
  return (
    <section className="relative flex w-full flex-col justify-center overflow-hidden rounded-3xl bg-[linear-gradient(90deg,#210517_0%,#33081c_100%)] px-5 py-7 sm:px-8 md:px-12 md:py-10">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-0 right-0 hidden w-[760px] bg-[radial-gradient(60%_90%_at_72%_55%,rgba(207,161,51,0.28)_0%,rgba(137,18,46,0.18)_38%,rgba(33,5,23,0)_70%)] md:block"
      />
      <div className="relative flex flex-col gap-2 tracking-[-0.1px]">
        <h1 className="text-2xl font-medium leading-8 text-white md:text-[30px] md:leading-[38px]">{title}</h1>
        <p className="text-sm leading-5 text-[#cacfd8] md:text-base md:leading-6">{subtitle}</p>
        <ul className="flex flex-wrap gap-2 pt-2">
          {chips.map(({ icon: IconC, label }) => (
            <li
              key={label}
              className="flex items-center gap-1.5 whitespace-nowrap rounded-full border border-white/[0.18] bg-white/[0.08] py-[5px] pl-2.5 pr-3 text-xs font-medium leading-4 text-white"
            >
              <IconC size={14} variant="Linear" color="currentColor" />
              {label}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const STEPS = ["কার্ট", "ডেলিভারি ও পেমেন্ট", "কনফার্মেশন"] as const;

/** Figma "Stepper" (4455:22679 / 4392:14033). `current` is 1-based. */
export function Stepper({ current }: { current: 1 | 2 | 3 }) {
  return (
    <ol aria-label="Checkout steps" className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm font-medium leading-5 tracking-[-0.1px]">
      {STEPS.map((label, i) => {
        const n = i + 1;
        const done = n < current;
        const active = n === current;
        return (
          <li key={label} className="flex items-center gap-3" aria-current={active ? "step" : undefined}>
            {i > 0 && <span aria-hidden className="hidden h-px w-6 bg-[#cacfd8] sm:block md:w-12" />}
            <span className="flex items-center gap-2">
              <span
                className={`flex size-6 shrink-0 items-center justify-center rounded-full text-xs ${
                  done ? "bg-[#89122e] text-white" : active ? "bg-[#89122e] text-white" : "border border-[#cacfd8] text-[#717784]"
                }`}
              >
                {done ? (
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
                    <path d="M3 7.2 5.8 10 11 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                ) : (
                  n
                )}
              </span>
              {done && n === 1 ? (
                <Link href="/cart" className="text-[#181b25] hover:underline">
                  {label}
                </Link>
              ) : (
                <span className={active || done ? "text-[#181b25]" : "text-[#717784]"}>{label}</span>
              )}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** Figma "Order summary" shell: grey frame, "Delivering to" row, white card, footnotes. */
export function SummaryShell({
  deliveringTo,
  onChange,
  changeHref,
  children,
  footnotes,
}: {
  deliveringTo: string;
  onChange?: () => void;
  changeHref?: string;
  children: ReactNode;
  footnotes: ReactNode;
}) {
  const changeCls = "shrink-0 text-sm font-medium leading-5 tracking-[-0.1px] text-[#181b25] underline underline-offset-2";
  return (
    <aside className="flex w-full flex-col gap-2 rounded-3xl bg-[#f2f5f8] p-2 lg:sticky lg:top-24 lg:w-[400px] lg:shrink-0 xl:w-[460px]">
      <div className="flex items-center gap-3 px-3 py-3 sm:px-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white">
          <Location size={20} variant="Linear" color="#89122e" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5 tracking-[-0.1px]">
          <p className="text-base font-medium leading-6 text-[#181b25]">ডেলিভারি ঠিকানা</p>
          <p className="truncate text-sm leading-5 text-[#525866]">{deliveringTo}</p>
        </div>
        {changeHref ? (
          <a href={changeHref} className={changeCls}>
            বদলান
          </a>
        ) : onChange ? (
          <button type="button" onClick={onChange} className={changeCls}>
            বদলান
          </button>
        ) : null}
      </div>
      <div className="flex flex-col gap-5 rounded-[20px] bg-white p-5 sm:p-6">{children}</div>
      <div className="flex flex-col gap-2.5 px-3 pb-3 pt-2 sm:px-4">{footnotes}</div>
    </aside>
  );
}

export function SummaryLine({ label, value, tone = "default", size = "sm" }: { label: string; value: string; tone?: "default" | "success"; size?: "sm" | "md" }) {
  return (
    <div className={`flex items-start justify-between gap-4 tracking-[-0.1px] ${size === "md" ? "text-base leading-6" : "text-sm leading-5"}`}>
      <dt className="text-[#525866]">{label}</dt>
      <dd className={`whitespace-nowrap font-medium ${tone === "success" ? "text-[#1d4b03]" : "text-[#d54033]"}`}>{value}</dd>
    </div>
  );
}
