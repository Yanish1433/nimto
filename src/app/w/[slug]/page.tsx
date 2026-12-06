import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getWeddingBySlug } from "@/lib/wedding";
import Sindoor from "@/templates/sindoor/Sindoor";

export async function generateMetadata({ params }: PageProps<"/w/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const wedding = getWeddingBySlug(slug);
  if (!wedding) return {};
  const { first, second } = wedding.couple;
  return {
    title: `${first.en} & ${second.en} are getting married`,
    description: `${first.en} and ${second.en} are getting married in ${wedding.city}. ${wedding.events.length} ceremonies: ${wedding.events.map((e) => e.name).join(", ")}.`,
  };
}

export default async function WeddingPage({ params }: PageProps<"/w/[slug]">) {
  const { slug } = await params;
  const wedding = getWeddingBySlug(slug);
  if (!wedding) notFound();
  return <Sindoor wedding={wedding} />;
}
