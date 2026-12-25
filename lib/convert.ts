import type { Category, Poem, Settings, Song } from "./types";

type Data = Record<string, unknown>;

export function toPoem(id: string, data: Data): Poem {
  return {
    id,
    slug: String(data.slug ?? id),
    title: String(data.title ?? "Без названия"),
    category: (data.category as Category) ?? "other",
    dedication: (data.dedication as string) || undefined,
    year: Number(data.year) || undefined,
    text: String(data.text ?? ""),
    published: data.published !== false,
    createdAt: Number(data.createdAt) || 0,
    updatedAt: Number(data.updatedAt) || 0,
  };
}

export function toSong(id: string, data: Data): Song {
  return {
    id,
    title: String(data.title ?? "Без названия"),
    poemId: (data.poemId as string) || undefined,
    audioUrl: String(data.audioUrl ?? ""),
    sizeBytes: Number(data.sizeBytes) || undefined,
    duration: Number(data.duration) || undefined,
    sunoStyle: String(data.sunoStyle ?? ""),
    sunoLyrics: String(data.sunoLyrics ?? ""),
    published: data.published !== false,
    createdAt: Number(data.createdAt) || 0,
    updatedAt: Number(data.updatedAt) || 0,
  };
}

export function toSettings(data: Data): Settings {
  return {
    authorName: String(data.authorName ?? ""),
    subtitle: String(data.subtitle ?? ""),
    bio: String(data.bio ?? ""),
    portraitPath: (data.portraitPath as string) || undefined,
  };
}

export function poemToData(p: Poem): Data {
  return {
    slug: p.slug,
    title: p.title,
    category: p.category,
    dedication: p.dedication ?? "",
    year: p.year ?? null,
    text: p.text,
    published: p.published,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
}

export function songToData(s: Song): Data {
  return {
    title: s.title,
    poemId: s.poemId ?? "",
    audioUrl: s.audioUrl,
    sizeBytes: s.sizeBytes ?? null,
    duration: s.duration ?? null,
    sunoStyle: s.sunoStyle,
    sunoLyrics: s.sunoLyrics,
    published: s.published,
    createdAt: s.createdAt,
    updatedAt: s.updatedAt,
  };
}

export function settingsToData(s: Settings): Data {
  return {
    authorName: s.authorName,
    subtitle: s.subtitle,
    bio: s.bio,
    portraitPath: s.portraitPath ?? "",
  };
}
