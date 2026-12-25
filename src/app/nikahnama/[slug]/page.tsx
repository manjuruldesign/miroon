import type { Metadata } from "next";
import { PrintDesignPage, printDesignMetadata } from "@/components/storefront/custom-frames/print-design-page";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return printDesignMetadata("nikahnama", slug, "ডিজাইন বেছে নিন, বর-কনের নাম আর তারিখ লিখে দিন, আমরা প্রিন্ট করে পৌঁছে দেব।");
}

export default async function NikahnamaDesignPage({ params }: Props) {
  const { slug } = await params;
  return <PrintDesignPage kind="nikahnama" slug={slug} />;
}
