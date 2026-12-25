"use client";

import { useEffect, useState } from "react";

type TocItem = { id: string; label: string };

/** "In this article" (scroll-spy) + Share, sticky beside the article on desktop. */
export function ArticleAside({ toc, title }: { toc: TocItem[]; title: string }) {
  const [active, setActive] = useState(toc[0]?.id ?? "");
  const [copied, setCopied] = useState(false);
  const [url, setUrl] = useState("");

  useEffect(() => {
    // Read after mount so server and client markup match.
    const id = requestAnimationFrame(() => setUrl(window.location.href.split("#")[0]));
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    const els = toc.map((t) => document.getElementById(t.id)).filter(Boolean) as HTMLElement[];
    if (els.length === 0) return;
    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (vis[0]) setActive(vis[0].target.id);
      },
      { rootMargin: "-100px 0px -65% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [toc]);

  const enc = encodeURIComponent;
  const shareBtn =
    "inline-flex h-14 items-center rounded-full border border-[#e1e4ea] px-5 text-sm font-medium leading-5 tracking-[-0.1px] text-[#181b25] transition-colors hover:bg-[#f5f7fa]";

  return (
    <aside className="flex w-full flex-col gap-6 lg:sticky lg:top-28 lg:w-[260px] lg:shrink-0 lg:self-start">
      {toc.length > 0 && (
        <nav aria-label="In this article" className="hidden flex-col gap-0.5 lg:flex">
          <p className="pb-2 text-sm font-medium leading-5 tracking-[-0.1px] text-[#717784]">In this article</p>
          {toc.map((t) => {
            const on = t.id === active;
            return (
              <a
                key={t.id}
                href={`#${t.id}`}
                onClick={() => setActive(t.id)}
                aria-current={on ? "location" : undefined}
                className={`border-l-2 py-2 pl-[14px] text-sm leading-5 tracking-[-0.1px] transition-colors ${
                  on
                    ? "border-[var(--color-brand-background,#89122e)] font-medium text-[#750d2e]"
                    : "border-[#f2f5f8] text-[#525866] hover:text-[#181b25]"
                }`}
              >
                {t.label}
              </a>
            );
          })}
        </nav>
      )}

      <div className="flex flex-col gap-[10px]">
        <p className="text-sm font-medium leading-5 tracking-[-0.1px] text-[#717784]">Share</p>
        <div className="flex flex-wrap gap-2">
          <a
            className={shareBtn}
            href={url ? `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}` : "#"}
            target="_blank"
            rel="noopener noreferrer"
          >
            Facebook
          </a>
          <a
            className={shareBtn}
            href={url ? `https://wa.me/?text=${enc(`${title} ${url}`)}` : "#"}
            target="_blank"
            rel="noopener noreferrer"
          >
            WhatsApp
          </a>
          <button
            type="button"
            className={shareBtn}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(url || window.location.href);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              } catch {
                /* clipboard unavailable */
              }
            }}
          >
            {copied ? "Link copied" : "Copy link"}
          </button>
        </div>
      </div>
    </aside>
  );
}
