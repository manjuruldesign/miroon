import Link from "next/link";
import type { ReactNode } from "react";

type Props = {
  href: string;
  label: string;
  icon: ReactNode;
  count?: number;
  /** Show the badge even at 0 (first-time visitor state in Figma 4470:133743). */
  showZero?: boolean;
};

/**
 * Figma "Fovourite" / "Cart" (4414:14196, 4414:14201):
 * 40×40 pill (#f9f9f9) → 20×20 icon container → 12×12 badge pinned
 * 4px outside the icon's top-right corner, 7px semibold white count.
 */
export function NavIconButton({ href, label, icon, count, showZero }: Props) {
  const show = typeof count === "number" && (count > 0 || Boolean(showZero));
  const text = show && count! > 9 ? "9+" : String(count ?? "");
  return (
    <Link
      href={href}
      aria-label={show && count ? `${label} (${count})` : label}
      className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[var(--color-greyscale-10,#f9f9f9)] text-[var(--color-greyscale-900,#0c0a20)] transition-colors hover:bg-[#f2f2f3]"
    >
      <span className="relative flex size-5 items-center justify-center">
        {icon}
        {show && (
          <span
            aria-hidden
            className={`absolute -right-1 -top-1 flex h-3 items-center justify-center rounded-full bg-[var(--color-primary-400,#b84050)] text-[7px] font-semibold leading-none text-white ${
              text.length > 1 ? "min-w-3 px-[2px]" : "w-3"
            }`}
          >
            {text}
          </span>
        )}
      </span>
    </Link>
  );
}
