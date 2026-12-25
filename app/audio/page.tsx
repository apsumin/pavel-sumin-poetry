import { getPoems, getSongs } from "@/lib/data";
import VoiceConsole from "@/components/voice-console";

export const revalidate = 60;

export const metadata = {
  title: "Голосовая версия",
  robots: { index: false, follow: false },
};

export default async function AudioPage() {
  const [songs, poems] = await Promise.all([getSongs(), getPoems()]);
  return (
    <div className="-mx-4 min-h-[80vh] bg-ink2 px-5 py-10 text-paper2 sm:rounded-2xl sm:px-8">
      <VoiceConsole songs={songs} poems={poems} />
    </div>
  );
}
