import { MiroonLogo } from "@/components/icons";
import Link from "next/link";

/**
 * Centered single-column auth layout — Figma "Header" (80h, small logo) +
 * "Main Container" pattern shared by Signup/Verify Email, Forgot
 * password/Verify Email, Request Email, Create New Password, and Success
 * (nodes 4023:6029, 4026:17779, 4039:6347/6427/6532).
 */
export function CenteredAuthLayout({
  children,
  maxWidthClassName = "max-w-[480px]",
}: {
  children: React.ReactNode;
  maxWidthClassName?: string;
}) {
  return (
    <main className="flex min-h-screen w-full flex-col items-center bg-white">
      <header className="flex h-20 w-full shrink-0 items-center justify-center bg-white px-6 sm:px-16">
        <Link href="/" aria-label="MIROON হোম">
          <MiroonLogo height={28} />
        </Link>
      </header>
      <div className="flex w-full flex-1 items-center justify-center px-4 py-10 sm:px-6">
        <div className={`flex w-full ${maxWidthClassName} flex-col items-center gap-8`}>
          {children}
        </div>
      </div>
    </main>
  );
}

export function FeaturedIcon({
  children,
  tone = "brand",
}: {
  children: React.ReactNode;
  tone?: "brand" | "success";
}) {
  return (
    <div
      className={
        "relative flex size-14 shrink-0 items-center justify-center rounded-full " +
        (tone === "success" ? "bg-[#ebf8cc]" : "bg-[var(--color-brand-50,#fdf1f4)]")
      }
    >
      {children}
    </div>
  );
}
