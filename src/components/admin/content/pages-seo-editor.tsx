"use client";

import * as React from "react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ContentHeader } from "@/components/admin/content/content-header";
import { CCARD, PublishActions, PublishStatus, useContentEditor } from "@/components/admin/content/editor-kit";
import { SITE_PAGES, type SeoContent } from "@/lib/content/types";
import { cn } from "@/lib/cn";

function seoGrade(title: string, description: string) {
  if (!description) return { label: "Needs a description", tone: "warn" as const };
  if (title.length > 60 || description.length > 160) return { label: "A bit long", tone: "warn" as const };
  if (description.length < 70) return { label: "Description short", tone: "warn" as const };
  return { label: "Good", tone: "ok" as const };
}

export function PagesSeoEditor({ state }: { state: { working: SeoContent; live: SeoContent; hasDraft: boolean; publishedAt: string | null; publishedBy: string | null } }) {
  const ed = useContentEditor("seo", state);
  const v = ed.value as SeoContent;
  const [open, setOpen] = React.useState<string | null>(null);
  const setPage = (path: string, patch: Partial<{ title: string; description: string }>) => {
    const cur = v[path] ?? { title: "", description: "" };
    const next = { ...cur, ...patch };
    const copy = { ...v };
    if (!next.title.trim() && !next.description.trim()) delete copy[path];
    else copy[path] = next;
    ed.setValue(copy);
  };

  return (
    <>
      <ContentHeader
        title="Pages & SEO"
        subtitle="How each page appears in Google and when shared. Page text itself is edited with the developer."
        active="pages"
        actions={<PublishActions ed={ed} label="SEO" />}
      />
      <PublishStatus ed={ed} publishedAt={state.publishedAt} publishedBy={state.publishedBy} />
      <section className={cn(CCARD, "p-0")}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left">
            <thead className="bg-[var(--color-bg-secondary)] text-[length:var(--text-xs)] text-[var(--color-text-secondary)]">
              <tr>
                <th className="px-[var(--spacing-xl)] py-2.5 font-medium">Page</th>
                <th className="px-3 py-2.5 font-medium">Type</th>
                <th className="px-3 py-2.5 font-medium">Search title</th>
                <th className="px-3 py-2.5 font-medium">SEO</th>
                <th className="px-[var(--spacing-xl)] py-2.5" />
              </tr>
            </thead>
            <tbody className="text-[length:var(--text-sm)]">
              {SITE_PAGES.map((p) => {
                const o = v[p.path];
                const title = o?.title?.trim() || p.defaultTitle;
                const description = o?.description?.trim() || p.defaultDescription;
                const g = seoGrade(title, description);
                const isOpen = open === p.path;
                return (
                  <React.Fragment key={p.path}>
                    <tr className="border-t border-[var(--color-border-default)]">
                      <td className="px-[var(--spacing-xl)] py-3">
                        <p className="font-medium">{p.name}</p>
                        <Link href={p.path} target="_blank" className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)] hover:underline">miroon.example.com{p.path === "/" ? "" : p.path}</Link>
                      </td>
                      <td className="px-3 py-3 text-[var(--color-text-secondary)]">{p.type}</td>
                      <td className="max-w-[260px] truncate px-3 py-3">{title}{o?.title && <span className="ml-1 text-[length:var(--text-xs)] text-[var(--color-brand-text)]">· custom</span>}</td>
                      <td className="px-3 py-3">
                        <span className={cn("rounded-full px-2 py-0.5 text-[length:var(--text-xs)] font-medium", g.tone === "ok" ? "bg-[var(--color-success-100)] text-[var(--color-success-900)]" : "bg-[var(--color-warning-100)] text-[var(--color-warning-800)]")}>{g.label}</span>
                      </td>
                      <td className="px-[var(--spacing-xl)] py-3 text-right">
                        <button type="button" onClick={() => setOpen(isOpen ? null : p.path)} className="text-[length:var(--text-sm)] font-medium text-[var(--color-brand-text)] hover:underline">
                          {isOpen ? "Close" : "Edit"}
                        </button>
                      </td>
                    </tr>
                    {isOpen && (
                      <tr className="bg-[var(--color-bg-secondary)]">
                        <td colSpan={5} className="px-[var(--spacing-xl)] py-[var(--spacing-lg)]">
                          <div className="grid grid-cols-1 gap-[var(--spacing-lg)] lg:grid-cols-2">
                            <div className="flex flex-col gap-[var(--spacing-md)]">
                              <Input label="Search title" value={o?.title ?? ""} placeholder={p.defaultTitle} onChange={(e) => setPage(p.path, { title: e.target.value })} error={ed.errors[`${p.path}.title`]} hint={`${(o?.title ?? "").length}/70 · empty = ${p.defaultTitle}`} maxLength={70} />
                              <Textarea label="Meta description" rows={3} value={o?.description ?? ""} placeholder={p.defaultDescription || "Uses the page's intro"} onChange={(e) => setPage(p.path, { description: e.target.value })} error={ed.errors[`${p.path}.description`]} hint={`${(o?.description ?? "").length}/170 · aim for 110–160`} maxLength={170} />
                            </div>
                            <div className="flex flex-col gap-1 rounded-[var(--radius-2xl)] bg-[var(--color-bg-primary)] p-4" aria-label="Search preview">
                              <span className="text-[13px] text-[#4d5156]">miroon.example.com{p.path === "/" ? "" : ` › ${p.path.slice(1)}`}</span>
                              <span className="line-clamp-1 text-[18px] text-[#1a0dab]">{title}</span>
                              <span className="line-clamp-2 text-[14px] text-[#4d5156]">{description || "Google picks text from the page when there's no description."}</span>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="border-t border-[var(--color-border-default)] px-[var(--spacing-xl)] py-3 text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
          Product pages have their own SEO fields in Products. Page wording and layout are built into the site — ask your developer to change them.
        </p>
      </section>
    </>
  );
}
