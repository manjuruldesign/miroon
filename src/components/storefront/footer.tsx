import { getStoreConfigCached } from "@/lib/settings/store";
import { telHref } from "@/lib/settings/types";
import { MiroonLogo } from "@/components/icons";
import Link from "next/link";
import { WHOLESALE_LIVE } from "@/lib/storefront/partners";
import { Call, Location, Sms } from "@/lib/iconsax";

/** Footer link targets for pages that exist; the rest stay as placeholders. */
const FOOTER_HREFS: Record<string, string> = {
  "সাধারণ জিজ্ঞাসা": "/faqs",
  "অর্ডার ট্র্যাক করুন": "/account/orders",
  "ডেলিভারি তথ্য": "/terms#delivery",
  "যোগাযোগ": "/contact",
  "আমাদের গল্প": "/our-story",
  "হোলসেল অর্ডার": "/partner-with-us/wholesale",
  "প্রাইভেসি পলিসি": "/privacy-policy",
  "রিটার্ন ও এক্সচেঞ্জ": "/returns-exchanges",
  "শর্তাবলি": "/terms",
};

// Journal and most partner pages are left out until there is content and demand for them.
const SHOP = "কেনাকাটা";
const LINK_COLUMNS = [
  {
    title: SHOP,
    links: [] as string[], // filled from Admin → Products → Categories
  },
  {
    title: "MIROON",
    // Wholesale link shows only while its page is live (see LIVE_PARTNER_KINDS).
    links: ["আমাদের গল্প", ...(WHOLESALE_LIVE ? ["হোলসেল অর্ডার"] : []), "প্রাইভেসি পলিসি", "রিটার্ন ও এক্সচেঞ্জ", "শর্তাবলি"],
  },
  {
    // Returns live under MIROON (রিটার্ন ও এক্সচেঞ্জ), so it is not repeated here.
    title: "গ্রাহক সেবা",
    links: ["সাধারণ জিজ্ঞাসা", "অর্ডার ট্র্যাক করুন", "ডেলিভারি তথ্য", "যোগাযোগ"],
  },
];

function SocialIcon({ path }: { path: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d={path} />
    </svg>
  );
}

const SOCIAL_ICONS = [
  { label: "Facebook", href: "#", path: "M13.5 21v-8h2.7l.4-3.3h-3.1V7.6c0-1 .3-1.6 1.7-1.6h1.5V3c-.3 0-1.4-.1-2.6-.1-2.6 0-4.4 1.6-4.4 4.5v2.3H7v3.3h2.7V21h3.8z" },
  { label: "Instagram", href: "#", path: "M12 2.2c2.7 0 3 0 4 .1 1 .1 1.7.2 2.3.5.6.2 1.1.6 1.6 1.1.5.5.8 1 1.1 1.6.2.6.4 1.3.5 2.3.1 1 .1 1.3.1 4s0 3-.1 4c-.1 1-.2 1.7-.5 2.3-.2.6-.6 1.1-1.1 1.6-.5.5-1 .8-1.6 1.1-.6.2-1.3.4-2.3.5-1 .1-1.3.1-4 .1s-3 0-4-.1c-1-.1-1.7-.2-2.3-.5a4.3 4.3 0 0 1-1.6-1.1 4.3 4.3 0 0 1-1.1-1.6c-.2-.6-.4-1.3-.5-2.3-.1-1-.1-1.3-.1-4s0-3 .1-4c.1-1 .2-1.7.5-2.3.2-.6.6-1.1 1.1-1.6.5-.5 1-.8 1.6-1.1.6-.2 1.3-.4 2.3-.5 1-.1 1.3-.1 4-.1zM12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0 8.2a3.2 3.2 0 1 1 0-6.4 3.2 3.2 0 0 1 0 6.4zm5.2-8.4a1.2 1.2 0 1 1-2.4 0 1.2 1.2 0 0 1 2.4 0z" },
  { label: "TikTok", href: "#", path: "M16.6 2h-3.2v13.6a2.7 2.7 0 1 1-2-2.6V9.6a6 6 0 1 0 5.2 5.9V8.4a7.6 7.6 0 0 0 4.4 1.4V6.6a4.4 4.4 0 0 1-4.4-4.4z" },
  { label: "YouTube", href: "#", path: "M21.6 7.4a2.8 2.8 0 0 0-2-2C17.9 5 12 5 12 5s-5.9 0-7.6.4a2.8 2.8 0 0 0-2 2A29 29 0 0 0 2 12a29 29 0 0 0 .4 4.6 2.8 2.8 0 0 0 2 2C6.1 19 12 19 12 19s5.9 0 7.6-.4a2.8 2.8 0 0 0 2-2A29 29 0 0 0 22 12a29 29 0 0 0-.4-4.6zM10 15V9l5.2 3L10 15z" },
];

