import Link from "next/link";
import { ArrowRight2, DocumentDownload, Headphone, Moon, Sms } from "@/lib/iconsax";
import { CONTACT } from "@/lib/storefront/contact";
import { LIVE_PARTNER_KINDS, PARTNER_PAGES, partnerHref, type PartnerPage } from "@/lib/storefront/partners";
import { ABOUT_IMAGES } from "@/lib/storefront/about";
import { Eyebrow, PageHero, btnPrimary, btnSecondary } from "../about/page-hero";
import { PARTNER_ICONS } from "./partner-icons";
import { PartnerForm } from "./partner-form";

const h2 =
  "font-display text-[28px] font-medium leading-9 tracking-[-0.1px] text-[#181b25] md:text-[32px] md:leading-10 lg:text-[36px] lg:leading-[44px]";

function SectionHead({ eyebrow, title, text }: { eyebrow: string; title: string; text?: string }) {
  return (
    <div className="flex flex-col items-start gap-3">
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 className={h2}>{title}</h2>
      {text && <p className="max-w-[680px] text-base leading-7 tracking-[-0.1px] text-[#525866] md:text-lg">{text}</p>}
    </div>
  );
}

function IconCircle({ icon, size = 44, bg = "bg-[#fdf1f4]" }: { icon: keyof typeof PARTNER_ICONS; size?: number; bg?: string }) {
  const Icon = PARTNER_ICONS[icon];
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full text-[#89122e] ${bg}`}
      style={{ width: size, height: size }}
    >
      <Icon size={Math.round(size / 2)} variant="Linear" />
    </span>
  );
}

