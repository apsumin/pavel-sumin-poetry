import { notFound } from "next/navigation";
import type { Metadata } from "next";

import { getPoemBySlug, getSongs } from "@/lib/data";
import { poemExcerpt } from "@/lib/utils";
import PoemView from "@/components/poem-view";

export const revalidate = 60;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const poem = await getPoemBySlug(slug);
  if (!poem) return { title: "Стих не найден" };
  return {
    title: poem.title,
    description: `Стих Павла Сумина. ${poemExcerpt(poem.text, 120)}`,
    openGraph: {
      title: `${poem.title} — Павел Сумин`,
      description: poemExcerpt(poem.text, 160),
    },
  };
}

export default async function PoemPage({ params }: Props) {
  const { slug } = await params;
  const [poem, songs] = await Promise.all([getPoemBySlug(slug), getSongs()]);
  if (!poem) notFound();

  const song = songs.find((s) => s.poemId === poem.id) ?? null;
  return <PoemView poem={poem} song={song} />;
}
