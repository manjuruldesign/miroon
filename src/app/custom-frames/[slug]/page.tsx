import type { Metadata } from "next";
import { PrintDesignPage, printDesignMetadata } from "@/components/storefront/custom-frames/print-design-page";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return printDesignMetadata("frame", slug, "ডিজাইন বেছে নিন, নামগুলো লিখে দিন, আমরা ফ্রেমে বাঁধিয়ে পৌঁছে দেব।");
}

export default async function FrameDesignPage({ params }: Props) {
  const { slug } = await params;
  return <PrintDesignPage kind="frame" slug={slug} />;
}
