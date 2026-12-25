"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { bdt } from "@/components/storefront/product/shared";
import { openCartPreview, saveGiftLine, useBag } from "@/components/storefront/bag-store";
import { Add, Image as ImageIcon, MessageText, Minus, Money } from "@/lib/iconsax";
import type { CartLine } from "@/lib/storefront/bag";
import {
  MAX_GIFT_INSTRUCTIONS,
  MAX_GIFT_NAMES,
  MAX_GIFT_NAME_LENGTH,
  MAX_GIFT_QTY,
  MAX_GIFT_TEXT,
  fieldLimit,
  parseGiftNames,
  renderTemplate,
  type GiftItem,
  type GiftLine,
  type PreviewPart,
} from "@/lib/gifts/shared";

const CARD = "rounded-[24px] border border-[#e1e4ea] bg-white p-5 sm:p-6";
const OWN_WORDS = "own";

function Section({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section aria-label={title} className={`flex flex-col gap-4 ${CARD}`}>
      <div className="flex items-center gap-3">
        <span className="flex size-7 items-center justify-center rounded-full bg-[#fdf1f4] text-sm font-medium text-[#750d2e]">{n}</span>
        <h2 className="text-lg font-medium leading-7 tracking-[-0.1px] text-[#181b25]">{title}</h2>
      </div>
      {children}
    </section>
  );
}

const pick = (on: boolean) => (on ? "border-[#89122e] bg-[#fdf1f4] ring-1 ring-inset ring-[#89122e]" : "border-[#e1e4ea] bg-white hover:border-[#89122e]");

/**
 * Gift item, then design, then what to print. `lineId` reopens a gift already in the cart;
 * the cart lives in the browser, so the form is rebuilt once that line is known.
 */
export function GiftBuilder(props: { items: GiftItem[]; itemSlug?: string; designSlug?: string; lineId?: string }) {
  const { cart } = useBag();
  const line = props.lineId ? cart.find((l) => l.gift?.id === props.lineId) : undefined;
  return <Builder key={line?.gift?.id ?? "new"} {...props} line={line} />;
}