export function PartnerView({ page, request }: { page: PartnerPage; request?: string }) {
  const others = PARTNER_PAGES.filter((p) => p.kind !== page.kind && LIVE_PARTNER_KINDS.includes(p.kind));
  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-14 px-5 pb-16 pt-6 md:gap-20 md:px-10 md:pb-20 lg:gap-24 lg:px-20 lg:pb-24">
      <PageHero
        crumbs={[{ label: "হোম", href: "/" }, { label: page.nav }]}
        title={page.title}
        description={page.description}
        image={ABOUT_IMAGES.contactHero}
        imageAlt="হাতে প্যাক করা MIROON পণ্য"
      >
        <div className="mt-2 flex flex-wrap gap-3">
          <a href="#apply" className={btnPrimary}>
            {page.primary}
            <ArrowRight2 data-motion="slide" size={20} variant="Linear" />
          </a>
          <a href={`#${page.secondary.anchor}`} className={btnSecondary}>
            {page.secondary.label}
          </a>
        </div>
      </PageHero>

      {/* Highlights */}
      <section
        aria-label="মূল বিষয়"
        className="grid w-full grid-cols-1 gap-px overflow-hidden rounded-[20px] border border-[#e1e4ea] bg-[#f2f5f8] sm:grid-cols-2 lg:grid-cols-4"
      >
        {page.highlights.map((h) => (
          <div key={h.title} className="flex items-center gap-[14px] bg-white p-5 md:p-6">
            <IconCircle icon={h.icon} />
            <span className="text-base font-medium leading-6 tracking-[-0.1px] text-[#181b25]">{h.title}</span>
          </div>
        ))}
      </section>

      {/* Card section */}
      {page.cards && (
        <section id={page.cards.id} className="flex w-full scroll-mt-28 flex-col gap-8 md:gap-10">
          <SectionHead eyebrow={page.cards.eyebrow} title={page.cards.title} />
          <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            {page.cards.items.map((c) => (
              <div key={c.title} className="flex flex-col items-start gap-[14px] rounded-[20px] bg-[#f5f7fa] p-6 md:p-7">
                <IconCircle icon={c.icon} size={48} bg="bg-white" />
                <h3 className="text-xl font-medium leading-[30px] tracking-[-0.1px] text-[#181b25]">{c.title}</h3>
                {c.text && <p className="text-base leading-6 tracking-[-0.1px] text-[#525866]">{c.text}</p>}
              </div>
            ))}
          </div>
          {page.cards.chips && (
            <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center">
              <span className="text-base font-medium leading-6 text-[#181b25]">{page.cards.chipsLabel}</span>
              <ul className="flex flex-wrap gap-2">
                {page.cards.chips.map((c) => (
                  <li key={c} className="rounded-full border border-[#e1e4ea] px-4 py-2 text-sm leading-5 text-[#181b25]">
                    {c}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* Pricing tiers */}
      {page.pricing && (
        <section id="pricing" className="flex w-full scroll-mt-28 flex-col gap-8 md:gap-10">
          <SectionHead eyebrow={page.pricing.eyebrow} title={page.pricing.title} text={page.pricing.text} />
          <div className="w-full overflow-hidden rounded-[20px] border border-[#e1e4ea]">
            <div className="hidden grid-cols-3 gap-6 bg-[#f5f7fa] px-7 py-3.5 text-xs font-medium uppercase leading-4 tracking-[0.04em] text-[#717784] md:grid">
              <span>অর্ডার মূল্য</span>
              <span>ছাড়</span>
              <span>পেমেন্টের শর্ত</span>
            </div>
            {page.pricing.rows.map((r, i) => (
              <div
                key={r.value}
                className={`grid grid-cols-1 gap-1 px-5 py-5 md:grid-cols-3 md:items-center md:gap-6 md:px-7 ${i > 0 ? "border-t border-[#f2f5f8]" : "md:border-t md:border-[#f2f5f8]"}`}
              >
                <span className="text-base font-medium leading-6 text-[#181b25]">{r.value}</span>
                <span className="text-lg font-medium leading-7 text-[#750d2e]">{r.discount}</span>
                <span className="text-base leading-6 text-[#525866]">{r.terms}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Media kit */}
      {page.mediaKit && (
        <section id="media-kit" className="flex w-full scroll-mt-28 flex-col gap-8 md:gap-10">
          <SectionHead eyebrow={page.mediaKit.eyebrow} title={page.mediaKit.title} text={page.mediaKit.text} />
          <div className="grid w-full grid-cols-1 gap-4 md:grid-cols-2 lg:gap-6">
            {page.mediaKit.items.map((m) => (
              <div key={m.title} className="flex items-center gap-4 rounded-2xl border border-[#e1e4ea] p-5">
                <IconCircle icon={m.icon} size={48} />
                <div className="flex min-w-0 flex-1 flex-col gap-0.5 tracking-[-0.1px]">
                  <h3 className="text-lg font-medium leading-7 text-[#181b25]">{m.title}</h3>
                  <p className="text-sm leading-5 text-[#717784]">{m.meta}</p>
                </div>
                {m.href ? (
                  <a href={m.href} download className={`${btnSecondary} shrink-0 !px-4 !py-2 text-sm`}>
                    <DocumentDownload size={18} variant="Linear" />
                    Download
                  </a>
                ) : (
                  <a
                    href={`?request=${encodeURIComponent(m.title)}#apply`}
                    className={`${btnSecondary} shrink-0 !px-4 !py-2 text-sm`}
                    title="Sent by email on request"
                  >
                    Request
                  </a>
                )}
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-3">
            <span className="text-base font-medium leading-6 text-[#181b25]">Topics we can speak about:</span>
            <ul className="flex flex-wrap gap-2">
              {page.mediaKit.topics.map((t) => (
                <li key={t} className="rounded-full bg-[#fdf1f4] px-4 py-2 text-sm leading-5 text-[#750d2e]">
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* How it works */}
      {page.steps && (
        <section
          id="how-it-works"
          className="flex w-full scroll-mt-28 flex-col gap-8 rounded-[20px] bg-[#fdf1f4] p-6 md:gap-10 md:rounded-[24px] md:p-10 lg:p-14"
        >
          <SectionHead eyebrow="যেভাবে কাজ করে" title={page.steps.title} />
          <ol className="grid w-full grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            {page.steps.items.map((s, i) => {
              const Icon = PARTNER_ICONS[s.icon];
              const last = i === page.steps!.items.length - 1;
              return (
                <li key={s.title} className="flex flex-col items-start gap-[14px]">
                  <div className="flex w-full items-center gap-3">
                    <span className="flex size-[52px] shrink-0 items-center justify-center rounded-full bg-[var(--color-brand-background,#89122e)] text-white">
                      <Icon size={24} variant="Linear" />
                    </span>
                    {!last && <span aria-hidden className="hidden h-px flex-1 bg-[#f2a39e] lg:block" />}
                  </div>
                  <span className="text-sm font-medium leading-5 tracking-[-0.1px] text-[#750d2e]">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 className="text-xl font-medium leading-[30px] tracking-[-0.1px] text-[#181b25]">{s.title}</h3>
                  <p className="max-w-[240px] text-base leading-6 tracking-[-0.1px] text-[#525866]">{s.text}</p>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {/* Form section */}
      <section className="flex w-full flex-col gap-6 lg:flex-row lg:items-start lg:gap-8">
        <aside className="flex w-full shrink-0 flex-col gap-4 lg:sticky lg:top-28 lg:w-[400px]">
          <div className="flex flex-col gap-4 rounded-[20px] bg-[linear-gradient(135deg,#210517_0%,#33081c_100%)] p-6 text-white md:rounded-[24px] md:p-7">
            <Moon size={24} variant="Linear" className="text-[#f5c26b]" />
            <h2 className="text-xl font-medium leading-[30px] tracking-[-0.1px]">{page.side.title}</h2>
            <p className="text-base leading-6 text-white/90">{page.side.text}</p>
            <a href={CONTACT.phoneHref} className="flex items-center gap-3 text-base leading-6 hover:underline">
              <Headphone size={20} variant="Linear" className="text-[#f5c26b]" />
              {CONTACT.phoneDisplay}
            </a>
            <a href={CONTACT.emailHref} className="flex items-center gap-3 text-base leading-6 hover:underline">
              <Sms size={20} variant="Linear" className="text-[#f5c26b]" />
              {CONTACT.email}
            </a>
          </div>
          <div className="flex flex-col rounded-[20px] border border-[#e1e4ea] px-6 pb-2 pt-5 md:rounded-[24px]">
            <h2 className="text-lg font-medium leading-7 tracking-[-0.1px] text-[#181b25]">সাধারণ প্রশ্ন</h2>
            <dl>
              {page.faqs.map((f, i) => (
                <div key={f.q} className={`flex flex-col gap-1 py-4 ${i < page.faqs.length - 1 ? "border-b border-[#f2f5f8]" : ""}`}>
                  <dt className="text-base font-medium leading-6 tracking-[-0.1px] text-[#181b25]">{f.q}</dt>
                  <dd className="text-sm leading-5 text-[#525866]">{f.a}</dd>
                </div>
              ))}
            </dl>
          </div>
        </aside>
        <PartnerForm key={request ?? "form"} kind={page.kind} request={request} />
      </section>

      {/* Other ways to partner */}
      <nav aria-label="Other ways to partner" className="flex w-full flex-col gap-5">
        <h2 className="text-xl font-medium leading-[30px] tracking-[-0.1px] text-[#181b25]">আমাদের সাথে কাজের অন্য উপায়</h2>
        <ul className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {others.map((o) => (
            <li key={o.kind}>
              <Link
                href={partnerHref(o.kind)}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[#e1e4ea] px-5 py-4 text-base font-medium leading-6 text-[#181b25] transition-colors hover:border-[#89122e] hover:text-[#750d2e]"
              >
                {o.nav}
                <ArrowRight2 data-motion="slide" size={18} variant="Linear" />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
