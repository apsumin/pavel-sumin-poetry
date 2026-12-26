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

/*
 * Resolve the project's Cloud Storage bucket — lazily, only when an
 * upload is actually needed. The Admin SDK cannot GUESS the default
 * bucket (for projects created after Oct 2024 it is
 * <projectId>.firebasestorage.app, not <projectId>.appspot.com, and
 * bucket() without a name throws), so we try, in order:
 *   1. STORAGE_BUCKET environment variable
 *   2. .env NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET (the value the site uses)
 *   3. <projectId>.firebasestorage.app  (default for new projects)
 *   4. <projectId>.appspot.com          (default for older projects)
 * Candidates 3 and 4 are verified to exist before use.
 */
let _bucket = null;
async function getBucket() {
  if (_bucket) return _bucket;
  const storage = admin.storage();
  const projectId = admin.app().options.projectId;
  const candidates = [];
  if (process.env.STORAGE_BUCKET) {
    candidates.push([process.env.STORAGE_BUCKET, "STORAGE_BUCKET env variable"]);
  }
  const envPath = resolve(root, ".env");
  if (existsSync(envPath)) {
    const m = readFileSync(envPath, "utf8").match(
      /^NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET\s*=\s*"?([^"\s]+)"?/m
    );
    if (m) candidates.push([m[1], ".env NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET"]);
  }
  if (projectId) {
    candidates.push([`${projectId}.firebasestorage.app`, "default for projects created after Oct 2024"]);
    candidates.push([`${projectId}.appspot.com`, "default for older projects"]);
  }
  for (const [name, why] of candidates) {
    try {
      await storage.bucket(name).getMetadata();
      console.log(`Storage bucket: ${name} (${why})`);
      return (_bucket = storage.bucket(name));
    } catch (e) {
      const notFound =
        (e?.code ?? e?.status) === 404 ||
        /404|Not Found|NoSuchBucket/i.test(String(e?.message ?? e));
      if (notFound) {
        console.log(`  bucket does not exist: ${name} (${why})`);
        continue;
      }
      // exists but could not be verified — accept, let the upload surface any real error
      console.log(`Storage bucket: ${name} (${why}, not verified)`);
      return (_bucket = storage.bucket(name));
    }
  }
  if (candidates.length) {
    const [name, why] = candidates[0];
    console.log(`Storage bucket: ${name} (${why}, could not verify — using anyway)`);
    return (_bucket = storage.bucket(name));
  }
  return (_bucket = storage.bucket()); // throws the descriptive error
}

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
        const bucket = await getBucket();
        await bucket.upload(filePath, {
          destination: dest,
          metadata: { contentType: "audio/mp4" },
        });
        audioUrl = `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(dest)}?alt=media`;
      } else {
        audioUrl = `[dry-run] would upload ${dest}`;
      }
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

const IMAGE_TYPES = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
};

async function importAbout() {
  const about = manifest.about;
  if (!about) return;
  // Optional local portrait file (relative to content/, e.g. "images/p.jpg")
  // — used when restoring a backup: re-uploads the portrait and points the
  // settings at the new URL. Takes precedence over portraitPath.
  let portraitPath = about.portraitPath ?? "";
  if (about.portraitFile) {
    const filePath = resolve(root, "content", about.portraitFile);
    if (!existsSync(filePath)) {
      console.error("portrait file not found, using portraitPath instead:", filePath);
    } else {
      const ext = filePath.slice(filePath.lastIndexOf(".")).toLowerCase();
      const dest = `images/${filePath.split(/[\\/]/).pop().replace(/[^\w.\-]+/g, "_")}`;
      if (!DRY) {
        const bucket = await getBucket();
        await bucket.upload(filePath, {
          destination: dest,
          metadata: { contentType: IMAGE_TYPES[ext] || "application/octet-stream" },
        });
        portraitPath = `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(dest)}?alt=media`;
      } else {
        portraitPath = `[dry-run] would upload ${dest}`;
      }
      console.log(DRY ? "[dry] upload portrait:" : "uploaded portrait:", dest);
    }
  }
  const data = {
    authorName: about.authorName ?? "Павел Сумин",
    subtitle: about.subtitle ?? "Стихи и песни",
    bio: (about.bio ?? "").replace(/\r\n/g, "\n"),
    portraitPath,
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
