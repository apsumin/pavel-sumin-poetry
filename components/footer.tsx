"use client";

import Link from "next/link";

import { useT } from "./providers";

export default function Footer({ authorName }: { authorName: string }) {
  const t = useT();
  const year = new Date().getFullYear();
  return (
    <footer className="mt-20 border-t border-hairline dark:border-hairline2">
      <div className="mx-auto flex max-w-4xl flex-col gap-3 px-4 py-8 text-sm text-graphite dark:text-graphite2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="font-serif text-base text-ink dark:text-paper2">
            © {year} {authorName}
          </span>
          <span className="mx-2" aria-hidden="true">
            ·
          </span>
          {t("footer.tagline")}
        </div>
        <nav aria-label="Ссылки в подвале" className="flex items-center gap-4">
          <Link
            href="/audio"
            className="rounded-md underline decoration-hairline underline-offset-4 hover:text-ink dark:decoration-hairline2 dark:hover:text-paper2"
          >
            {t("footer.voice")}
          </Link>
          <a
            href="/rss.xml"
            className="rounded-md underline decoration-hairline underline-offset-4 hover:text-ink dark:decoration-hairline2 dark:hover:text-paper2"
          >
            RSS
          </a>
        </nav>
      </div>
    </footer>
  );
}
