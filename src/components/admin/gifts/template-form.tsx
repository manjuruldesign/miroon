"use client";

import * as React from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Toggle } from "@/components/ui/toggle";
import { DrawerFooter } from "@/components/admin/route-drawer";
import { PANEL, useGiftForm } from "@/components/admin/gifts/use-gift-form";
import { Add, Trash } from "@/lib/iconsax";
import { deleteGiftTemplate, saveGiftTemplate } from "@/lib/gifts/actions";
import type { AdminGiftTemplate } from "@/lib/gifts/admin";
import { MAX_TEMPLATE_FIELDS, renderTemplate, type GiftField, type GiftFieldType } from "@/lib/gifts/shared";

type DraftField = GiftField & { id: string };

const TYPES: { value: GiftFieldType; label: string }[] = [
  { value: "text", label: "Short text" },
  { value: "long", label: "Long text" },
  { value: "names", label: "List of names (one piece each)" },
];

const blank = (): DraftField => ({ id: crypto.randomUUID(), key: "", label: "", type: "text", required: true, placeholder: "" });

export function GiftTemplateForm({
  itemId,
  template,
  designs,
  backHref,
}: {
  itemId: string;
  template?: AdminGiftTemplate;
  designs: { id: string; name: string }[];
  backHref: string;
}) {
  const { router, formId, error, fieldErrors, pending, run } = useGiftForm();
  const [name, setName] = React.useState(template?.name ?? "");
  const [designId, setDesignId] = React.useState(template?.designId ?? "all");
  const [body, setBody] = React.useState(template?.body ?? "");
  const [active, setActive] = React.useState(template?.active ?? true);
  const [fields, setFields] = React.useState<DraftField[]>(() => (template ? template.fields.map((f) => ({ ...f, id: f.key })) : [blank()]));
  const [confirming, setConfirming] = React.useState(false);
  const bodyRef = React.useRef<HTMLTextAreaElement>(null);

  const patch = (id: string, p: Partial<DraftField>) => setFields((all) => all.map((f) => (f.id === id ? { ...f, ...p } : f)));

  // Renaming a field keeps the wording in step.
  function rename(f: DraftField, label: string) {
    if (f.label.trim()) setBody((b) => b.replaceAll(`{${f.label.trim()}}`, label.trim() ? `{${label.trim()}}` : `{${f.label.trim()}}`));
    patch(f.id, { label });
  }

  function insert(label: string) {
    const el = bodyRef.current;
    const at = el?.selectionStart ?? body.length;
    const end = el?.selectionEnd ?? at;
    const token = `{${label}}`;
    setBody(body.slice(0, at) + token + body.slice(end));
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(at + token.length, at + token.length);
    });
  }

  const named = fields.filter((f) => f.label.trim()).map((f) => ({ ...f, key: f.id, label: f.label.trim() }));
  const preview = renderTemplate(body, named, Object.fromEntries(named.map((f) => [f.key, f.placeholder || f.label])));

  return (
    <form
      id={formId}
      className="flex flex-col gap-[var(--spacing-lg)]"
      onSubmit={(e) => {
        e.preventDefault();
        run(
          () =>
            saveGiftTemplate({
              id: template?.id ?? null,
              itemId,
              designId: designId === "all" ? null : designId,
              name,
              body,
              fields: fields.map(({ key, label, type, required, placeholder }) => ({ key, label, type, required, placeholder })),
              active,
            }),
          () => backHref
        );
      }}
    >
      {error ? <Alert status="error" title={error} /> : null}
      <section className={PANEL}>
        <Input label="Template name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. হিফজ সমাপনী" maxLength={80} error={fieldErrors.name} />
        <Select label="Works with" value={designId} onChange={(e) => setDesignId(e.target.value)} options={[{ value: "all", label: "All designs" }, ...designs.map((d) => ({ value: d.id, label: d.name }))]} />
        <Toggle label="Show in the store" checked={active} onCheckedChange={setActive} />
      </section>

      <section className={PANEL}>
        <h3 className="text-[length:var(--text-md)] font-medium">What the customer fills in</h3>
        {fieldErrors.fields ? <Alert status="error" title={fieldErrors.fields} /> : null}
        {fields.map((f, i) => (
          <div key={f.id} role="group" aria-label={`Field ${i + 1}`} className="flex flex-col gap-[var(--spacing-md)] rounded-[var(--radius-2xl)] bg-[var(--color-bg-secondary)] p-[var(--spacing-lg)]">
            <div className="grid grid-cols-1 gap-[var(--spacing-md)] sm:grid-cols-2">
              <Input label="Field name" value={f.label} onChange={(e) => rename(f, e.target.value)} placeholder="e.g. প্রাপকের নাম" maxLength={60} error={fieldErrors[`label-${i}`]} />
              <Select label="Type" value={f.type} onChange={(e) => patch(f.id, { type: e.target.value as GiftFieldType })} options={TYPES} />
            </div>
            <Input label="Example" optional value={f.placeholder} onChange={(e) => patch(f.id, { placeholder: e.target.value })} placeholder="Shown in the empty box" maxLength={120} />
            <div className="flex items-center justify-between gap-[var(--spacing-lg)]">
              <Toggle size="sm" label="Required" checked={f.required} onCheckedChange={(required) => patch(f.id, { required })} className="items-center" />
              <Button type="button" variant="secondary" size="small" disabled={fields.length === 1} onClick={() => setFields((all) => all.filter((x) => x.id !== f.id))}>
                <Trash size={16} color="currentColor" /> Remove
              </Button>
            </div>
          </div>
        ))}
        <Button type="button" variant="secondary" className="self-start" disabled={fields.length >= MAX_TEMPLATE_FIELDS} onClick={() => setFields((all) => [...all, blank()])}>
          <Add size={18} color="currentColor" /> Add field
        </Button>
      </section>

      <section className={PANEL}>
        <h3 className="text-[length:var(--text-md)] font-medium">Wording</h3>
        {named.length > 0 ? (
          <div className="flex flex-wrap gap-2" aria-label="Insert a field">
            {named.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => insert(f.label)}
                className="inline-flex h-9 items-center gap-1 rounded-full bg-[var(--color-brand-50)] px-3 text-[length:var(--text-sm)] font-medium text-[var(--color-brand-text)] hover:bg-[var(--color-brand-100)]"
              >
                <Add size={14} color="currentColor" /> {f.label}
              </button>
            ))}
          </div>
        ) : null}
        <Textarea
          ref={bodyRef}
          aria-label="Wording"
          rows={6}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={1000}
          placeholder="Type the wording, then add fields where the customer's answers go."
          error={fieldErrors.body}
        />
        {named.length > 0 ? (
          <div className="flex flex-col gap-2">
            <span className="text-[length:var(--text-sm)] text-[var(--color-text-tertiary)]">Preview</span>
            <div className="whitespace-pre-wrap break-words rounded-[var(--radius-2xl)] bg-[var(--color-bg-secondary)] p-[var(--spacing-xl)] text-center">
              {preview.map((parts, i) => (
                <p key={i} dir="auto" className="min-h-6">
                  {parts.map((p) => p.text).join("")}
                </p>
              ))}
            </div>
          </div>
        ) : null}
      </section>

      <DrawerFooter>
        {template ? (
          <Button
            type="button"
            variant="secondary"
            className="mr-auto"
            disabled={pending}
            onClick={() => (confirming ? run(() => deleteGiftTemplate(template.id), () => backHref) : setConfirming(true))}
            onBlur={() => setConfirming(false)}
          >
            {confirming ? "Yes, delete it" : "Delete"}
          </Button>
        ) : null}
        <Button type="button" variant="secondary" onClick={() => router.push(backHref, { scroll: false })}>
          Cancel
        </Button>
        <Button type="submit" form={formId} disabled={pending}>
          {pending ? "Saving…" : template ? "Save" : "Add template"}
        </Button>
      </DrawerFooter>
    </form>
  );
}
