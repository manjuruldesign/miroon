import type { Metadata } from "next";
import { PrintGalleryPage, printGalleryMetadata, type PrintGalleryCopy } from "@/components/storefront/custom-frames/print-gallery-page";

const COPY: PrintGalleryCopy = {
  description: "সমাপনী, হিফজ আর বিশেষ দিনের হাদিয়া: ডিজাইন বেছে নিন, নামগুলো লিখে দিন, আমরা ফ্রেমে বাঁধিয়ে পৌঁছে দেব।",
  heading: "স্মরণীয় দিনের হাদিয়া, প্রিয় মানুষের নামে",
  intro:
    "দাওরা, হিফজ বা স্নাতক সমাপনী, কিংবা পরিবারের বিশেষ কোনো দিন। ডিজাইন বেছে নিন, নামগুলো লিখে দিন। প্রিন্টের আগে আমরা WhatsApp-এ প্রিভিউ পাঠাব, আপনি ঠিক বললে তবেই ফ্রেমে বাঁধাই।",
  gridHint: "প্রতিটি দাম এক ফ্রেমের। যতগুলো নাম, ততগুলো ফ্রেম।",
};

export function generateMetadata(): Promise<Metadata> {
  return printGalleryMetadata("frame", COPY);
}

export default function CustomFramesPage() {
  return <PrintGalleryPage kind="frame" copy={COPY} />;
}
