import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { missingShareMetadata, shareMetadata } from "@/lib/share-metadata";
import { getWeddingBySlug } from "@/lib/wedding";
import { templates } from "@/templates";

export async function generateMetadata({ params }: PageProps<"/w/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const wedding = await getWeddingBySlug(slug);
  if (!wedding) return missingShareMetadata(slug);
  return shareMetadata(wedding);
}

export default async function WeddingPage({ params }: PageProps<"/w/[slug]">) {
  const { slug } = await params;
  const wedding = await getWeddingBySlug(slug);
  if (!wedding) notFound();
  const Template = templates[wedding.template].component;
  return <Template wedding={wedding} />;
}
