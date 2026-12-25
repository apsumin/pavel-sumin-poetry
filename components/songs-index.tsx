"use client";

import Link from "next/link";

import AudioPlayer from "./audio-player";
import SongRecipe from "./song-recipe";
import { usePlayer } from "./player-provider";
import { useT } from "./providers";
import { fmtDuration } from "@/lib/utils";
import type { Poem, Song } from "@/lib/types";

export default function SongsIndex({
  songs,
  poems,
}: {
  songs: Song[];
  poems: Poem[];
}) {
  const t = useT();
  const player = usePlayer();

  const poemById = new Map(poems.map((p) => [p.id, p]));

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="font-serif text-3xl text-ink dark:text-paper2">
          {t("songs.title")}
        </h1>
        {songs.length > 0 && (
          <button
            type="button"
            onClick={() => player.playAll(songs)}
            className="flex items-center gap-2 rounded-lg border border-accent/60 px-5 py-2 text-sm font-semibold text-accent transition-colors hover:bg-accent/10 dark:border-[#c9968f]/50 dark:text-[#c9968f]"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M8 5.5v13l11-6.5L8 5.5z" />
            </svg>
            {t("songs.playAll")}
          </button>
        )}
      </div>

      {songs.length === 0 ? (
        <p className="mt-10 text-center text-sm text-faded">
          {t("songs.empty")}
        </p>
      ) : (
        <ol className="mt-6 divide-y divide-hairline dark:divide-hairline2">
          {songs.map((song, i) => {
            const poem = song.poemId ? poemById.get(song.poemId) : null;
            return (
              <li key={song.id} className="py-4">
                <div className="flex items-center gap-4">
                  <span className="w-6 shrink-0 text-right text-sm tabular-nums text-faded">
                    {i + 1}.
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <h2 className="font-serif text-lg leading-snug text-ink dark:text-paper2">
                        {song.title}
                      </h2>
                      {poem && (
                        <Link
                          href={`/poems/${poem.slug}`}
                          className="text-xs text-graphite underline decoration-hairline underline-offset-4 hover:text-accent dark:text-graphite2 dark:decoration-hairline2"
                        >
                          {t("songs.basedOn")} «{poem.title}»
                        </Link>
                      )}
                    </div>
                    {song.sunoStyle && (
                      <p className="mt-0.5 truncate text-xs italic text-faded">
                        {song.sunoStyle}
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 text-xs tabular-nums text-faded">
                    {fmtDuration(song.duration)}
                  </span>
                  <AudioPlayer song={song} variant="row" />
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-4 pl-10">
                  <SongRecipe song={song} />
                  <a
                    href={song.audioUrl}
                    download
                    className="text-xs text-faded underline decoration-hairline underline-offset-4 hover:text-accent dark:decoration-hairline2"
                  >
                    {t("songs.download")}
                  </a>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {songs.length > 0 && (
        <p className="mt-10 border-t border-hairline pt-4 text-center text-xs text-faded dark:border-hairline2">
          {t("songs.podcastHint")}{" "}
          <a
            href="/rss.xml"
            className="font-semibold text-accent underline underline-offset-4 dark:text-[#c9968f]"
          >
            {t("songs.rss")}
          </a>
        </p>
      )}
    </div>
  );
}
