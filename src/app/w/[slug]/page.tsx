import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getWeddingBySlug } from "@/lib/wedding";
import { templates } from "@/templates";

export async function generateMetadata({ params }: PageProps<"/w/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const wedding = await getWeddingBySlug(slug);
  if (!wedding) return {};
  const { first, second } = wedding.couple;
  return {
    title: `${first.en} & ${second.en} are getting married`,
    description: `${first.en} and ${second.en} are getting married in ${wedding.city}. ${wedding.events.length} ceremonies: ${wedding.events.map((e) => e.name).join(", ")}.`,
  };
}

export default async function WeddingPage({ params }: PageProps<"/w/[slug]">) {
  const { slug } = await params;
  const wedding = await getWeddingBySlug(slug);
  if (!wedding) notFound();
  const Template = templates[wedding.template].component;
  return <Template wedding={wedding} />;
}
