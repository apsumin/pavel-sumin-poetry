import { getPoems, getSongs } from "@/lib/data";
import PoemsIndex from "@/components/poems-index";

export const revalidate = 60;

export const metadata = {
  title: "Стихи",
};

export default async function PoemsPage() {
  const [poems, songs] = await Promise.all([getPoems(), getSongs()]);
  const poemsWithSongs: Record<string, boolean> = {};
  for (const s of songs) {
    if (s.poemId) poemsWithSongs[s.poemId] = true;
  }
  return <PoemsIndex poems={poems} poemsWithSongs={poemsWithSongs} />;
}
