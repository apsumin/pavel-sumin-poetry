const TRANSLIT: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh",
  з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o",
  п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "ts",
  ч: "ch", ш: "sh", щ: "sch", ъ: "", ы: "y", ь: "", э: "e", ю: "yu",
  я: "ya",
};

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .split("")
    .map((ch) => TRANSLIT[ch] ?? ch)
    .join("")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64) || "poem";
}

export function fmtDuration(sec?: number): string {
  if (!sec || !isFinite(sec) || sec <= 0) return "—:—";
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function fmtDate(ts?: number): string {
  if (!ts) return "";
  return new Date(ts).toLocaleDateString("ru-RU", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function poemExcerpt(text: string, maxLen = 90): string {
  const first = text.split("\n").filter(Boolean)[0] ?? "";
  return first.length > maxLen ? first.slice(0, maxLen - 1) + "…" : first;
}

/** first stanza as an excerpt */
export function poemStanza(text: string, stanzaIndex = 0): string {
  const stanzas = text.split(/\n\s*\n/);
  return (stanzas[stanzaIndex] ?? "").trim();
}