function Builder({ items, itemSlug, designSlug, line }: { items: GiftItem[]; itemSlug?: string; designSlug?: string; line?: CartLine }) {
  const router = useRouter();
  const saved = line?.gift;
  const startItem = items.find((i) => i.slug === (saved?.itemSlug ?? itemSlug)) ?? (items.length === 1 ? items[0] : undefined);
  const [itemId, setItemId] = useState(startItem?.id ?? "");
  const [designId, setDesignId] = useState(startItem?.designs.find((d) => d.slug === (line?.slug ?? designSlug))?.id ?? "");
  const [optionPick, setOption] = useState(line?.variant ?? "");
  const [wordsPick, setWords] = useState(saved ? (saved.templateId ?? OWN_WORDS) : "");
  // Answers are kept per template, so trying another one never loses what was typed.
  const [answers, setAnswers] = useState<Record<string, Record<string, string>>>(saved?.templateId ? { [saved.templateId]: saved.answers } : {});
  const [text, setText] = useState(saved?.text ?? "");
  const [instructions, setInstructions] = useState(saved?.instructions ?? "");
  const [qtyPick, setQty] = useState(line && !saved?.qtyFromNames ? line.qty : 1);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const item = items.find((i) => i.id === itemId);
  const design = item?.designs.find((d) => d.id === designId);
  const option = design?.options.find((o) => o.label === optionPick) ?? design?.options[0];
  const templates = item && design ? item.templates.filter((t) => !t.designId || t.designId === design.id) : [];
  const ownAllowed = Boolean(item?.allowCustomText);
  const own = ownAllowed && (wordsPick === OWN_WORDS || templates.length === 0);
  const template = own ? undefined : (templates.find((t) => t.id === wordsPick) ?? templates[0]);
  const values = template ? (answers[template.id] ?? {}) : {};
  const namesField = template?.fields.find((f) => f.type === "names");
  const names = namesField ? parseGiftNames(values[namesField.key] ?? "") : [];
  const fromNames = Boolean(namesField && (namesField.required || names.length > 0));
  const qty = fromNames ? names.length : qtyPick;
  const total = option ? option.price * qty : 0;
  const preview: PreviewPart[][] = template ? renderTemplate(template.body, template.fields, values) : text.split("\n").map((t) => [{ text: t }]);

  const clear = (key: string) => setErrors((e) => (e[key] ? { ...e, [key]: "" } : e));

  function check() {
    const next: Record<string, string> = {};
    if (!item) next.item = "কোন গিফট বানাবেন তা বেছে নিন";
    else if (!design) next.design = "একটি ডিজাইন বেছে নিন";
    else if (own) {
      if (!text.trim()) next.text = "কী লেখা থাকবে তা লিখুন";
    } else if (template) {
      for (const f of template.fields) {
        const v = (values[f.key] ?? "").trim();
        if (f.required && !v) next[f.key] = f.type === "names" ? "অন্তত একটি নাম লিখুন" : `${f.label} লিখুন`;
        else if (f.type === "names" && names.length > MAX_GIFT_NAMES) next[f.key] = `এক অর্ডারে সর্বোচ্চ ${MAX_GIFT_NAMES}টি নাম দেওয়া যায়`;
        else if (f.type === "names" && names.some((n) => n.length > MAX_GIFT_NAME_LENGTH))
          next[f.key] = `প্রতিটি নাম ${MAX_GIFT_NAME_LENGTH} অক্ষরের মধ্যে রাখুন`;
      }
    }
    setErrors(next);
    const first = Object.keys(next)[0];
    if (!first) return true;
    const el = document.getElementById(`gift-${first}`);
    el?.scrollIntoView({ block: "center", behavior: "smooth" });
    el?.focus({ preventScroll: true });
    return false;
  }

  function save(then: "checkout" | "stay" | "cart") {
    if (!check() || !item || !design || !option) return;
    // Only this template's own fields travel with the order.
    const filled = Object.fromEntries((template?.fields ?? []).map((f) => [f.key, (values[f.key] ?? "").trim()] as const).filter(([, v]) => v));
    const summary = own ? text.trim().replace(/\s+/g, " ") : (template?.fields ?? []).map((f) => filled[f.key]).filter(Boolean).join(", ").replace(/\s*\n\s*/g, ", ");
    const gift: GiftLine = {
      id: saved?.id ?? crypto.randomUUID(),
      itemSlug: item.slug,
      itemName: item.name,
      templateId: template?.id ?? null,
      templateName: template?.name ?? null,
      answers: filled,
      text: own ? text.trim() : "",
      instructions: instructions.trim(),
      preview: summary.length > 90 ? `${summary.slice(0, 90)}…` : summary,
      qtyFromNames: fromNames,
    };
    saveGiftLine({ slug: design.slug, name: design.name, variant: option.label, price: option.price, compareAt: design.compareAt, image: design.image, qty, gift });
    if (then === "checkout") router.push("/checkout");
    else if (then === "cart") router.push("/cart");
    else {
      // The same design is often ordered again with other words, so only the words are cleared.
      setAnswers({});
      setText("");
      setInstructions("");
      setQty(1);
      openCartPreview();
    }
  }

  return (
    <div className="grid w-full grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-8">
      <div className="flex min-w-0 flex-col gap-4">
        <Section n={1} title="গিফট বেছে নিন">
          <Select
            id="gift-item"
            label="কোন গিফট বানাবেন?"
            placeholder="তালিকা থেকে বেছে নিন"
            options={items.map((i) => ({ value: i.id, label: i.name }))}
            value={itemId}
            error={errors.item || undefined}
            hint={item?.description ?? undefined}
            onChange={(e) => {
              setItemId(e.target.value);
              setDesignId("");
              setOption("");
              setWords("");
              setErrors({});
            }}
          />
        </Section>

        <Section n={2} title="ডিজাইন বেছে নিন">
          {!item ? (
            <p className="text-sm leading-5 text-[#717784]">আগে গিফট বেছে নিন, তারপর ডিজাইনগুলো এখানে দেখাবে।</p>
          ) : (
            <div id="gift-design" tabIndex={-1} role="radiogroup" aria-label="ডিজাইন" className="grid grid-cols-2 gap-3 outline-none sm:grid-cols-3">
              {item.designs.map((d) => (
                <label
                  key={d.id}
                  className={`flex cursor-pointer flex-col gap-2 rounded-[20px] border p-2 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#89122e] ${pick(d.id === designId)}`}
                >
                  <input
                    type="radio"
                    name="gift-design"
                    value={d.id}
                    checked={d.id === designId}
                    onChange={() => {
                      setDesignId(d.id);
                      setOption("");
                      clear("design");
                    }}
                    className="sr-only"
                  />
                  <span className="relative aspect-[4/5] w-full overflow-hidden rounded-[14px] bg-[#f9f9f9]">
                    {d.image ? (
                      <Image src={d.image} alt="" fill sizes="(min-width: 1024px) 220px, (min-width: 640px) 30vw, 45vw" className="object-cover" />
                    ) : (
                      <span className="absolute inset-0 flex items-center justify-center text-[#cacfd8]">
                        <ImageIcon size={40} variant="Linear" />
                      </span>
                    )}
                  </span>
                  <span className="flex flex-col px-1 pb-1">
                    <span className="line-clamp-2 text-sm font-medium leading-5 text-[#181b25]">{d.name}</span>
                    <span className="flex flex-wrap items-baseline gap-x-2">
                      <span className="text-base font-medium leading-6 text-[#d54033]">
                        {bdt(d.options[0].price)}
                        {d.options.length > 1 && d.options[d.options.length - 1].price > d.options[0].price ? " থেকে" : ""}
                      </span>
                      {d.compareAt != null && d.compareAt > d.options[0].price && <s className="text-xs text-[#99a0ae]">{bdt(d.compareAt)}</s>}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          )}
          {errors.design && (
            <p role="alert" className="text-sm leading-5 text-[#d02533]">
              {errors.design}
            </p>
          )}
          {design && design.options.length > 1 && (
            <div role="radiogroup" aria-label="সাইজ বা ধরন" className="flex flex-wrap gap-2">
              {design.options.map((o) => (
                <button
                  key={o.label}
                  type="button"
                  role="radio"
                  aria-checked={o === option}
                  onClick={() => setOption(o.label)}
                  className={`flex h-12 items-center gap-2 rounded-full border px-5 text-sm font-medium text-[#181b25] transition-colors ${pick(o === option)}`}
                >
                  {o.label}
                  <span className="text-[#717784]">{bdt(o.price)}</span>
                </button>
              ))}
            </div>
          )}
        </Section>

        <Section n={3} title="কী লেখা থাকবে">
          {!design ? (
            <p className="text-sm leading-5 text-[#717784]">ডিজাইন বেছে নিলে এখানে টেমপ্লেট আর লেখার ঘর আসবে।</p>
          ) : (
            <>
              {ownAllowed && templates.length > 0 && (
                <div role="radiogroup" aria-label="লেখার ধরন" className="grid grid-cols-2 gap-1 rounded-full bg-[#f9f9f9] p-1">
                  {[
                    { label: "টেমপ্লেট নিন", on: !own, go: () => setWords("") },
                    { label: "নিজের লেখা দিন", on: own, go: () => setWords(OWN_WORDS) },
                  ].map((t) => (
                    <button
                      key={t.label}
                      type="button"
                      role="radio"
                      aria-checked={t.on}
                      onClick={() => {
                        if (!t.on) t.go();
                        setErrors({});
                      }}
                      className={`h-12 rounded-full px-3 text-sm font-medium transition-colors ${t.on ? "bg-[#89122e] text-white" : "text-[#525866] hover:text-[#181b25]"}`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              )}

              {template && templates.length > 1 && (
                <Select
                  id="gift-template"
                  label="টেমপ্লেট"
                  options={templates.map((t) => ({ value: t.id, label: t.name }))}
                  value={template.id}
                  onChange={(e) => {
                    setWords(e.target.value);
                    setErrors({});
                  }}
                />
              )}

              {template && template.fields.length > 0 && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {template.fields.map((f) => {
                    const label = f.required ? f.label : `${f.label} (ঐচ্ছিক)`;
                    const shared = {
                      id: `gift-${f.key}`,
                      value: values[f.key] ?? "",
                      placeholder: f.placeholder,
                      error: errors[f.key] || undefined,
                    };
                    const change = (v: string) => {
                      setAnswers((a) => ({ ...a, [template.id]: { ...a[template.id], [f.key]: v } }));
                      clear(f.key);
                    };
                    if (f.type === "text")
                      return <Input key={f.key} {...shared} label={label} maxLength={fieldLimit("text")} onChange={(e) => change(e.target.value)} />;
                    return (
                      <Textarea
                        key={f.key}
                        {...shared}
                        containerClassName="sm:col-span-2"
                        label={label}
                        rows={f.type === "names" ? 5 : 3}
                        maxLength={f.type === "long" ? fieldLimit("long") : undefined}
                        hint={f.type === "names" ? `প্রতি লাইনে একটি নাম। যতগুলো নাম, ততগুলো ${item?.unit}।` : undefined}
                        onChange={(e) => change(e.target.value)}
                      />
                    );
                  })}
                </div>
              )}

              {own && (
                <Textarea
                  id="gift-text"
                  label="আপনার লেখা"
                  rows={5}
                  maxLength={MAX_GIFT_TEXT}
                  value={text}
                  error={errors.text || undefined}
                  placeholder="নাম, দোয়া, আয়াত, তারিখ বা মনের কথা"
                  hint={`${text.length}/${MAX_GIFT_TEXT}`}
                  onChange={(e) => {
                    setText(e.target.value);
                    clear("text");
                  }}
                />
              )}
              <p className="text-xs leading-4 text-[#717784]">যেভাবে প্রিন্ট হবে ঠিক সেভাবে লিখুন: বাংলা, আরবি বা ইংরেজি।</p>
            </>
          )}
        </Section>

        {design && (
          <Section n={4} title="পরিমাণ আর নির্দেশনা">
            <div className="flex items-center justify-between gap-4 rounded-[20px] border border-[#e1e4ea] px-4 py-3">
              <span className="text-sm font-medium leading-5 text-[#181b25]">
                {fromNames ? (names.length ? `${names.length}টি নাম = ${names.length}টি ${item?.unit}` : "এখনো কোনো নাম নেই") : `কয়টি ${item?.unit}?`}
              </span>
              {!fromNames && (
                <span className="flex items-center gap-3">
                  <button
                    type="button"
                    aria-label="একটি কমান"
                    disabled={qtyPick <= 1}
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="flex size-12 items-center justify-center rounded-full border border-[#e1e4ea] text-[#181b25] hover:border-[#89122e] disabled:opacity-40"
                  >
                    <Minus size={18} variant="Linear" />
                  </button>
                  <span className="w-6 text-center text-base font-medium text-[#181b25]" aria-live="polite">
                    {qtyPick}
                  </span>
                  <button
                    type="button"
                    aria-label="একটি বাড়ান"
                    disabled={qtyPick >= MAX_GIFT_QTY}
                    onClick={() => setQty((q) => Math.min(MAX_GIFT_QTY, q + 1))}
                    className="flex size-12 items-center justify-center rounded-full border border-[#e1e4ea] text-[#181b25] hover:border-[#89122e] disabled:opacity-40"
                  >
                    <Add size={18} variant="Linear" />
                  </button>
                </span>
              )}
            </div>
            <Textarea
              id="gift-instructions"
              label="বিশেষ নির্দেশনা (ঐচ্ছিক)"
              rows={3}
              maxLength={MAX_GIFT_INSTRUCTIONS}
              value={instructions}
              placeholder="যেমন: নামটা বড় করে, লেখা সোনালি রঙে"
              onChange={(e) => setInstructions(e.target.value)}
            />
          </Section>
        )}
      </div>

      <aside aria-label="আপনার গিফট" className="flex flex-col gap-5 rounded-[24px] bg-[#f9f9f9] p-5 sm:p-6 lg:sticky lg:top-24">
        <h2 className="text-lg font-medium leading-7 text-[#181b25]">আপনার গিফট</h2>
        <div className="flex items-center gap-4">
          <span className="relative flex h-[100px] w-20 shrink-0 items-center justify-center overflow-hidden rounded-[14px] bg-white text-[#cacfd8]">
            {design?.image ? <Image src={design.image} alt={design.name} fill sizes="80px" className="object-cover" /> : <ImageIcon size={28} variant="Linear" />}
          </span>
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="text-base font-medium leading-6 text-[#181b25]">{design?.name ?? "এখনো ডিজাইন বাছা হয়নি"}</span>
            <span className="text-sm leading-5 text-[#717784]">{[item?.name, option?.label].filter(Boolean).join(" · ")}</span>
          </div>
        </div>

        {design && (
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium leading-5 text-[#525866]">{names.length > 1 ? "লেখাগুলো এমন হবে (প্রথম নাম)" : "লেখাগুলো এমন হবে"}</span>
            <div className="max-h-[280px] overflow-y-auto whitespace-pre-wrap break-words rounded-[20px] border border-[#e1e4ea] bg-white px-5 py-6 text-center text-base leading-7 text-[#181b25]">
              {own && !text.trim() ? (
                <span className="text-[#99a0ae]">আপনার লেখা এখানে দেখাবে</span>
              ) : (
                preview.map((parts, i) => (
                  <p key={i} dir="auto" className="min-h-7">
                    {parts.map((p, j) =>
                      p.blank ? (
                        <span key={j} className="rounded-md bg-[#fdf1f4] px-1.5 text-[#89122e]">
                          {p.text}
                        </span>
                      ) : (
                        <span key={j}>{p.text}</span>
                      )
                    )}
                  </p>
                ))
              )}
            </div>
          </div>
        )}

        {option && (
          <div className="flex items-baseline justify-between gap-3 border-t border-[#e1e4ea] pt-4">
            <span className="text-sm leading-5 text-[#525866]">
              {qty > 0 ? `${qty}টি ${item?.unit} × ${bdt(option.price)}` : `প্রতি ${item?.unit}`}
            </span>
            <span className="text-xl font-medium leading-7 text-[#d54033]" aria-live="polite">
              {bdt(qty > 0 ? total : option.price)}
            </span>
          </div>
        )}

        <ul className="flex flex-col gap-2 text-sm leading-5 text-[#525866]">
          <li className="flex items-start gap-2">
            <MessageText size={18} variant="Linear" className="mt-0.5 shrink-0 text-[#89122e]" />
            প্রিন্টের আগে WhatsApp-এ প্রিভিউ পাঠাব, আপনি ঠিক বললে তবেই প্রিন্ট।
          </li>
          <li className="flex items-start gap-2">
            <Money size={18} variant="Linear" className="mt-0.5 shrink-0 text-[#89122e]" />
            ক্যাশ অন ডেলিভারি। হাতে পেয়ে টাকা দিন।
          </li>
        </ul>

        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={() => save(saved ? "cart" : "checkout")}
            className="inline-flex h-14 w-full items-center justify-center rounded-full bg-[#89122e] px-6 text-base font-medium text-white transition-colors hover:bg-[#750d2e]"
          >
            {saved ? "বদল সেভ করুন" : "অর্ডার করুন"}
          </button>
          {saved ? (
            <Link href="/cart" className="inline-flex h-14 w-full items-center justify-center rounded-full border border-[#e1e4ea] bg-white px-6 text-base font-medium text-[#181b25] hover:border-[#89122e]">
              কার্টে ফিরে যান
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => save("stay")}
              className="inline-flex h-14 w-full items-center justify-center rounded-full border border-[#e1e4ea] bg-white px-6 text-base font-medium text-[#181b25] transition-colors hover:border-[#89122e]"
            >
              কার্টে যোগ করুন
            </button>
          )}
        </div>
      </aside>
    </div>
  );
}
