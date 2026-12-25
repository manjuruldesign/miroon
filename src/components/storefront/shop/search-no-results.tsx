"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CloseCircle, SearchNormal1 } from "@/lib/iconsax";

/** Figma "Search page — No results" (4043:29149). */
export function SearchNoResults({ query }: { query: string }) {
  const router = useRouter();
  const [value, setValue] = useState(query);

  return (
    <div className="flex min-h-[640px] w-full flex-col items-center gap-16 px-5 pb-28 pt-6 md:px-10 md:pt-10 lg:min-h-[780px] lg:justify-between lg:px-20 lg:pb-[200px]">
      <div className="flex w-full flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex min-w-0 flex-col gap-1 tracking-[-0.1px]">
          <nav aria-label="Breadcrumb" className="whitespace-pre text-sm leading-5 text-[#717784]">
            <Link href="/" className="hover:text-[#181b25]">
              হোম
            </Link>
            {"  /  "}
            <span aria-current="page">খোঁজ</span>
          </nav>
          <h1 className="text-2xl font-medium leading-8 text-[#181b25]">Search results for “{query}”</h1>
        </div>
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            const q = value.trim();
            router.push(q ? `/search?q=${encodeURIComponent(q)}` : "/search");
          }}
          className="flex h-14 w-full items-center gap-2.5 rounded-full border-[1.5px] border-[#89122e] pl-5 pr-2 md:w-[440px]"
        >
          <SearchNormal1 size={20} variant="Linear" color="#525866" />
          <input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            aria-label="পণ্য খুঁজুন"
            placeholder="পণ্য খুঁজুন..."
            className="min-w-0 flex-1 bg-transparent text-base leading-6 tracking-[-0.1px] text-[#181b25] outline-none placeholder:text-[#99a0ae]"
          />
          {value && (
            <button type="button" aria-label="মুছে ফেলুন" onClick={() => setValue("")} className="text-[#525866] hover:text-[#181b25]">
              <CloseCircle size={20} variant="Linear" color="currentColor" />
            </button>
          )}
        </form>
      </div>

      <div className="flex w-full max-w-[442px] flex-col items-center gap-4 text-center">
        <Image src="/illustrations/no-results.svg" alt="" width={240} height={180} priority />
        <div className="flex flex-col items-center gap-2 tracking-[-0.1px]">
          <p className="text-2xl font-medium leading-8 text-[#181b25]">No results for “{query}”</p>
          <p className="text-base leading-6 text-[#525866]">বানান দেখে নিন, অথবা আরেকটু সাধারণ শব্দ দিয়ে খুঁজুন।</p>
        </div>
        <div className="flex w-full flex-col gap-3 pt-3 sm:flex-row">
          <Link
            href="/search"
            className="flex flex-1 items-center justify-center h-14 whitespace-nowrap rounded-full border border-[#e1e4ea] bg-white px-5 text-base font-medium leading-6 tracking-[-0.1px] text-[#181b25] shadow-[inset_0px_-2px_0px_0px_rgba(0,0,0,0.05)] transition-colors hover:bg-[#f5f7fa]"
          >
            মুছে ফেলুন
          </Link>
          <Link
            href="/search"
            className="flex flex-1 items-center justify-center h-14 whitespace-nowrap rounded-full bg-[#89122e] px-5 text-base font-medium leading-6 tracking-[-0.1px] text-white transition-colors hover:bg-[#750d2e]"
          >
            সব পণ্য দেখুন
          </Link>
        </div>
      </div>
    </div>
  );
}
