"use client";

import * as React from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Toggle } from "@/components/ui/toggle";
import { DrawerFooter } from "@/components/admin/route-drawer";
import { PANEL, useGiftForm } from "@/components/admin/gifts/use-gift-form";
import { saveGiftItem } from "@/lib/gifts/actions";
import type { AdminGiftItem } from "@/lib/gifts/admin";

export function GiftItemForm({ item, cancelHref }: { item?: AdminGiftItem; cancelHref: string }) {
  const { router, formId, error, fieldErrors, pending, run } = useGiftForm();
  const [name, setName] = React.useState(item?.name ?? "");
  const [description, setDescription] = React.useState(item?.description ?? "");
  const [unit, setUnit] = React.useState(item?.unit ?? "পিস");
  const [allowCustomText, setAllowCustomText] = React.useState(item?.allowCustomText ?? true);
  const [active, setActive] = React.useState(item?.active ?? true);

  return (
    <form
      id={formId}
      className={PANEL}
      onSubmit={(e) => {
        e.preventDefault();
        run(
          () => saveGiftItem({ id: item?.id ?? null, name, description, unit, allowCustomText, active }),
          (id) => `/admin/gifts?item=${id}`
        );
      }}
    >
      {error ? <Alert status="error" title={error} /> : null}
      <Input label="Gift name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. কাস্টম মগ" hint="Customers see this in the dropdown." maxLength={40} error={fieldErrors.name} />
      <Input label="One piece is called" value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="e.g. পিস, ফ্রেম, মগ" maxLength={20} error={fieldErrors.unit} />
      <Textarea label="Description (optional)" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={300} error={fieldErrors.description} />
      <Toggle label="Customers can write their own text" description="Off means they must use a template." checked={allowCustomText} onCheckedChange={setAllowCustomText} />
      <Toggle label="Show in the store" description="It appears once it has a live design." checked={active} onCheckedChange={setActive} />
      <DrawerFooter>
        <Button type="button" variant="secondary" onClick={() => router.push(cancelHref, { scroll: false })}>
          Cancel
        </Button>
        <Button type="submit" form={formId} disabled={pending}>
          {pending ? "Saving…" : item ? "Save" : "Add gift"}
        </Button>
      </DrawerFooter>
    </form>
  );
}
