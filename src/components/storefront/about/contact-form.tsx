"use client";

import { useState } from "react";
import Link from "next/link";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ArrowDown2, ArrowRight2, TickCircle } from "@/lib/iconsax";
import { createClient } from "@/lib/supabase/client";
import { Input } from "@/components/ui/input";
import { CONTACT, CONTACT_TOPICS, type ContactTopic } from "@/lib/storefront/contact";

type Fields = { name: string; phone: string; email: string; topic: ContactTopic; order: string; message: string };
type Errors = Partial<Record<keyof Fields, string>>;

/** Select / textarea styled as the Figma text input so the form reads as one system. */
const input =
  "w-full rounded-[var(--radius-full)] border bg-white px-6 py-4 text-[length:var(--text-md)] leading-[var(--leading-md)] tracking-[var(--tracking-regular)] text-[var(--color-neutral-900)] placeholder:text-[var(--color-neutral-500)] transition-[border-color,box-shadow] focus:border-[var(--color-brand-500)] focus:shadow-focus-brand focus:outline-none";
const label = "text-[length:var(--text-md)] font-medium leading-[var(--leading-md)] tracking-[var(--tracking-regular)] text-[var(--color-neutral-900)]";
const optional = <span className="font-normal text-[var(--color-neutral-500)]"> (ঐচ্ছিক)</span>;

function validate(f: Fields): Errors {
  const e: Errors = {};
  if (f.name.trim().length < 2) e.name = "আপনার নাম লিখুন।";
  const digits = f.phone.replace(/\D/g, "");
  if (digits.length < 10 || digits.length > 11) e.phone = "Enter a valid Bangladeshi mobile number, e.g. 1712-345678.";
  if (f.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email.trim())) e.email = "That email doesn’t look right.";
  if (f.message.trim().length < 5) e.message = "আরেকটু লিখুন, যাতে সাহায্য করতে পারি।";
  return e;
}

