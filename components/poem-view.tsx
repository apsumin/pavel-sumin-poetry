"use client";

import Link from "next/link";

import AudioPlayer from "./audio-player";
import SongRecipe from "./song-recipe";
import { useLang, useT } from "./providers";
import { categoryLabel } from "@/lib/i18n";
import type { Poem, Song } from "@/lib/types";

export default function PoemView({
  poem,
  song,
}: {
  poem: Poem;
  song?: Song | null;
}) {
  const t = useT();
  const { lang } = useLang();

  return (
    <article className="mx-auto max-w-[42rem]">
      <Link
        href="/poems"
        className="text-sm text-faded underline decoration-hairline underline-offset-4 hover:text-accent dark:decoration-hairline2"
      >
        ← {t("poem.back")}
      </Link>

      <header className="mt-6 text-center">
        <p className="flex items-center justify-center gap-2 text-xs text-faded">
          <span className="rounded-full border border-hairline px-2 py-0.5 dark:border-hairline2">
            {categoryLabel(lang, poem.category)}
          </span>
          {poem.year ? <span>{poem.year}</span> : null}
        </p>
        <h1 className="mt-3 font-serif text-3xl leading-tight text-ink dark:text-paper2 sm:text-4xl">
          {poem.title}
        </h1>
        {poem.dedication && (
          <p className="mt-2 font-serif text-sm italic text-graphite dark:text-graphite2">
            {poem.dedication}
          </p>
        )}
      </header>

      <div className="poem-body mx-auto mt-8 max-w-[34rem] text-center text-ink dark:text-paper2">
        {poem.text}
      </div>

      <div className="mt-12 flex justify-center gap-3 text-faded" aria-hidden="true">
        <span>·</span>
        <span>·</span>
        <span>·</span>
      </div>

      {song && song.audioUrl ? (
        <section className="mt-8 space-y-4" aria-labelledby="poem-song">
          <h2
            id="poem-song"
            className="text-center font-serif text-lg text-ink dark:text-paper2"
          >
            {t("poem.hasSong")}
          </h2>
          <AudioPlayer song={song} variant="full" />
          <SongRecipe song={song} />
        </section>
      ) : (
        <p className="mt-8 text-center text-sm italic text-faded">
          {t("poem.noSongYet")}
        </p>
      )}
    </article>
  );
}
