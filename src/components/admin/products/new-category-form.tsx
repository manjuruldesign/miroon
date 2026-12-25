"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Toggle } from "@/components/ui/toggle";
import { Alert } from "@/components/ui/alert";
import { DrawerFooter } from "@/components/admin/route-drawer";
import { createCategory } from "@/lib/catalog/category-menu-actions";

const toSlug = (v: string) =>
  v
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

/** New category, created from the Products page. Opens the new (empty) category so products can be added. */
export function NewCategoryForm({ cancelHref }: { cancelHref: string }) {
  const router = useRouter();
  const formId = React.useId();
  const [name, setName] = React.useState("");
  const [slug, setSlug] = React.useState("");
  const [slugTouched, setSlugTouched] = React.useState(false);
  const [description, setDescription] = React.useState("");
  const [showInMenu, setShowInMenu] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [pending, start] = React.useTransition();
  const shownSlug = slugTouched ? slug : toSlug(name);

  return (
    <form
      id={formId}
      className="flex flex-col gap-[var(--spacing-lg)] rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)] p-[var(--spacing-xl)]"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        start(async () => {
          const r = await createCategory({ name, slug: shownSlug, description, showInMenu });
          if (!r.success) {
            setError(r.error);
            setFieldErrors(r.fieldErrors ?? {});
            return;
          }
          router.push(`/admin/products?category=${r.slug}`);
          router.refresh();
        });
      }}
    >
      {error ? <Alert status="error" title={error} /> : null}
      <Input label="Category name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Prayer essentials" maxLength={40} error={fieldErrors.name} required autoFocus />
      <Input
        label="Web address"
        value={shownSlug}
        onChange={(e) => {
          setSlugTouched(true);
          setSlug(toSlug(e.target.value));
        }}
        hint={`miroon.example.com/category/${shownSlug || "your-category"}`}
        error={fieldErrors.slug}
        maxLength={60}
      />
      <Textarea
        label="Description (optional)"
        rows={3}
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="One line on what customers will find here."
        maxLength={300}
        error={fieldErrors.description}
      />
      <Toggle
        label="Show in the store menu"
        description="Leave off until the category has live products. You can change this later in Reorder categories."
        checked={showInMenu}
        onCheckedChange={setShowInMenu}
      />
      <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">After creating it, the category opens so you can add its first products.</p>
      <DrawerFooter>
        <Button type="button" variant="secondary" onClick={() => router.push(cancelHref, { scroll: false })}>
          Cancel
        </Button>
        <Button type="submit" form={formId} disabled={pending}>
          {pending ? "Creating…" : "Create category"}
        </Button>
      </DrawerFooter>
    </form>
  );
}
