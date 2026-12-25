"use client";

import { useEffect, useRef, useState } from "react";

import { useT } from "./providers";

export default function CopyButton({
  text,
  label,
  className = "",
}: {
  text: string;
  label: string;
  className?: string;
}) {
  const t = useT();
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // fallback for non-secure contexts
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
      } catch {}
      document.body.removeChild(ta);
    }
    setCopied(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2000);
  };

  return (
    <button
      type="button"
      onClick={copy}
      className={`rounded-md border border-hairline px-3 py-1 text-xs font-semibold text-graphite transition-colors hover:border-accent/50 hover:text-accent dark:border-hairline2 dark:text-graphite2 dark:hover:text-paper2 ${className}`}
    >
      {copied ? `✓ ${t("poem.recipe.copied")}` : `${t("poem.recipe.copy")} — ${label}`}
    </button>
  );
}
