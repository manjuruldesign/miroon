import Image from "next/image";

/**
 * Split-screen auth layout — Figma "English/Signup/Default" and
 * "English/Signin/Default" (nodes 4010:15235 / 4035:6347).
 *
 * Left: full-bleed product still life (rounded 24px), shared by sign-up and sign-in.
 * Right: centered 480px form card.
 */
export function SplitAuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen w-full items-center bg-white">
      <div className="hidden h-screen flex-1 items-center justify-center p-6 lg:flex">
        <div className="relative h-full w-full overflow-hidden rounded-[var(--radius-3xl,24px)]">
          <Image
            src="/auth-hero.webp"
            alt="মেরুন MIROON পাঞ্জাবি, ঘড়ি আর গিফট বক্স"
            fill
            sizes="50vw"
            className="object-cover object-bottom"
            priority
          />
          {/* Figma "Forms and Content" (4035:6349): headline over the still life */}
          <div aria-hidden className="absolute inset-x-0 top-0 h-2/5 bg-gradient-to-b from-[rgba(40,4,16,0.55)] to-transparent" />
          <div className="relative flex flex-col gap-3 px-10 pt-10 tracking-[-0.1px] text-white xl:px-[60px] xl:pr-[70px] xl:pt-[60px]">
            <h2 className="max-w-[560px] text-[28px] font-medium leading-9 xl:text-4xl xl:leading-[44px]">
              জুম্মা থেকে ঈদ, <br className="hidden xl:block" />
              আপনার পরিপাটি সাজ।
            </h2>
            <p className="max-w-[540px] text-base leading-6 opacity-80 xl:text-lg xl:leading-7">
              রুচি আর বিশ্বাসে গড়া, যত্নে বাছাই করা প্রতিটি সংগ্রহ।
            </p>
          </div>
        </div>
      </div>
      <div className="flex min-h-screen flex-1 items-center justify-center px-4 py-10 sm:px-6">
        <div className="flex w-full max-w-[480px] flex-col items-center gap-8 rounded-[32px] bg-white px-4 pt-10 pb-8 sm:px-8">
          {children}
        </div>
      </div>
    </main>
  );
}
