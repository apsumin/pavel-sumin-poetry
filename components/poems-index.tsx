"use client";

import { useState } from "react";

import PoemCard from "./poem-card";
import { useLang, useT } from "./providers";
import { categoryLabel } from "@/lib/i18n";
import type { Poem } from "@/lib/types";

const CATEGORY_ORDER = [
  "philosophy",
  "love",
  "daughters",
  "sons",
  "humor",
  "other",
] as const;

export default function PoemsIndex({
  poems,
  poemsWithSongs,
}: {
  poems: Poem[];
  poemsWithSongs: Record<string, boolean>;
}) {
  const t = useT();
  const { lang } = useLang();
  const [category, setCategory] = useState<string>("all");

  const present = CATEGORY_ORDER.filter((c) =>
    poems.some((p) => p.category === c)
  );
  const filtered =
    category === "all" ? poems : poems.filter((p) => p.category === category);

  return (
    <div>
      <h1 className="font-serif text-3xl text-ink dark:text-paper2">
        {t("nav.poems")}
      </h1>

      <div className="mt-5 flex flex-wrap items-center gap-2" role="group" aria-label={t("poems.filterLabel")}>
        <span className="mr-1 text-xs font-bold uppercase tracking-wider text-faded">
          {t("poems.filterLabel")}:
        </span>
        <button
          type="button"
          onClick={() => setCategory("all")}
          aria-pressed={category === "all"}
          className={`rounded-full border px-3 py-1 text-sm transition-colors ${
            category === "all"
              ? "border-accent bg-accent/10 font-semibold text-accent dark:text-[#c9968f]"
              : "border-hairline text-graphite hover:border-accent/40 dark:border-hairline2 dark:text-graphite2"
          }`}
        >
          {t("category.all")}
        </button>
        {present.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCategory(c)}
            aria-pressed={category === c}
            className={`rounded-full border px-3 py-1 text-sm transition-colors ${
              category === c
                ? "border-accent bg-accent/10 font-semibold text-accent dark:text-[#c9968f]"
                : "border-hairline text-graphite hover:border-accent/40 dark:border-hairline2 dark:text-graphite2"
            }`}
          >
            {categoryLabel(lang, c)}
          </button>
        ))}
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((p) => (
          <PoemCard key={p.id} poem={p} hasSong={poemsWithSongs[p.id]} />
        ))}
      </div>
      {filtered.length === 0 && (
        <p className="mt-10 text-center text-sm text-faded">—</p>
      )}
    </div>
  );
}
