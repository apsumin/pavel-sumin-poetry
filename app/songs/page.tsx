import { getPoems, getSongs } from "@/lib/data";
import SongsIndex from "@/components/songs-index";

export const revalidate = 60;

export const metadata = {
  title: "Песни",
};

export default async function SongsPage() {
  const [songs, poems] = await Promise.all([getSongs(), getPoems()]);
  return <SongsIndex songs={songs} poems={poems} />;
}
