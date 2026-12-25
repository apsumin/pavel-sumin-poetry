"use client";

import { useT } from "./providers";

export default function DemoBanner() {
  const t = useT();
  return (
    <div
      role="note"
      className="border-b border-hairline bg-accent/[0.06] px-4 py-2 text-center text-xs leading-relaxed text-graphite dark:border-hairline2 dark:text-graphite2"
    >
      {t("demo.banner")}
    </div>
  );
}
