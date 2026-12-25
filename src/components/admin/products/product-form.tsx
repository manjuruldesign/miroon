"use client";

import * as React from "react";
import { DrawerFooter } from "@/components/admin/route-drawer";
import { useRouter } from "next/navigation";
import { Add, Trash } from "@/lib/iconsax";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import {
  createProduct,
  updateProduct,
  type ActionResult,
  type ProductFormInput,
} from "@/lib/catalog/actions";
import { slugify } from "@/lib/catalog/slug";
import type { ProductDetail, ProductStatus, ProductVariantInput } from "@/lib/catalog/queries";
import {
  REQUIRED_PRODUCT_PHOTOS,
  type ProductPageContent,
  type ProductSeo,
  type ProductSpec,
} from "@/lib/catalog/types";
import type { Tables } from "@/lib/supabase/database.types";
import { ProductPhotosField, type DraftImage } from "@/components/admin/products/product-photos-field";
import { ProductSeoFields } from "@/components/admin/products/product-seo-fields";

const SECTION =
  "flex flex-col gap-[var(--spacing-lg)] rounded-[var(--radius-3xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-primary)] p-[var(--spacing-2xl)]";

type DraftSpec = ProductSpec & { key: string };
type DraftStep = { key: string; text: string };

function SectionHeading({ title, hint, action }: { title: string; hint?: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="flex flex-col gap-1">
        <h2 className="text-[length:var(--text-md)] font-medium text-[var(--color-text-primary)]">{title}</h2>
        {hint && <p className="text-[length:var(--text-sm)] text-[var(--color-text-tertiary)]">{hint}</p>}
      </div>
      {action}
    </div>
  );
}

type DraftVariant = ProductVariantInput & { key: string };

function emptyVariant(): DraftVariant {
  return {
    key: crypto.randomUUID(),
    sku_code: "",
    variant_label: "",
    selling_price: 0,
    reorder_threshold: 0,
    is_active: true,
  };
}

