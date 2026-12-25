"use client";

import Link from "next/link";

import { useLang, useT } from "./providers";
import { categoryLabel } from "@/lib/i18n";
import { poemExcerpt } from "@/lib/utils";
import type { Poem } from "@/lib/types";

function NoteIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M9 3v10.55A4 4 0 1 0 11 17V7h6V3H9z" />
    </svg>
  );
}

export default function PoemCard({
  poem,
  hasSong = false,
}: {
  poem: Poem;
  hasSong?: boolean;
}) {
  const t = useT();
  const { lang } = useLang();
  return (
    <Link
      href={`/poems/${poem.slug}`}
      className="group flex flex-col gap-2.5 rounded-xl border border-hairline bg-paper2/50 p-5 transition-colors hover:border-accent/40 dark:border-hairline2 dark:bg-night/40"
    >
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="font-serif text-lg leading-snug text-ink group-hover:text-accent dark:text-paper2">
          {poem.title}
        </h3>
        {hasSong && (
          <span
            className="flex items-center gap-1 text-[0.7rem] font-semibold text-accent dark:text-[#c9968f]"
            title={t("poem.hasSong")}
          >
            <NoteIcon />
          </span>
        )}
      </div>
      <p className="font-serif text-sm italic leading-relaxed text-graphite dark:text-graphite2">
        {poemExcerpt(poem.text)}…
      </p>
      <p className="mt-auto flex items-center gap-2 text-xs text-faded">
        <span className="rounded-full border border-hairline px-2 py-0.5 dark:border-hairline2">
          {categoryLabel(lang, poem.category)}
        </span>
        {poem.year ? <span>{poem.year}</span> : null}
      </p>
    </Link>
  );
}
