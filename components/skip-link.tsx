"use client";

import { useT } from "./providers";

export default function SkipLink() {
  const t = useT();
  return (
    <a href="#main" className="skip-link">
      {t("skip.toContent")}
    </a>
  );
}
