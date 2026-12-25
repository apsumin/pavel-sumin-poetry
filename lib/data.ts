import { cache } from "react";
import { collection, doc, getDoc, getDocs, query, where } from "firebase/firestore";
import { isFirebaseConfigured, getFirebase } from "./firebase";
import { toPoem, toSettings, toSong } from "./convert";
import { DEMO_POEMS, DEMO_SETTINGS, DEMO_SONGS } from "./demo-data";
import type { Category, Poem, Settings, Song } from "./types";

/**
 * Public data layer (server side).
 *  - Firebase configured → reads published documents from Firestore
 *  - otherwise → demo placeholders, so the site renders before setup
 * The admin panel writes directly from the browser (see components/admin).
 */

export const getPoems = cache(async (): Promise<Poem[]> => {
  if (!isFirebaseConfigured()) {
    return [...DEMO_POEMS].sort((a, b) => b.createdAt - a.createdAt);
  }
  const fb = getFirebase()!;
  const snap = await getDocs(
    query(collection(fb.db, "poems"), where("published", "==", true))
  );
  return snap.docs
    .map((d) => toPoem(d.id, d.data()))
    .sort((a, b) => b.createdAt - a.createdAt);
});

export const getPoemBySlug = cache(async (slug: string): Promise<Poem | null> => {
  const poems = await getPoems();
  return poems.find((p) => p.slug === slug || p.id === slug) ?? null;
});

export const getSongs = cache(async (): Promise<Song[]> => {
  if (!isFirebaseConfigured()) {
    return [...DEMO_SONGS].sort((a, b) => b.createdAt - a.createdAt);
  }
  const fb = getFirebase()!;
  const snap = await getDocs(
    query(collection(fb.db, "songs"), where("published", "==", true))
  );
  return snap.docs
    .map((d) => toSong(d.id, d.data()))
    .sort((a, b) => b.createdAt - a.createdAt);
});

export const getSettings = cache(async (): Promise<Settings> => {
  if (!isFirebaseConfigured()) return DEMO_SETTINGS;
  const fb = getFirebase()!;
  const snap = await getDoc(doc(fb.db, "settings", "about"));
  if (!snap.exists()) return DEMO_SETTINGS;
  const s = toSettings(snap.data());
  return {
    authorName: s.authorName || DEMO_SETTINGS.authorName,
    subtitle: s.subtitle || DEMO_SETTINGS.subtitle,
    bio: s.bio || DEMO_SETTINGS.bio,
    portraitPath: s.portraitPath,
  };
});

export type { Category };
