import { getContentState } from "@/lib/content/admin";
import { getPickerOptions } from "@/lib/content/options";
import { HomepageEditor } from "@/components/admin/content/homepage-editor";

export default async function HomepageContentPage() {
  const [state, opts] = await Promise.all([getContentState("homepage"), getPickerOptions()]);
  return (
    <div className="flex flex-col gap-[var(--spacing-xl)]">
      <HomepageEditor state={state} products={opts.products} categories={opts.categories} media={opts.media} />
    </div>
  );
}
