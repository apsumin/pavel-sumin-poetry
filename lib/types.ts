export type Category = "philosophy" | "love" | "daughters" | "sons" | "humor" | "other";

export interface Poem {
  id: string;
  slug: string;
  title: string;
  category: Category;
  /** e.g. "посвящается дочерям" — shown as an epigraph */
  dedication?: string;
  year?: number;
  text: string;
  published: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface Song {
  id: string;
  title: string;
  /** id of the poem this song is based on */
  poemId?: string;
  audioUrl: string;
  /** file size in bytes — used by the podcast RSS enclosure */
  sizeBytes?: number;
  /** duration in seconds */
  duration?: number;
  /** Suno "Style of Music" prompt, preserved verbatim */
  sunoStyle: string;
  /** lyrics as submitted to Suno, with metatags like [Verse], [Chorus] */
  sunoLyrics: string;
  published: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface Settings {
  authorName: string;
  subtitle: string;
  /** paragraphs separated by \n\n */
  bio: string;
  /** URL of the author portrait (Firebase Storage) — monogram shown if empty */
  portraitPath?: string;
}
