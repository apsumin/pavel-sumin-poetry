"use client";

import Link from "next/link";

import Monogram from "./monogram";
import PoemCard from "./poem-card";
import { useT } from "./providers";
import type { Poem, Settings } from "@/lib/types";

export default function HomeView({
  settings,
  poems,
  songsCount,
  poemsWithSongs,
}: {
  settings: Settings;
  poems: Poem[];
  songsCount: number;
  poemsWithSongs: Record<string, boolean>;
}) {
  const t = useT();
  const recent = poems.slice(0, 3);

  return (
    <div className="flex flex-col items-center">
      {/* hero */}
      <section className="flex flex-col items-center text-center">
        {settings.portraitPath ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={settings.portraitPath}
            alt={settings.authorName}
            className="h-28 w-28 rounded-full border border-hairline object-cover ring-4 ring-paper2 dark:border-hairline2 dark:ring-night"
          />
        ) : (
          <Monogram size={112} className="text-ink dark:text-paper2" />
        )}
        <p className="mt-6 text-xs font-bold uppercase tracking-[0.2em] text-faded">
          {t("home.kicker")}
        </p>
        <h1 className="mt-3 font-serif text-4xl tracking-tight text-ink dark:text-paper2 sm:text-5xl">
          {settings.authorName}
        </h1>
        <p className="mt-2 font-serif text-lg italic text-graphite dark:text-graphite2">
          {settings.subtitle}
        </p>

        <Link
          href="/songs"
          className="mt-8 rounded-lg bg-accent px-8 py-3.5 text-base font-semibold text-paper transition-opacity hover:opacity-90 dark:text-paper2"
        >
          {t("home.cta")}
        </Link>
        <Link
          href="/audio"
          className="mt-4 max-w-md rounded-md text-xs leading-relaxed text-faded underline decoration-hairline underline-offset-4 hover:text-accent dark:decoration-hairline2"
        >
          {t("home.voiceHint")} →
        </Link>

        <p className="mt-10 text-sm tabular-nums text-graphite dark:text-graphite2">
          {t("home.stats", { poems: poems.length, songs: songsCount })}
        </p>
      </section>

      {/* recent poems */}
      {recent.length > 0 && (
        <section className="mt-16 w-full" aria-labelledby="recent-poems">
          <div className="mb-5 flex items-baseline justify-between border-b border-hairline pb-2 dark:border-hairline2">
            <h2 id="recent-poems" className="font-serif text-xl text-ink dark:text-paper2">
              {t("home.recent")}
            </h2>
            <Link
              href="/poems"
              className="text-sm text-graphite underline decoration-hairline underline-offset-4 hover:text-accent dark:text-graphite2 dark:decoration-hairline2"
            >
              {t("home.allPoems")} →
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recent.map((p) => (
              <PoemCard key={p.id} poem={p} hasSong={poemsWithSongs[p.id]} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
