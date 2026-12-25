"use client";

import { useRef, useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import Link from "next/link";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ArrowDown2, ArrowRight2, Box, CloseCircle, TickCircle } from "@/lib/iconsax";
import { createClient } from "@/lib/supabase/client";
import { DateField, toYMD } from "@/components/ui/date-picker";
import { Input } from "@/components/ui/input";
import { PARTNER_PAGES, type Field, type PartnerKind } from "@/lib/storefront/partners";

/** Select / textarea styled as the Figma text input so the form reads as one system. */
const input =
  "w-full rounded-[var(--radius-full)] border bg-white px-6 py-4 text-[length:var(--text-md)] leading-[var(--leading-md)] tracking-[var(--tracking-regular)] text-[var(--color-neutral-900)] placeholder:text-[var(--color-neutral-500)] transition-[border-color,box-shadow] focus:border-[var(--color-brand-500)] focus:shadow-focus-brand focus:outline-none";
const labelCls = "text-[length:var(--text-md)] font-medium leading-[var(--leading-md)] tracking-[var(--tracking-regular)] text-[var(--color-neutral-900)]";
const MAX_FILE = 10 * 1024 * 1024;
const FILE_TYPES = ".pdf,.xls,.xlsx,.csv,.jpg,.jpeg,.png,.webp";

type Values = Record<string, string | string[] | boolean>;

function initialValues(fields: Field[]): Values {
  const v: Values = {};
  for (const f of fields) {
    if (f.type === "chips") v[f.name] = f.multiple ? [] : "";
    else if (f.type === "checkbox") v[f.name] = false;
    else if (f.type === "select" && !f.placeholder) v[f.name] = f.defaultValue ?? f.options[0] ?? "";
    else v[f.name] = "";
  }
  return v;
}

