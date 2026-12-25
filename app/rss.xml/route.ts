import { getSettings, getSongs } from "@/lib/data";
import { SITE_URL } from "@/lib/constants";

export const dynamic = "force-dynamic";

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function absUrl(u: string): string {
  if (u.startsWith("http://") || u.startsWith("https://")) return u;
  return `${SITE_URL}${u.startsWith("/") ? "" : "/"}${u}`;
}

export async function GET() {
  const [songs, settings] = await Promise.all([getSongs(), getSettings()]);

  const items = songs
    .map((s) => {
      const poemNote = s.sunoStyle ? `Стиль: ${s.sunoStyle}` : "";
      return `    <item>
      <title>${esc(s.title)}</title>
      <link>${SITE_URL}/songs</link>
      <guid isPermaLink="false">${esc(s.id)}</guid>
      <pubDate>${new Date(s.createdAt).toUTCString()}</pubDate>
      <description>Автор стихов: ${esc(settings.authorName)}.${poemNote ? " " + esc(poemNote) : ""}</description>
      <itunes:duration>${s.duration ?? 0}</itunes:duration>
      <enclosure url="${esc(absUrl(s.audioUrl))}" length="${s.sizeBytes || 1024}" type="audio/mp4" />
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd">
  <channel>
    <title>${esc(settings.authorName)} — песни</title>
    <link>${SITE_URL}</link>
    <language>ru</language>
    <description>Песни на стихи. Автор стихов: ${esc(settings.authorName)}.</description>
${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=60",
    },
  });
}
