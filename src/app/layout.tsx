import { isDemoMode } from "@/lib/demo/mode";
import type { Metadata } from "next";
import localFont from "next/font/local";
import { Baloo_Da_2 } from "next/font/google";
import "./globals.css";
import { getStoreConfigCached } from "@/lib/settings/store";
import { sharingImageFor } from "@/lib/content/store";
import { StoreConfigProvider } from "@/components/storefront/store-config";
import { sslConfig } from "@/lib/payments/sslcommerz";

// Google Sans Flex — variable font (ROND, opsz, slnt, wdth, wght axes),
// self-hosted from the licensed file under src/fonts. Replaces the earlier
// system-font fallback noted in globals.css.
const googleSansFlex = localFont({
  src: "../fonts/GoogleSansFlex-Variable.ttf",
  variable: "--font-google-sans-flex",
  display: "swap",
  weight: "100 900",
});

// Google Sans Flex has no Bangla glyphs, so Bangla text falls through to Baloo Da 2
// (Latin text, prices and the MIROON name keep Google Sans Flex).
const balooDa = Baloo_Da_2({
  subsets: ["bengali"],
  weight: ["400", "500", "600"],
  variable: "--font-bangla",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const img = await sharingImageFor();
  return {
    metadataBase: new URL("https://miroon.example.com"),
    title: "MIROON | পাঞ্জাবি, ঘড়ি, আতর ও গিফট বক্স",
    description: "পাঞ্জাবি, ঘড়ি, আতর আর গিফট বক্স। সারা বাংলাদেশে ক্যাশ অন ডেলিভারি।",
    // Default link-preview image from Content → Social sharing. No og:title here, so pages
    // without their own sharing tags fall back to their <title>.
    openGraph: {
      type: "website",
      siteName: "MIROON",
      locale: "bn_BD",
      images: img ? [{ url: img.image_url, alt: img.image_alt }] : undefined,
    },
    twitter: { card: img ? "summary_large_image" : "summary", images: img ? [img.image_url] : undefined },
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const cached = await getStoreConfigCached();
  // Online payment shows at checkout only when it's switched on and the gateway credentials are on the server.
  const online = cached.payments.online;
  const storeConfig = { ...cached, payments: { ...cached.payments, online: { ...online, enabled: !!online?.enabled && sslConfig().configured } } };
  return (
    <html lang="bn" className={`h-full antialiased ${googleSansFlex.variable} ${balooDa.variable}`}>
      <body className="min-h-full flex flex-col font-sans">
        {isDemoMode() ? (
          <div className="bg-[#181b25] px-4 py-1.5 text-center text-xs text-white">
            Portfolio demo with sample data. Nothing is saved. Admin at /admin, any email and password.
          </div>
        ) : null}
        <StoreConfigProvider value={storeConfig}>{children}</StoreConfigProvider>
      </body>
    </html>
  );
}