export function ContactForm({ initialTopic }: { initialTopic: ContactTopic }) {
  const [f, setF] = useState<Fields>({ name: "", phone: "", email: "", topic: initialTopic, order: "", message: "" });
  const [errors, setErrors] = useState<Errors>({});
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");

  const set = (k: keyof Fields) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setF((p) => ({ ...p, [k]: e.target.value }));
    if (errors[k]) setErrors((p) => ({ ...p, [k]: undefined }));
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs = validate(f);
    setErrors(errs);
    if (Object.keys(errs).length) {
      document.getElementById(`contact-${Object.keys(errs)[0]}`)?.focus();
      return;
    }
    setState("sending");
    const digits = f.phone.replace(/\D/g, "").replace(/^0/, "");
    const supabase = createClient() as unknown as SupabaseClient; // table is newer than generated types
    const { error } = await supabase.from("contact_messages").insert({
      full_name: f.name.trim(),
      phone: `+880${digits}`,
      email: f.email.trim() || null,
      topic: f.topic,
      order_number: f.order.trim() || null,
      message: f.message.trim(),
    });
    setState(error ? "error" : "sent");
  }

  if (state === "sent") {
    return (
      <div
        id="message"
        role="status"
        className="flex w-full scroll-mt-28 flex-col items-center gap-4 rounded-[24px] border border-[#e1e4ea] px-6 py-16 text-center md:px-10"
      >
        <span className="flex size-14 items-center justify-center rounded-full bg-[#fdf1f4] text-[#89122e]">
          <TickCircle size={28} variant="Linear" />
        </span>
        <h2 className="text-2xl font-medium leading-8 tracking-[-0.1px] text-[#181b25]">JazakAllah khair, {f.name.split(" ")[0]}</h2>
        <p className="max-w-[440px] text-base leading-6 text-[#525866]">
          Your message is with our team. We’ll reply on {f.email ? "email or " : ""}+880 {f.phone} within 24 hours, usually much sooner.
        </p>
        <button
          type="button"
          onClick={() => {
            setF((p) => ({ ...p, order: "", message: "" }));
            setState("idle");
          }}
          className="mt-2 text-base font-medium text-[#750d2e] underline underline-offset-2"
        >
          আরেকটি মেসেজ পাঠান
        </button>
      </div>
    );
  }

  const err = (k: keyof Fields) =>
    errors[k] ? (
      <p id={`contact-${k}-error`} className="text-[length:var(--text-md)] leading-[var(--leading-md)] text-[var(--color-error-500)]">
        {errors[k]}
      </p>
    ) : null;
  const ring = (k: keyof Fields) => (errors[k] ? "border-[var(--color-error-300)] shadow-focus-error" : "border-[var(--color-neutral-200)]");
  const aria = (k: keyof Fields) =>
    errors[k] ? { "aria-invalid": true as const, "aria-describedby": `contact-${k}-error` } : {};

  return (
    <form
      id="message"
      noValidate
      onSubmit={submit}
      className="flex w-full min-w-0 scroll-mt-28 flex-col gap-6 rounded-[20px] border border-[#e1e4ea] p-5 md:rounded-[24px] md:p-10"
    >
      <div className="flex flex-col gap-1.5 tracking-[-0.1px]">
        <h2 className="text-[22px] font-medium leading-8 text-[#181b25] md:text-2xl">আমাদের মেসেজ করুন</h2>
        <p className="text-base leading-6 text-[#525866]">ফর্মটি পূরণ করুন, ২৪ ঘণ্টার মধ্যে উত্তর দেব।</p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-4">
        <div className="flex flex-col gap-2">
          <label htmlFor="contact-name" className={label}>
            পুরো নাম
          </label>
          <Input
            id="contact-name"
            autoComplete="name"
            value={f.name}
            onChange={set("name")}
            placeholder="যেমন: নুসরাত জাহান"
            invalid={!!errors.name}
            {...aria("name")}
          />
          {err("name")}
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="contact-phone" className={label}>
            ফোন নম্বর
          </label>
          <Input
            id="contact-phone"
            phone
            value={f.phone}
            onChange={set("phone")}
            placeholder="1712-345678"
            invalid={!!errors.phone}
            {...aria("phone")}
          />
          {err("phone")}
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="contact-email" className={label}>
            Email{optional}
          </label>
          <Input
            id="contact-email"
            type="email"
            autoComplete="email"
            value={f.email}
            onChange={set("email")}
            placeholder="you@example.com"
            invalid={!!errors.email}
            {...aria("email")}
          />
          {err("email")}
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="contact-topic" className={label}>
            কোন বিষয়ে?
          </label>
          <div className="relative">
            <select
              id="contact-topic"
              value={f.topic}
              onChange={set("topic")}
              className={`${input} ${ring("topic")} h-14 py-0 appearance-none pr-11`}
            >
              {CONTACT_TOPICS.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
            <ArrowDown2
              size={20}
              variant="Linear"
              className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#525866]"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="contact-order" className={label}>
          Order number{optional}
        </label>
        <Input id="contact-order" value={f.order} onChange={set("order")} placeholder="e.g. MQ-23904" />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="contact-message" className={label}>
          মেসেজ
        </label>
        <textarea
          id="contact-message"
          rows={5}
          maxLength={4000}
          value={f.message}
          onChange={set("message")}
          placeholder="কীভাবে সাহায্য করতে পারি লিখুন…"
          className={`${input} ${ring("message")} min-h-[140px] resize-y !rounded-[20px]`}
          {...aria("message")}
        />
        {err("message")}
      </div>

      {state === "error" && (
        <p role="alert" className="rounded-xl bg-[#fdf1f4] px-4 py-3 text-sm text-[#750d2e]">
          We couldn’t send that just now. Please try again, or WhatsApp us on{" "}
          <a href={CONTACT.whatsappHref} target="_blank" rel="noopener noreferrer" className="font-medium underline">
            {CONTACT.phoneDisplay}
          </a>
          .
        </p>
      )}

      <div className="flex flex-col-reverse items-start gap-4 md:flex-row md:items-center md:justify-between">
        <p className="text-sm leading-5 tracking-[-0.1px] text-[#717784]">
          By sending this form, you agree to our{" "}
          <Link href="/privacy-policy" className="text-[#181b25] underline underline-offset-2">
            প্রাইভেসি পলিসি
          </Link>
          .
        </p>
        <button
          type="submit"
          disabled={state === "sending"}
          className="inline-flex w-full items-center justify-center gap-2 h-14 whitespace-nowrap rounded-full bg-[var(--color-brand-background,#89122e)] px-5 text-base font-medium leading-6 tracking-[-0.1px] text-white transition-colors hover:bg-[#750d2e] disabled:cursor-not-allowed disabled:bg-[#f9d4cc] disabled:text-white disabled:opacity-100 disabled:shadow-none disabled:hover:bg-[#f9d4cc] md:w-auto"
        >
          {state === "sending" ? "পাঠানো হচ্ছে…" : "মেসেজ পাঠান"}
          <ArrowRight2 data-motion="slide" size={20} variant="Linear" />
        </button>
      </div>
    </form>
  );
}
