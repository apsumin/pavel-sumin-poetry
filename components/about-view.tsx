"use client";

import Link from "next/link";

import Monogram from "./monogram";
import { useT } from "./providers";
import type { Settings } from "@/lib/types";

export default function AboutView({ settings }: { settings: Settings }) {
  const t = useT();
  const paragraphs = settings.bio
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className="mx-auto max-w-[42rem]">
      <div className="flex flex-col items-center text-center">
        {settings.portraitPath ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={settings.portraitPath}
            alt={settings.authorName}
            className="h-36 w-36 rounded-full border border-hairline object-cover ring-4 ring-paper2 dark:border-hairline2 dark:ring-night"
          />
        ) : (
          <Monogram size={136} className="text-ink dark:text-paper2" />
        )}
        <h1 className="mt-6 font-serif text-3xl text-ink dark:text-paper2">
          {t("about.title")}
        </h1>
        <p className="mt-2 font-serif text-xl text-graphite dark:text-graphite2">
          {settings.authorName} · {settings.subtitle}
        </p>
      </div>

      <div className="mt-10 space-y-5 text-[1.02rem] leading-[1.85] text-graphite dark:text-graphite2">
        {paragraphs.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>

      <div className="mt-12 flex justify-center gap-6">
        <Link
          href="/poems"
          className="rounded-lg border border-accent/60 px-6 py-2.5 text-sm font-semibold text-accent transition-colors hover:bg-accent/10 dark:border-[#c9968f]/50 dark:text-[#c9968f]"
        >
          {t("about.readPoems")}
        </Link>
        <Link
          href="/audio"
          className="rounded-lg border border-hairline px-6 py-2.5 text-sm font-semibold text-graphite transition-colors hover:border-accent/40 dark:border-hairline2 dark:text-graphite2"
        >
          {t("nav.voiceFull")}
        </Link>
      </div>
    </div>
  );
}
