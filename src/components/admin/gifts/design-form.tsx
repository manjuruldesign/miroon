"use client";

import * as React from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Toggle } from "@/components/ui/toggle";
import { DrawerFooter } from "@/components/admin/route-drawer";
import { ProductPhotosField, type DraftImage } from "@/components/admin/products/product-photos-field";
import { PANEL, useGiftForm } from "@/components/admin/gifts/use-gift-form";
import { Add, Trash } from "@/lib/iconsax";
import { saveGiftDesign } from "@/lib/gifts/actions";
import type { AdminGiftDesign } from "@/lib/gifts/admin";

type Option = { key: string; id?: string; label: string; price: string };

export function GiftDesignForm({ itemId, design, backHref }: { itemId: string; design?: AdminGiftDesign; backHref: string }) {
  const { router, formId, error, fieldErrors, pending, run } = useGiftForm();
  const [name, setName] = React.useState(design?.name ?? "");
  const [subtitle, setSubtitle] = React.useState(design?.subtitle ?? "");
  const [compareAt, setCompareAt] = React.useState(design?.compareAt != null ? String(design.compareAt) : "");
  const [live, setLive] = React.useState(design ? design.status === "active" : true);
  const [images, setImages] = React.useState<DraftImage[]>(() => (design?.images ?? []).map((i) => ({ ...i, key: i.id })));
  const [options, setOptions] = React.useState<Option[]>(() => {
    const active = (design?.options ?? []).filter((o) => o.active);
    return active.length ? active.map((o) => ({ key: o.id, id: o.id, label: o.label, price: String(o.price) })) : [{ key: "first", label: "", price: "" }];
  });
  const patch = (key: string, p: Partial<Option>) => setOptions((all) => all.map((o) => (o.key === key ? { ...o, ...p } : o)));
  const sized = options.length > 1;

  return (
    <form
      id={formId}
      className="flex flex-col gap-[var(--spacing-lg)]"
      onSubmit={(e) => {
        e.preventDefault();
        run(
          () =>
            saveGiftDesign({
              id: design?.id ?? null,
              itemId,
              name,
              subtitle,
              compareAt: compareAt.trim() ? Number(compareAt) : null,
              live,
              options: options.map((o) => ({ id: o.id, label: o.label, price: Number(o.price) })),
              images: images.map(({ id, url, alt_text }) => ({ id, url, alt_text })),
            }),
          () => backHref
        );
      }}
    >
      {error ? <Alert status="error" title={error} /> : null}
      <section className={PANEL}>
        <Input label="Design name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. সোনালি ক্যালিগ্রাফি" maxLength={120} error={fieldErrors.name} />
        <Input label="Short line" optional value={subtitle} onChange={(e) => setSubtitle(e.target.value)} placeholder="e.g. A4, কাঠের ফ্রেম" maxLength={120} />
        <Toggle label="Show in the store" checked={live} onCheckedChange={setLive} />
      </section>
      <section className={PANEL}>
        <h3 className="text-[length:var(--text-md)] font-medium">Photos</h3>
        <ProductPhotosField images={images} onChange={setImages} publishing={live} required={1} error={fieldErrors.images} />
      </section>
      <section className={PANEL}>
        <h3 className="text-[length:var(--text-md)] font-medium">{sized ? "Sizes and prices" : "Price"}</h3>
        {options.map((o, i) => (
          <div key={o.key} className="flex items-start gap-[var(--spacing-md)]">
            {sized ? (
              <Input aria-label={`Size ${i + 1}`} value={o.label} onChange={(e) => patch(o.key, { label: e.target.value })} placeholder="e.g. A4" maxLength={40} error={fieldErrors[`label-${i}`]} />
            ) : null}
            <Input
              aria-label={sized ? `Price of size ${i + 1}` : "Price"}
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              leadingIcon={<span aria-hidden>৳</span>}
              value={o.price}
              onChange={(e) => patch(o.key, { price: e.target.value })}
              error={fieldErrors[`price-${i}`]}
            />
            {sized ? (
              <Button type="button" variant="secondary" iconOnly aria-label={`Remove size ${i + 1}`} onClick={() => setOptions((all) => all.filter((x) => x.key !== o.key))}>
                <Trash size={18} color="currentColor" />
              </Button>
            ) : null}
          </div>
        ))}
        <Button type="button" variant="secondary" className="self-start" onClick={() => setOptions((all) => [...all, { key: crypto.randomUUID(), label: "", price: "" }])}>
          <Add size={18} color="currentColor" /> Add size
        </Button>
        <Input
          label="Previous price"
          optional
          type="number"
          inputMode="decimal"
          min={0}
          step="any"
          leadingIcon={<span aria-hidden>৳</span>}
          value={compareAt}
          onChange={(e) => setCompareAt(e.target.value)}
          error={fieldErrors.compareAt}
        />
      </section>
      <DrawerFooter>
        <Button type="button" variant="secondary" onClick={() => router.push(backHref, { scroll: false })}>
          Cancel
        </Button>
        <Button type="submit" form={formId} disabled={pending}>
          {pending ? "Saving…" : design ? "Save" : "Add design"}
        </Button>
      </DrawerFooter>
    </form>
  );
}
