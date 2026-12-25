import type { Metadata } from "next";
import { PrintGalleryPage, printGalleryMetadata, type PrintGalleryCopy } from "@/components/storefront/custom-frames/print-gallery-page";

const COPY: PrintGalleryCopy = {
  description: "বিয়ের দিনের স্মৃতি ধরে রাখুন: ডিজাইন বেছে নিন, বর-কনের নাম আর তারিখ লিখে দিন, আমরা প্রিন্ট করে পৌঁছে দেব।",
  heading: "নতুন জীবনের শুরু, সুন্দর করে লেখা থাকুক",
  intro:
    "নিজেদের জন্য, কিংবা নবদম্পতিকে হাদিয়া দিতে। ডিজাইন বেছে নিন, বর-কনের নাম আর বিয়ের তারিখ লিখে দিন। প্রিন্টের আগে আমরা WhatsApp-এ প্রিভিউ পাঠাব, আপনি ঠিক বললে তবেই প্রিন্ট।",
  gridHint: "প্রতিটি দাম এক কপির। চাইলে একাধিক কপি নিতে পারেন।",
  note: "এটি স্মারক হিসেবে রাখার নিকাহনামা। সরকারি কাবিননামা কাজী অফিস থেকেই নিতে হয়।",
};

export function generateMetadata(): Promise<Metadata> {
  return printGalleryMetadata("nikahnama", COPY);
}

export default function NikahnamaPage() {
  return <PrintGalleryPage kind="nikahnama" copy={COPY} />;
}
