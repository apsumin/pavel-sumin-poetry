"use client";

export const inputCls =
  "w-full rounded-lg border border-hairline bg-paper px-3 py-2 text-sm text-ink outline-none focus:border-accent dark:border-hairline2 dark:bg-night dark:text-paper2";

export const labelCls =
  "mb-1 block text-xs font-bold uppercase tracking-wider text-faded";

export const primaryBtnCls =
  "rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-paper transition-opacity hover:opacity-90 dark:text-paper2";

export const ghostBtnCls =
  "rounded-lg border border-hairline px-4 py-2 text-sm font-semibold text-graphite transition-colors hover:border-accent/50 hover:text-accent dark:border-hairline2 dark:text-graphite2 dark:hover:text-paper2";

export const SUNO_PRESETS: { label: string; style: string }[] = [
  {
    label: "Романс",
    style: "русский романс, фортепиано, мужской бархатный баритон, медленный темп, меланхолия, 6/8",
  },
  {
    label: "Бардовская песня",
    style: "русская бардовская песня, акустическая гитара, мужской вокал, искренне и просто, 6/8",
  },
  {
    label: "Классика",
    style: "классическая арт-песня, струнный квартет, глубокий мужской вокал, торжественно и светло",
  },
  {
    label: "Духовная лирика",
    style: "духовная лирика, струнные и фортепиано, мягкий мужской вокал, светлая грусть, 70 BPM",
  },
  {
    label: "Спокойный инструментал",
    style: "спокойный инструментал, фортепиано и виолончель, нежно, без слов",
  },
];

/**
 * Wrap a poem's stanzas into Suno metatag format: alternating [Verse]/[Chorus],
 * last stanza marked [Outro]. The result is fully editable in the textarea.
 */
export function tagLyrics(poemText: string): string {
  const stanzas = poemText
    .split(/\n\s*\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (!stanzas.length) return "";
  const parts = stanzas.map((st, i) => {
    let tag: string;
    if (i === stanzas.length - 1 && stanzas.length > 1) {
      tag = "[Outro]";
    } else if (i % 2 === 0) {
      tag = "[Verse]";
    } else {
      tag = "[Chorus]";
    }
    return `${tag}\n${st}`;
  });
  return parts.join("\n\n");
}
