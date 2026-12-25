"use client";

import CopyButton from "./copy-button";
import { useT } from "./providers";
import type { Song } from "@/lib/types";

/**
 * "How this song was made" — the preserved Suno recipe:
 * style prompt + lyrics with metatags, with copy buttons so any listener can
 * reuse the recipe in Suno to create their own version of the song.
 */
export default function SongRecipe({ song }: { song: Song }) {
  const t = useT();
  if (!song.sunoStyle && !song.sunoLyrics) return null;

  return (
    <details className="group rounded-xl border border-hairline dark:border-hairline2">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-3.5 text-sm font-semibold text-graphite transition-colors hover:text-accent dark:text-graphite2">
        <span>{t("poem.recipe")}</span>
        <span
          aria-hidden="true"
          className="text-xs text-faded transition-transform group-open:rotate-180"
        >
          ▼
        </span>
      </summary>
      <div className="space-y-5 border-t border-hairline px-5 py-4 dark:border-hairline2">
        {song.sunoStyle && (
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-faded">
                {t("poem.recipe.style")}
              </h3>
              <CopyButton text={song.sunoStyle} label={t("poem.recipe.style")} />
            </div>
            <p className="rounded-lg bg-paper2 px-4 py-3 text-sm leading-relaxed text-graphite dark:bg-night dark:text-graphite2">
              {song.sunoStyle}
            </p>
          </div>
        )}
        {song.sunoLyrics && (
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-faded">
                {t("poem.recipe.lyrics")}
              </h3>
              <CopyButton text={song.sunoLyrics} label={t("poem.recipe.lyrics")} />
            </div>
            <pre className="max-h-72 overflow-y-auto whitespace-pre-wrap rounded-lg bg-paper2 px-4 py-3 font-serif text-sm leading-relaxed text-graphite dark:bg-night dark:text-graphite2">
              {song.sunoLyrics}
            </pre>
          </div>
        )}
        <p className="text-xs leading-relaxed text-faded">
          {t("poem.recipe.note")}
        </p>
      </div>
    </details>
  );
}