export function PartnerForm({ kind, request }: { kind: PartnerKind; request?: string }) {
  const page = PARTNER_PAGES.find((p) => p.kind === kind)!;
  const { form } = page;
  // Press: "Request" buttons in the media kit prefill the request.
  const [v, setV] = useState<Values>(() => ({
    ...initialValues(form.fields),
    ...(request ? { message: `Please send me the ${request.toLowerCase()} from your media kit.` } : {}),
  }));
  const [files, setFiles] = useState<File[]>([]);
  const [drag, setDrag] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const fileRef = useRef<HTMLInputElement>(null);

  const id = (n: string) => `partner-${n}`;
  const setField = (n: string, val: Values[string]) => {
    setV((p) => ({ ...p, [n]: val }));
    if (errors[n]) setErrors((p) => ({ ...p, [n]: "" }));
  };

  function validate(): Record<string, string> {
    const e: Record<string, string> = {};
    for (const f of form.fields) {
      const val = v[f.name];
      if (f.optional) {
        if (f.type === "email" && val && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(val).trim())) e[f.name] = "That email doesn’t look right.";
        continue;
      }
      switch (f.type) {
        case "phone": {
          const d = String(val).replace(/\D/g, "");
          if (d.length < 10 || d.length > 11) e[f.name] = "সঠিক মোবাইল নম্বর লিখুন, যেমন 1712-345678।";
          break;
        }
        case "email":
          if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(val).trim())) e[f.name] = "সঠিক ইমেইল লিখুন।";
          break;
        case "url":
          if (!/^(https?:\/\/)?[^\s.]+\.[^\s]{2,}/i.test(String(val).trim())) e[f.name] = "Add a link to your profile or page.";
          break;
        case "chips":
          if (Array.isArray(val) ? !val.length : !val) e[f.name] = f.multiple ? "অন্তত একটি বাছুন।" : "একটি বাছুন।";
          break;
        case "checkbox":
          if (!val) e[f.name] = "এগিয়ে যেতে সম্মতি দিন।";
          break;
        case "textarea":
          if (String(val).trim().length < 10) e[f.name] = "আরেকটু লিখুন, অন্তত এক লাইন।";
          break;
        case "select":
        case "date":
          if (!val) e[f.name] = "Please choose one.";
          break;
        case "file":
          break;
        default:
          if (String(val).trim().length < 2) e[f.name] = `Please enter ${f.label.toLowerCase()}.`;
      }
    }
    return e;
  }

  function addFiles(list: FileList | null) {
    if (!list) return;
    const next = [...files];
    for (const file of Array.from(list)) {
      if (file.size > MAX_FILE) {
        setErrors((p) => ({ ...p, catalogue: `${file.name} is over 10 MB.` }));
        continue;
      }
      if (next.length < 5) next.push(file);
    }
    setFiles(next);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    const first = Object.keys(errs).find((k) => errs[k]);
    if (first) {
      document.getElementById(id(first))?.focus();
      return;
    }
    setState("sending");
    const supabase = createClient() as unknown as SupabaseClient; // table is newer than generated types

    const attachments: string[] = [];
    for (const file of files) {
      const path = `supplier/${crypto.randomUUID()}-${file.name.replace(/[^\w.-]+/g, "_")}`;
      const { error } = await supabase.storage.from("partner-uploads").upload(path, file, { contentType: file.type });
      if (error) {
        setState("idle");
        setErrors((p) => ({ ...p, catalogue: `Couldn’t upload ${file.name}. Try a PDF or image under 10 MB, or email it to us.` }));
        return;
      }
      attachments.push(path);
    }

    const skip = new Set([form.nameField, form.orgField, "phone", "email", "message", "catalogue"]);
    const details: Record<string, unknown> = {};
    for (const f of form.fields) if (!skip.has(f.name) && v[f.name] !== "") details[f.name] = v[f.name];

    const digits = String(v.phone ?? "").replace(/\D/g, "").replace(/^0/, "");
    const { error } = await supabase.from("partner_inquiries").insert({
      kind,
      full_name: String(v[form.nameField]).trim(),
      organisation: form.orgField ? String(v[form.orgField]).trim() || null : null,
      phone: digits ? `+880${digits}` : null,
      email: String(v.email ?? "").trim() || null,
      message: String(v.message ?? "").trim() || null,
      details,
      attachments,
    });
    setState(error ? "error" : "sent");
  }

  if (state === "sent") {
    const name = String(v[form.nameField]).trim().split(" ")[0];
    return (
      <div
        id="apply"
        role="status"
        className="flex w-full min-w-0 flex-1 scroll-mt-28 flex-col items-center gap-4 rounded-[24px] border border-[#e1e4ea] px-6 py-16 text-center md:px-10"
      >
        <span className="flex size-14 items-center justify-center rounded-full bg-[#fdf1f4] text-[#89122e]">
          <TickCircle size={28} variant="Linear" />
        </span>
        <h2 className="text-2xl font-medium leading-8 tracking-[-0.1px] text-[#181b25]">জাযাকাল্লাহু খাইরান, {name}</h2>
        <p className="max-w-[440px] text-base leading-6 text-[#525866]">আপনার তথ্য আমাদের টিমের কাছে পৌঁছেছে। {form.note}</p>
        <Link href="/" className="mt-2 text-base font-medium text-[#750d2e] underline underline-offset-2">
          শপে ফিরে যান
        </Link>
      </div>
    );
  }

  const ring = (n: string) => (errors[n] ? "border-[var(--color-error-300)] shadow-focus-error" : "border-[var(--color-neutral-200)]");
  const aria = (n: string) => (errors[n] ? { "aria-invalid": true as const, "aria-describedby": `${id(n)}-error` } : {});
  const err = (n: string) =>
    errors[n] ? (
      <p id={`${id(n)}-error`} className="text-[length:var(--text-md)] leading-[var(--leading-md)] text-[var(--color-error-500)]">
        {errors[n]}
      </p>
    ) : null;
  const optional = <span className="font-normal text-[#717784]"> (ঐচ্ছিক)</span>;

  function renderField(f: Field) {
    const val = v[f.name];
    switch (f.type) {
      case "phone":
        return (
          <Input
            id={id(f.name)}
            phone
            value={String(val)}
            onChange={(e) => setField(f.name, e.target.value)}
            placeholder="1712-345678"
            invalid={!!errors[f.name]}
            {...aria(f.name)}
          />
        );
      case "textarea":
        return (
          <textarea
            id={id(f.name)}
            rows={4}
            value={String(val)}
            onChange={(e) => setField(f.name, e.target.value)}
            placeholder={f.placeholder}
            className={`${input} ${ring(f.name)} min-h-[120px] resize-y !rounded-[20px]`}
            {...aria(f.name)}
          />
        );
      case "select":
        return (
          <div className="relative">
            <select
              id={id(f.name)}
              value={String(val)}
              onChange={(e) => setField(f.name, e.target.value)}
              className={`${input} ${ring(f.name)} h-14 py-0 appearance-none pr-11 ${val ? "" : "text-[#717784]"}`}
              {...aria(f.name)}
            >
              {f.placeholder && (
                <option value="" disabled>
                  {f.placeholder}
                </option>
              )}
              {f.options.map((o) => (
                <option key={o} value={o} className="text-[#181b25]">
                  {o}
                </option>
              ))}
            </select>
            <ArrowDown2 size={20} variant="Linear" className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#525866]" />
          </div>
        );
      case "chips":
        return (
          <div id={id(f.name)} tabIndex={-1} role="group" aria-label={f.label} className="flex flex-wrap gap-2 outline-none" {...aria(f.name)}>
            {f.options.map((o) => {
              const on = Array.isArray(val) ? val.includes(o) : val === o;
              return (
                <button
                  key={o}
                  type="button"
                  aria-pressed={on}
                  onClick={() =>
                    setField(
                      f.name,
                      f.multiple ? (on ? (val as string[]).filter((x) => x !== o) : [...(val as string[]), o]) : on ? "" : o,
                    )
                  }
                  className={`rounded-full border px-3 py-1.5 text-sm font-medium leading-5 tracking-[-0.1px] transition-colors ${
                    on ? "border-[#89122e] bg-[#89122e] text-white" : "border-[#e1e4ea] bg-white text-[#181b25] hover:border-[#89122e]"
                  }`}
                >
                  {o}
                </button>
              );
            })}
          </div>
        );
      case "checkbox":
        return (
          <label className="flex cursor-pointer items-center gap-3 text-base leading-6 text-[#181b25]">
            <Checkbox id={id(f.name)} checked={Boolean(val)} onChange={(e) => setField(f.name, e.target.checked)} {...aria(f.name)} />
            <span>
              {f.href ? (
                <>
                  I agree to the{" "}
                  <Link href={f.href} target="_blank" className="text-[#750d2e] underline underline-offset-2">
                    affiliate terms
                  </Link>
                </>
              ) : (
                f.text
              )}
            </span>
          </label>
        );
      case "file":
        return (
          <div className="flex flex-col gap-2">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDrag(true);
              }}
              onDragLeave={() => setDrag(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDrag(false);
                addFiles(e.dataTransfer.files);
              }}
              className={`flex flex-col items-center gap-2 rounded-xl border border-dashed px-4 py-8 text-center transition-colors ${
                drag ? "border-[#89122e] bg-[#fdf1f4]" : `${errors[f.name] ? "border-[#c0392b]" : "border-[#cacfd8]"} bg-[#f5f7fa]`
              }`}
            >
              <span className="flex size-10 items-center justify-center rounded-full bg-white text-[#89122e]">
                <Box size={20} variant="Linear" />
              </span>
              <p className="text-sm font-medium leading-5 text-[#181b25]">
                Drag files here or{" "}
                <button type="button" id={id(f.name)} onClick={() => fileRef.current?.click()} className="text-[#750d2e] underline underline-offset-2">
                  browse
                </button>
              </p>
              <p className="text-xs leading-4 text-[#717784]">{f.hint}</p>
              <input
                ref={fileRef}
                type="file"
                multiple
                accept={FILE_TYPES}
                className="sr-only"
                tabIndex={-1}
                onChange={(e) => {
                  addFiles(e.target.files);
                  e.target.value = "";
                }}
              />
            </div>
            {files.length > 0 && (
              <ul className="flex flex-col gap-2">
                {files.map((file, i) => (
                  <li key={`${file.name}-${i}`} className="flex items-center justify-between gap-3 rounded-xl border border-[#e1e4ea] px-4 py-2.5 text-sm">
                    <span className="min-w-0 truncate text-[#181b25]">{file.name}</span>
                    <button
                      type="button"
                      aria-label={`Remove ${file.name}`}
                      onClick={() => setFiles(files.filter((_, j) => j !== i))}
                      className="text-[#717784] hover:text-[#c0392b]"
                    >
                      <CloseCircle size={18} variant="Linear" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      case "date":
        return (
          <DateField
            id={id(f.name)}
            value={String(val)}
            onChange={(v) => setField(f.name, v)}
            placeholder={f.placeholder ?? "Select date"}
            min={toYMD(new Date())}
            triggerClassName={errors[f.name] ? "border-[var(--color-error-300)] shadow-focus-error" : undefined}
          />
        );
      default:
        return (
          <Input
            id={id(f.name)}
            type={f.type}
            autoComplete={f.autoComplete}
            value={String(val)}
            onChange={(e) => setField(f.name, e.target.value)}
            placeholder={f.placeholder}
            invalid={!!errors[f.name]}
            {...aria(f.name)}
          />        );
    }
  }

  return (
    <form
      id="apply"
      noValidate
      onSubmit={submit}
      className="flex w-full min-w-0 flex-1 scroll-mt-28 flex-col gap-5 rounded-[20px] border border-[#e1e4ea] p-5 md:rounded-[24px] md:p-10"
    >
      <div className="flex flex-col gap-1.5 tracking-[-0.1px]">
        <h2 className="text-[22px] font-medium leading-8 text-[#181b25] md:text-2xl">{form.title}</h2>
        <p className="text-base leading-6 text-[#525866]">{form.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-x-4">
        {form.fields.map((f) => (
          <div key={f.name} className={`flex min-w-0 flex-col gap-2 ${f.full ? "md:col-span-2" : ""}`}>
            {f.type !== "checkbox" &&
              (f.type === "chips" || f.type === "file" ? (
                <span className={labelCls}>
                  {f.label}
                  {f.optional && optional}
                </span>
              ) : (
                <label htmlFor={id(f.name)} className={labelCls}>
                  {f.label}
                  {f.optional && optional}
                </label>
              ))}
            {renderField(f)}
            {err(f.name)}
          </div>
        ))}
      </div>

      {state === "error" && (
        <p role="alert" className="rounded-xl bg-[#fdecea] px-4 py-3 text-sm text-[#c0392b]">
          তথ্য পাঠাতে সমস্যা হয়েছে। আবার চেষ্টা করুন, অথবা সরাসরি ইমেইল করুন।
        </p>
      )}

      <div className="flex flex-col-reverse items-stretch gap-4 pt-1 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm leading-5 text-[#717784]">{form.note}</p>
        <button
          type="submit"
          disabled={state === "sending"}
          className="inline-flex items-center justify-center gap-2 h-14 whitespace-nowrap rounded-full bg-[var(--color-brand-background,#89122e)] px-5 text-base font-medium leading-6 tracking-[-0.1px] text-white transition-colors hover:bg-[#750d2e] disabled:cursor-not-allowed disabled:bg-[#f9d4cc] disabled:text-white disabled:opacity-100 disabled:shadow-none disabled:hover:bg-[#f9d4cc]"
        >
          {state === "sending" ? "Sending…" : form.submit}
          <ArrowRight2 data-motion="slide" size={20} variant="Linear" />
        </button>
      </div>
    </form>
  );
}
