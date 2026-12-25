"use client";

import Link from "next/link";

import { useFontScale, useLang, useT, useTheme } from "./providers";

function MoonIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M21 14.5A8.5 8.5 0 1 1 9.5 3a7 7 0 1 0 11.5 11.5z" />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  );
}

export default function Header({ authorName }: { authorName: string }) {
  const t = useT();
  const { lang, setLang } = useLang();
  const { theme, toggle } = useTheme();
  const { scale, cycle } = useFontScale();

  const navLink =
    "rounded-md px-2 py-1 text-[0.95rem] text-graphite hover:text-ink focus-visible:outline-offset-4 dark:text-graphite2 dark:hover:text-paper2";
  const ctrlBtn =
    "flex h-8 w-8 items-center justify-center rounded-full border border-hairline text-graphite transition-colors hover:text-ink dark:border-hairline2 dark:text-graphite2 dark:hover:text-paper2";

  return (
    <header className="border-b border-hairline dark:border-hairline2">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-4">
        <Link href="/" className="group flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-hairline font-serif text-sm text-accent dark:border-hairline2"
          >
            ПС
          </span>
          <span className="font-serif text-lg tracking-tight text-ink dark:text-paper2">
            {authorName}
          </span>
        </Link>

        <nav aria-label="Основная навигация" className="flex items-center gap-1">
          <Link href="/poems" className={navLink}>
            {t("nav.poems")}
          </Link>
          <Link href="/songs" className={navLink}>
            {t("nav.songs")}
          </Link>
          <Link href="/about" className={navLink}>
            {t("nav.about")}
          </Link>
          <Link
            href="/audio"
            className="ml-1 rounded-md px-2.5 py-1 text-[0.95rem] font-semibold text-accent underline decoration-accent/40 underline-offset-4 hover:decoration-accent dark:text-[#c9968f]"
          >
            {t("nav.voice")}
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={cycle}
            aria-label="Размер текста"
            title="Размер текста"
            className={ctrlBtn + " text-[0.7rem] font-bold"}
          >
            {scale === "s" ? "A" : scale === "m" ? "A+" : "A++"}
          </button>
          <button
            type="button"
            onClick={toggle}
            aria-label={theme === "light" ? "Ночная тема" : "Дневная тема"}
            title="Тема"
            className={ctrlBtn}
          >
            {theme === "light" ? <MoonIcon /> : <SunIcon />}
          </button>
          <button
            type="button"
            onClick={() => setLang(lang === "ru" ? "en" : "ru")}
            aria-label="Language / Язык"
            title="Language"
            className={ctrlBtn + " text-[0.65rem] font-bold tracking-wide"}
          >
            {lang === "ru" ? "EN" : "RU"}
          </button>
        </div>
      </div>
    </header>
  );
}
