import { getPoems, getSettings, getSongs } from "@/lib/data";
import HomeView from "@/components/home-view";

export const revalidate = 10;

export default async function HomePage() {
  const [settings, poems, songs] = await Promise.all([
    getSettings(),
    getPoems(),
    getSongs(),
  ]);
  const poemsWithSongs: Record<string, boolean> = {};
  for (const s of songs) {
    if (s.poemId) poemsWithSongs[s.poemId] = true;
  }

  return (
    <HomeView
      settings={settings}
      poems={poems}
      songsCount={songs.length}
      poemsWithSongs={poemsWithSongs}
    />
  );
}
