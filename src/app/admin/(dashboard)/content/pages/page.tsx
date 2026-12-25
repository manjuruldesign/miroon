import { getContentState } from "@/lib/content/admin";
import { PagesSeoEditor } from "@/components/admin/content/pages-seo-editor";

export default async function PagesSeoPage() {
  const state = await getContentState("seo");
  return (
    <div className="flex flex-col gap-[var(--spacing-xl)]">
      <PagesSeoEditor state={state} />
    </div>
  );
}