export function ProductForm({
  mode,
  product,
  categories,
  defaultCategoryId,
  cancelHref = "/admin/products",
  savedHref,
}: {
  mode: "create" | "edit";
  product?: ProductDetail;
  categories: Tables<"categories">[];
  /** Preselected category when adding from a category tab. */
  defaultCategoryId?: string;
  /** Where Cancel goes (the list the drawer sits on). */
  cancelHref?: string;
  /** Where to go after saving (a plain URL, so server pages can pass it). Defaults to the product's page. */
  savedHref?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();
  const formId = React.useId();

  const [name, setName] = React.useState(product?.name ?? "");
  const [slug, setSlug] = React.useState(product?.slug ?? "");
  const [slugTouched, setSlugTouched] = React.useState(mode === "edit");
  const [description, setDescription] = React.useState(product?.description ?? "");
  const [categoryId, setCategoryId] = React.useState(product?.category_id ?? defaultCategoryId ?? "");
  const [status, setStatus] = React.useState<ProductStatus>(product?.status ?? "draft");
  const [variants, setVariants] = React.useState<DraftVariant[]>(
    product?.variants.length
      ? product.variants.map((v) => ({ ...v, key: v.id ?? crypto.randomUUID() }))
      : [emptyVariant()]
  );

  const [images, setImages] = React.useState<DraftImage[]>(
    (product?.images ?? []).map((img) => ({ ...img, key: img.id ?? crypto.randomUUID() }))
  );
  const content = product?.content;
  const [subtitle, setSubtitle] = React.useState(content?.subtitle ?? "");
  const [headline, setHeadline] = React.useState(content?.headline ?? "");
  const [details, setDetails] = React.useState(content?.details ?? "");
  const [specs, setSpecs] = React.useState<DraftSpec[]>(
    (content?.specs ?? []).map((sp) => ({ ...sp, key: crypto.randomUUID() }))
  );
  const [steps, setSteps] = React.useState<DraftStep[]>(
    (content?.how_to_use ?? []).map((text) => ({ text, key: crypto.randomUUID() }))
  );
  const [returnsNote, setReturnsNote] = React.useState(content?.returns_note ?? "");
  const [compareAt, setCompareAt] = React.useState<string>(
    content?.compare_at_price != null ? String(content.compare_at_price) : ""
  );
  const [seo, setSeo] = React.useState<ProductSeo>(
    product?.seo ?? { seo_title: "", seo_description: "", seo_keywords: [], og_image_url: null }
  );

  const [formError, setFormError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});

  function handleNameChange(value: string) {
    setName(value);
    if (!slugTouched) setSlug(slugify(value));
  }

  function updateVariant(key: string, patch: Partial<DraftVariant>) {
    setVariants((prev) => prev.map((v) => (v.key === key ? { ...v, ...patch } : v)));
  }

  function removeVariant(key: string) {
    setVariants((prev) => (prev.length > 1 ? prev.filter((v) => v.key !== key) : prev));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const input: ProductFormInput = {
      name,
      slug,
      description,
      category_id: categoryId || null,
      status,
      variants: variants.map((v) => ({
        id: v.id,
        sku_code: v.sku_code,
        variant_label: v.variant_label,
        selling_price: v.selling_price,
        reorder_threshold: v.reorder_threshold,
        is_active: v.is_active,
      })),
      images: images.map(({ id, url, alt_text }) => ({ id, url, alt_text })),
      content: {
        subtitle,
        headline,
        details,
        specs: specs.map(({ label, value }) => ({ label, value })),
        how_to_use: steps.map((st) => st.text),
        returns_note: returnsNote,
        compare_at_price: compareAt.trim() ? Number(compareAt) : null,
      } satisfies ProductPageContent,
      seo: {
        ...seo,
        // Drop a share image that's no longer among the photos.
        og_image_url: seo.og_image_url && images.some((i) => i.url === seo.og_image_url) ? seo.og_image_url : null,
      },
    };

    startTransition(async () => {
      const result: ActionResult =
        mode === "create" ? await createProduct(input) : await updateProduct(product!.id, input);

      if (!result.success) {
        setFormError(result.error);
        setFieldErrors(result.fieldErrors ?? {});
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      router.push(savedHref ?? `/admin/products/${result.id}`, { scroll: false });
      router.refresh();
    });
  }

  const actions = (
    <>
      <Button type="button" variant="secondary" onClick={() => router.push(cancelHref, { scroll: false })}>
        Cancel
      </Button>
      <Button type="submit" form={formId} disabled={pending}>
        {pending ? "Saving…" : mode === "create" ? "Create product" : "Save changes"}
      </Button>
    </>
  );

  return (
    <form id={formId} onSubmit={handleSubmit} className="flex flex-col gap-[var(--spacing-2xl)]">
      {formError && (
        <div className="rounded-[var(--radius-2xl)] border border-[var(--color-error-300)] bg-[var(--color-error-50)] px-[var(--spacing-xl)] py-[var(--spacing-lg)] text-[length:var(--text-sm)] text-[var(--color-error-600)]">
          {formError}
        </div>
      )}

      <section className={SECTION}>
        <h2 className="text-[length:var(--text-md)] font-medium text-[var(--color-text-primary)]">
          Basic information
        </h2>
        <Input
          label="Product name"
          value={name}
          onChange={(e) => handleNameChange(e.target.value)}
          error={fieldErrors.name}
          required
        />
        <Input
          label="Slug"
          value={slug}
          onChange={(e) => {
            setSlugTouched(true);
            setSlug(slugify(e.target.value));
          }}
          hint={!fieldErrors.slug ? "Used in the storefront URL — lowercase, hyphenated." : undefined}
          error={fieldErrors.slug}
          required
        />
        <Textarea
          label="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={4}
        />
        <div className="grid grid-cols-1 gap-[var(--spacing-lg)] sm:grid-cols-2">
          <Select
            label="Category"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            placeholder="No category"
            options={categories.map((c) => ({ value: c.id, label: c.name }))}
          />
          <Select
            label="Status"
            value={status}
            onChange={(e) => setStatus(e.target.value as ProductStatus)}
            options={[
              { value: "draft", label: "Draft" },
              { value: "active", label: "Active (published)" },
              { value: "archived", label: "Archived" },
            ]}
          />
        </div>
        {status === "active" && images.length < REQUIRED_PRODUCT_PHOTOS && product?.status !== "active" && (
          <p className="text-[length:var(--text-sm)] text-[var(--color-warning-700)]">
            Publishing needs {REQUIRED_PRODUCT_PHOTOS} photos — {REQUIRED_PRODUCT_PHOTOS - images.length} still to add
            below.
          </p>
        )}
        {status === "active" && images.length < REQUIRED_PRODUCT_PHOTOS && product?.status === "active" && (
          <p className="text-[length:var(--text-sm)] text-[var(--color-warning-700)]">
            This product is live with fewer than {REQUIRED_PRODUCT_PHOTOS} photos (published before the photo rule).
            Add photos so its page isn&apos;t showing a placeholder.
          </p>
        )}
      </section>

      <section className={SECTION}>
        <SectionHeading
          title="Photos"
          hint={`At least ${REQUIRED_PRODUCT_PHOTOS} to publish. Shown in this order on the product page; the first is the cover.`}
        />
        <ProductPhotosField
          images={images}
          onChange={setImages}
          error={fieldErrors.images}
          publishing={status === "active"}
        />
      </section>

      <section className={SECTION}>
        <div className="flex items-center justify-between">
          <h2 className="text-[length:var(--text-md)] font-medium text-[var(--color-text-primary)]">
            Variants
          </h2>
          <Button
            type="button"
            variant="secondary"
            size="xsmall"
            onClick={() => setVariants((prev) => [...prev, emptyVariant()])}
          >
            <Add size={16} color="currentColor" />
            Add variant
          </Button>
        </div>

        {fieldErrors.variants && (
          <p className="text-[length:var(--text-sm)] text-[var(--color-error-500)]">{fieldErrors.variants}</p>
        )}

        <div className="flex flex-col gap-[var(--spacing-xl)]">
          {variants.map((variant, i) => (
            <div
              key={variant.key}
              className="flex flex-col gap-[var(--spacing-md)] rounded-[var(--radius-2xl)] border border-[var(--color-border-default)] p-[var(--spacing-lg)]"
            >
              <div className="grid grid-cols-1 gap-[var(--spacing-md)] sm:grid-cols-2">
                <Input
                  label="SKU"
                  value={variant.sku_code}
                  onChange={(e) => updateVariant(variant.key, { sku_code: e.target.value })}
                  error={fieldErrors[`variant-${i}-sku`]}
                  required
                />
                <Input
                  label="Variant label"
                  placeholder="e.g. 42mm, Blue"
                  value={variant.variant_label ?? ""}
                  onChange={(e) => updateVariant(variant.key, { variant_label: e.target.value })}
                />
                <Input
                  label="Selling price (৳)"
                  type="number"
                  min={0}
                  step="0.01"
                  value={variant.selling_price}
                  onChange={(e) => updateVariant(variant.key, { selling_price: Number(e.target.value) })}
                  error={fieldErrors[`variant-${i}-price`]}
                  required
                />
                <Input
                  label="Reorder threshold"
                  type="number"
                  min={0}
                  value={variant.reorder_threshold}
                  onChange={(e) =>
                    updateVariant(variant.key, { reorder_threshold: Number(e.target.value) })
                  }
                  error={fieldErrors[`variant-${i}-reorder`]}
                />
              </div>
              <div className="flex items-center justify-between">
                <Checkbox
                  label="Active"
                  checked={variant.is_active}
                  onChange={(e) => updateVariant(variant.key, { is_active: e.target.checked })}
                />
                <button
                  type="button"
                  onClick={() => removeVariant(variant.key)}
                  disabled={variants.length === 1}
                  className="flex items-center gap-1 text-[length:var(--text-sm)] text-[var(--color-error-500)] transition-opacity hover:opacity-70 disabled:opacity-30"
                >
                  <Trash size={16} color="currentColor" />
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className={SECTION}>
        <SectionHeading
          title="Product page content"
          hint="What shoppers read on the product page. Empty fields are simply hidden."
        />
        <Input
          label="Subtitle"
          value={subtitle}
          placeholder="e.g. Alcohol-free oud attar · 6ml roll-on"
          hint="One line under the product name."
          maxLength={120}
          onChange={(e) => setSubtitle(e.target.value)}
        />
        <Input
          label="Previous price (৳)"
          type="number"
          min={0}
          step="0.01"
          value={compareAt}
          placeholder="Leave empty if it isn't discounted"
          hint="Shown struck through next to the selling price. Only use a price you actually charged before."
          onChange={(e) => setCompareAt(e.target.value)}
          error={fieldErrors.compare_at_price}
        />
        <Input
          label="Details headline"
          value={headline}
          placeholder="e.g. A deep, quiet oud for the evening"
          maxLength={120}
          onChange={(e) => setHeadline(e.target.value)}
        />
        <Textarea
          label="Details"
          value={details}
          rows={6}
          placeholder="Describe the product. Leave a blank line between paragraphs."
          hint="Shown in the Details tab. Falls back to the short description above if empty."
          onChange={(e) => setDetails(e.target.value)}
        />

        <div className="flex flex-col gap-[var(--spacing-md)]">
          <SectionHeading
            title="Specifications"
            hint="Label and value pairs, e.g. Volume — 6ml roll-on."
            action={
              <Button
                type="button"
                variant="secondary"
                size="xsmall"
                onClick={() => setSpecs((prev) => [...prev, { key: crypto.randomUUID(), label: "", value: "" }])}
              >
                <Add size={16} color="currentColor" />
                Add row
              </Button>
            }
          />
          {specs.map((sp) => (
            <div key={sp.key} className="flex items-end gap-[var(--spacing-md)]">
              <Input
                containerClassName="flex-1"
                aria-label="Specification label"
                placeholder="Label"
                value={sp.label}
                onChange={(e) =>
                  setSpecs((prev) => prev.map((x) => (x.key === sp.key ? { ...x, label: e.target.value } : x)))
                }
              />
              <Input
                containerClassName="flex-[2]"
                aria-label="Specification value"
                placeholder="Value"
                value={sp.value}
                onChange={(e) =>
                  setSpecs((prev) => prev.map((x) => (x.key === sp.key ? { ...x, value: e.target.value } : x)))
                }
              />
              <RemoveButton label="Remove row" onClick={() => setSpecs((prev) => prev.filter((x) => x.key !== sp.key))} />
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-[var(--spacing-md)]">
          <SectionHeading
            title="How to use"
            hint="Numbered steps. Leave empty to use the category's default steps."
            action={
              <Button
                type="button"
                variant="secondary"
                size="xsmall"
                onClick={() => setSteps((prev) => [...prev, { key: crypto.randomUUID(), text: "" }])}
              >
                <Add size={16} color="currentColor" />
                Add step
              </Button>
            }
          />
          {steps.map((st, i) => (
            <div key={st.key} className="flex items-end gap-[var(--spacing-md)]">
              <span className="mb-4 w-5 shrink-0 text-[length:var(--text-sm)] text-[var(--color-text-tertiary)]">
                {i + 1}.
              </span>
              <Input
                containerClassName="flex-1"
                aria-label={`Step ${i + 1}`}
                placeholder="e.g. Roll onto pulse points after wudu"
                value={st.text}
                onChange={(e) =>
                  setSteps((prev) => prev.map((x) => (x.key === st.key ? { ...x, text: e.target.value } : x)))
                }
              />
              <RemoveButton label="Remove step" onClick={() => setSteps((prev) => prev.filter((x) => x.key !== st.key))} />
            </div>
          ))}
        </div>

        <Input
          label="Returns note"
          value={returnsNote}
          placeholder="e.g. Unopened bottles, full refund"
          hint="Short line under “7-day easy returns”."
          maxLength={80}
          onChange={(e) => setReturnsNote(e.target.value)}
        />
      </section>

      <section className={SECTION}>
        <SectionHeading
          title="Search and sharing (SEO)"
          hint="How this product appears on Google and when shared. Empty fields use the product name, subtitle and cover photo."
        />
        <ProductSeoFields
          seo={seo}
          onChange={setSeo}
          fallbackTitle={name.trim()}
          fallbackDescription={subtitle.trim() || description.trim()}
          slug={slug}
          photos={images.map((i) => i.url)}
          errors={fieldErrors}
        />
      </section>

      <DrawerFooter inline={<div className="flex items-center justify-end gap-[var(--spacing-md)]">{actions}</div>}>{actions}</DrawerFooter>
    </form>
  );
}

function RemoveButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="mb-2 flex size-10 shrink-0 items-center justify-center rounded-full text-[var(--color-error-500)] transition-colors hover:bg-[var(--color-error-50)]"
    >
      <Trash size={18} color="currentColor" />
    </button>
  );
}