export async function Footer() {
  const { business: b, menu } = await getStoreConfigCached();
  const columns = LINK_COLUMNS.map((c) =>
    c.title === SHOP ? { ...c, links: menu.map((m) => m.label) } : c
  ).filter((c) => c.links.length > 0);
  const hrefs: Record<string, string> = { ...FOOTER_HREFS, ...Object.fromEntries(menu.map((m) => [m.label, `/category/${m.slug}`])) };
  const place = [b.address, b.city, "Bangladesh"].filter(Boolean).join(", ");
  const socialHref: Record<string, string> = { Facebook: b.facebook, Instagram: b.instagram, TikTok: b.tiktok, YouTube: b.youtube };
  const muted = "text-white/70 transition-colors hover:text-white";
  return (
    <footer className="w-full bg-[#150106] px-5 md:px-10 lg:px-20">
      <div className="mx-auto w-full max-w-[1280px]">
        {/* Brand + link columns: brand on the left, three equal columns on the right, all top-aligned */}
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 pb-10 pt-12 md:grid-cols-3 md:pt-14 lg:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))] lg:gap-x-12 lg:pb-12 lg:pt-16">
          <div className="col-span-2 flex flex-col gap-6 md:col-span-3 lg:col-span-1">
            <Link href="/" aria-label="MIROON হোম" className="block w-fit">
              {/* Official logo, shown in white on the dark footer */}
              <MiroonLogo height={48} className="brightness-0 invert" />
            </Link>
            <p className="max-w-[280px] text-balance text-base leading-7 text-white/70">
              রুচি আর বিশ্বাসে গড়া, যত্নে বাছাই করা প্রতিটি সংগ্রহ।
            </p>
            <div className="mt-4 flex flex-col gap-3 text-base text-white/80">
              <a href={telHref(b.phone)} className="flex w-fit items-center gap-2.5 transition-colors hover:text-white">
                <Call size={18} variant="Linear" />
                {b.phone}
              </a>
              <a href={`mailto:${b.email}`} className="flex w-fit items-center gap-2.5 transition-colors hover:text-white">
                <Sms size={18} variant="Linear" />
                {b.email}
              </a>
              <span className="flex items-center gap-2.5">
                <Location size={18} variant="Linear" />
                {place}
              </span>
            </div>
          </div>

          {columns.map((column) => (
            <div key={column.title} className="flex flex-col gap-4">
              <p className="text-lg font-medium leading-7 text-white">{column.title}</p>
              <div className="flex flex-col gap-3">
                {column.links.map((link) => (
                  <Link key={link} href={hrefs[link] ?? "#"} className={`w-fit text-base ${muted}`}>
                    {link}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Copyright on the left (under the logo column), social icons on the right */}
        <div className="flex flex-col-reverse gap-5 border-t border-white/10 py-6 md:flex-row md:items-center md:justify-between">
          <p className="text-sm text-white/60">© ২০২৬ {b.name}। সব অধিকার সংরক্ষিত।</p>
          <div className="flex gap-2">
            {SOCIAL_ICONS.filter((icon) => (socialHref[icon.label] ?? icon.href)).map((icon) => (
              <a
                key={icon.label}
                href={socialHref[icon.label] || icon.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${icon.label}-এ MIROON (নতুন ট্যাবে খুলবে)`}
                className="flex size-10 items-center justify-center rounded-full border border-white/15 text-white/80 hover:border-white/40 hover:bg-white/10 hover:text-white"
              >
                <SocialIcon path={icon.path} />
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
