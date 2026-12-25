#!/usr/bin/env node
/**
 * Bulk import of poems, songs and audio into Firestore + Cloud Storage.
 *
 * Requires:
 *   1. npm i firebase-admin  (already a devDependency of this repo)
 *   2. a service-account key JSON — download it from
 *      Firebase Console → Project settings → Service accounts →
 *      "Generate new private key"  (save as ./service-account.json,
 *      it is already gitignored — never commit it)
 *
 * Usage:
 *   node scripts/import-data.mjs [--dry]
 *
 * Reads:
 *   content/import.json     — poems / songs / about  (see content/import.example.json)
 *   content/audio/*.{m4a,mp3} — audio files referenced by songs
 *
 * Poems are stored with document id = slug (stable, easy to re-import).
 * Audio files are uploaded to Storage at audio/<filename> and the song
 * document stores the public URL. Re-running the script is safe: documents
 * are overwritten by slug / title.
 */

import { readFileSync, existsSync, statSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");

const keyPath = process.env.SERVICE_ACCOUNT || resolve(root, "service-account.json");
if (!existsSync(keyPath)) {
  console.error(
    "Service account key not found: " + keyPath +
    "\nDownload it from Firebase Console → Project settings → Service accounts."
  );
  process.exit(1);
}

const manifestPath = resolve(root, "content/import.json");
if (!existsSync(manifestPath)) {
  console.error(
    "Manifest not found: " + manifestPath +
    "\nCopy content/import.example.json → content/import.json and fill it in."
  );
  process.exit(1);
}

const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
const DRY = process.argv.includes("--dry");

const admin = require("firebase-admin");
admin.initializeApp({ credential: admin.credential.cert(require(keyPath)) });

const db = admin.firestore();
const bucket = admin.storage().bucket();

const CATEGORIES = ["philosophy", "love", "daughters", "sons", "humor", "other"];
const now = Date.now();

async function importPoems() {
  const poems = manifest.poems ?? [];
  for (const p of poems) {
    const slug = p.slug || p.title;
    if (!p.title || !p.text) {
      console.error("poem skipped (needs title+text):", p.title || "?");
      continue;
    }
    const data = {
      slug,
      title: p.title,
      category: CATEGORIES.includes(p.category) ? p.category : "other",
      dedication: p.dedication ?? "",
      year: p.year ?? null,
      text: String(p.text).replace(/\r\n/g, "\n"),
      published: p.published !== false,
      createdAt: p.createdAt ?? now,
      updatedAt: now,
    };
    if (DRY) {
      console.log("[dry] poem:", slug, "—", p.title);
      continue;
    }
    await db.collection("poems").doc(slug).set(data);
    console.log("poem imported:", slug);
  }
}

async function importSongs() {
  const songs = manifest.songs ?? [];
  for (const s of songs) {
    if (!s.title) {
      console.error("song skipped (needs title):", s.title || "?");
      continue;
    }
    let audioUrl = s.audioUrl ?? "";
    let sizeBytes = null;
    if (s.file) {
      const filePath = resolve(root, "content/audio", s.file);
      if (!existsSync(filePath)) {
        console.error("audio file not found, song skipped:", filePath);
        continue;
      }
      sizeBytes = statSync(filePath).size;
      const dest = `audio/${s.file.replace(/[^\w.\-]+/g, "_")}`;
      if (!DRY) {
        await bucket.upload(filePath, {
          destination: dest,
          metadata: { contentType: "audio/mp4" },
        });
      }
      audioUrl = `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(dest)}?alt=media`;
      console.log(DRY ? "[dry] upload:" : "uploaded:", dest);
    }
    const poemId = s.poemSlug || s.poem || "";
    const id = s.id || `song-${(s.title || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || now}`;
    const data = {
      title: s.title,
      poemId: poemId || "",
      audioUrl,
      sizeBytes,
      duration: s.duration ?? null,
      sunoStyle: s.sunoStyle ?? "",
      sunoLyrics: (s.sunoLyrics ?? "").replace(/\r\n/g, "\n"),
      published: s.published !== false,
      createdAt: s.createdAt ?? now,
      updatedAt: now,
    };
    if (DRY) {
      console.log("[dry] song:", id, "—", s.title);
      continue;
    }
    await db.collection("songs").doc(id).set(data);
    console.log("song imported:", id);
  }
}

async function importAbout() {
  const about = manifest.about;
  if (!about) return;
  const data = {
    authorName: about.authorName ?? "Павел Сумин",
    subtitle: about.subtitle ?? "Стихи и песни",
    bio: (about.bio ?? "").replace(/\r\n/g, "\n"),
    portraitPath: about.portraitPath ?? "",
  };
  if (DRY) {
    console.log("[dry] about settings");
    return;
  }
  await db.collection("settings").doc("about").set(data, { merge: true });
  console.log("about settings imported");
}

(async () => {
  console.log(DRY ? "DRY RUN — nothing is written.\n" : "");
  await importPoems();
  await importSongs();
  await importAbout();
  console.log("\nDone.");
  process.exit(0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
