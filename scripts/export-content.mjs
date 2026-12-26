#!/usr/bin/env node
/**
 * Backup / export of ALL site content from Google Cloud (Firestore +
 * Cloud Storage) into a local folder — and into a zip when the `zip`
 * utility is available (macOS and Linux have it by default).
 *
 *   backup-<timestamp>/
 *     content/import.json    full manifest in the SAME format that
 *                            scripts/import-data.mjs reads — so a backup
 *                            can be restored with one command
 *     content/audio/…       every song's audio file, downloaded
 *     content/images/…      the portrait (and any other images)
 *     RESTORE.txt           how to restore
 *
 * Usage:
 *   node scripts/export-content.mjs              # folder + zip
 *   node scripts/export-content.mjs --no-zip    # folder only
 *   node scripts/export-content.mjs --out backups   # custom parent dir
 *
 * Requires a service-account key (same as the import script):
 *   Firebase Console → Project settings → Service accounts →
 *   "Generate new private key" → save as ./service-account.json
 *   (gitignored — never commit it)
 */

import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve, dirname, basename } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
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

const NO_ZIP = process.argv.includes("--no-zip");
const outArgIdx = process.argv.indexOf("--out");
const outDir = outArgIdx > -1 ? resolve(process.argv[outArgIdx + 1] ?? ".") : resolve(root, "backups");

const admin = require("firebase-admin");
admin.initializeApp({ credential: admin.credential.cert(require(keyPath)) });

const db = admin.firestore();

/* ── helpers ─────────────────────────────────────────────────────────── */

/**
 * Bucket + object path parsed from a Firebase Storage / GCS URL, or null
 * for external URLs. Every audioUrl / portraitPath stored in Firestore
 * contains its own bucket name — the export never has to guess the
 * project's bucket (the Admin SDK cannot: projects created after
 * Oct 2024 use <projectId>.firebasestorage.app, and bucket() without
 * a name throws exactly that error).
 */
function storageUrlInfo(url) {
  if (!url) return null;
  try {
    const u = new URL(url);
    let m = u.pathname.match(/^\/v0\/b\/([^/]+)\/o\/(.+)$/); // firebasestorage.googleapis.com
    if (m) return { bucket: decodeURIComponent(m[1]), path: decodeURIComponent(m[2]) };
    if (u.hostname.endsWith("storage.googleapis.com")) {
      m = u.pathname.match(/^\/([^/]+)\/(.+)$/); // storage.googleapis.com/<bucket>/<path>
      if (m) return { bucket: decodeURIComponent(m[1]), path: decodeURIComponent(m[2]) };
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * firebase-admin exposes DocumentSnapshot.exists as a plain boolean
 * property, while the web SDK exposes it as a method — handle both.
 */
function snapshotExists(snap) {
  return typeof snap.exists === "function" ? snap.exists() : Boolean(snap.exists);
}

/** safe, unique local file name inside a directory */
const usedNames = new Map(); // name -> true
function uniqueName(raw) {
  const clean = String(raw).replace(/[^\w.\-]+/g, "_") || "file";
  if (!usedNames.has(clean)) {
    usedNames.set(clean, true);
    return clean;
  }
  const dot = clean.lastIndexOf(".");
  const stem = dot > 0 ? clean.slice(0, dot) : clean;
  const ext = dot > 0 ? clean.slice(dot) : "";
  for (let i = 2; ; i++) {
    const candidate = `${stem}-${i}${ext}`;
    if (!usedNames.has(candidate)) {
      usedNames.set(candidate, true);
      return candidate;
    }
  }
}

async function downloadFile(info, destAbs) {
  // The bucket name is taken from the file's own URL — no guessing.
  const [buffer] = await admin.storage().bucket(info.bucket).file(info.path).download();
  writeFileSync(destAbs, buffer);
  return buffer.length;
}

function fmtSize(bytes) {
  if (!bytes) return "0 B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / 1024 / 1024).toFixed(2) + " MB";
}

const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
const backupDir = resolve(outDir, `backup-${stamp}`);
const contentDir = resolve(backupDir, "content");
const audioDir = resolve(contentDir, "audio");
const imagesDir = resolve(contentDir, "images");

/* ── export ──────────────────────────────────────────────────────────── */

(async () => {
  console.log("Reading Firestore …");
  const [poemSnap, songSnap, settingsSnap] = await Promise.all([
    db.collection("poems").get(),
    db.collection("songs").get(),
    db.collection("settings").doc("about").get(),
  ]);

  const poems = poemSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const songs = songSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const settings = snapshotExists(settingsSnap) ? settingsSnap.data() : {};

  mkdirSync(audioDir, { recursive: true });
  mkdirSync(imagesDir, { recursive: true });

  /* poems → manifest entries */
  const poemById = new Map(poems.map((p) => [p.id, p]));
  const manifestPoems = poems.map((p) => ({
    slug: p.slug || p.id,
    title: p.title,
    category: p.category || "other",
    dedication: p.dedication || "",
    year: p.year ?? null,
    text: p.text || "",
    published: p.published !== false,
    createdAt: p.createdAt ?? null,
  }));

  /* songs → manifest entries + download audio */
  const manifestSongs = [];
  let audioCount = 0;
  let audioBytes = 0;
  for (const s of songs) {
    const entry = {
      id: s.id,
      title: s.title,
      poemSlug: "",
      file: "",
      sunoStyle: s.sunoStyle || "",
      sunoLyrics: s.sunoLyrics || "",
      duration: s.duration ?? null,
      published: s.published !== false,
      createdAt: s.createdAt ?? null,
    };
    // link the song to the POEM SLUG (not the Firestore id), so a restore
    // re-creates the poem under its slug and the link still works
    const poem = s.poemId ? poemById.get(s.poemId) : null;
    entry.poemSlug = poem ? (poem.slug || poem.id) : "";

    if (s.audioUrl) {
      const info = storageUrlInfo(s.audioUrl);
      if (info) {
        const localName = uniqueName(basename(info.path));
        try {
          const size = await downloadFile(info, resolve(audioDir, localName));
          entry.file = localName;
          audioCount++;
          audioBytes += size;
          console.log(`  audio: ${localName} (${fmtSize(size)})`);
        } catch (e) {
          console.error(`  audio download FAILED for "${s.title}":`, String(e));
        }
      } else {
        // external URL — keep it in the manifest as audioUrl
        entry.audioUrl = s.audioUrl;
        console.log(`  audio (external URL, not downloaded): ${s.audioUrl}`);
      }
    }
    manifestSongs.push(entry);
  }

  /* settings + portrait */
  const manifestAbout = {
    authorName: settings.authorName || "Павел Сумин",
    subtitle: settings.subtitle || "",
    bio: settings.bio || "",
    portraitPath: settings.portraitPath || "",
    portraitFile: "",
  };
  if (settings.portraitPath) {
    const info = storageUrlInfo(settings.portraitPath);
    if (info) {
      const localName = uniqueName(basename(info.path));
      try {
        const size = await downloadFile(info, resolve(imagesDir, localName));
        manifestAbout.portraitFile = `images/${localName}`;
        console.log(`  portrait: ${localName} (${fmtSize(size)})`);
      } catch (e) {
        console.error("  portrait download FAILED:", String(e));
      }
    } else {
      console.log("  portrait (external URL, not downloaded):", settings.portraitPath);
    }
  }

  /* write the manifest */
  const manifest = {
    poems: manifestPoems,
    songs: manifestSongs,
    about: manifestAbout,
  };
  writeFileSync(resolve(contentDir, "import.json"), JSON.stringify(manifest, null, 2));

  /* restore instructions */
  writeFileSync(
    resolve(backupDir, "RESTORE.txt"),
    `Backup of the Pavel Sumin site — ${new Date().toString()}

Poems:      ${manifestPoems.length}
Songs:      ${manifestSongs.length}  (audio files downloaded: ${audioCount})
Portrait:   ${manifestAbout.portraitFile || "none"}

To restore into a FRESH Firebase project (or to re-import after an accident):
  1. Copy this whole folder over the project root
     (content/import.json + content/audio/ + content/images/ line up).
  2. Put your service-account.json of the TARGET project in the project root.
  3. Run:  node scripts/import-data.mjs
Re-running is safe: poems are keyed by slug, songs by id — updated, not duplicated.
`
  );

  console.log(
    `\nManifest: ${manifestPoems.length} poems, ${manifestSongs.length} songs, ` +
    `audio ${audioCount} files / ${fmtSize(audioBytes)}`
  );

  /* zip if possible */
  if (!NO_ZIP) {
    const zipName = `backup-${stamp}.zip`;
    const res = spawnSync("zip", ["-r", "-q", zipName, basename(backupDir)], { cwd: outDir });
    if (res.status === 0) {
      console.log(`Zip created: ${resolve(outDir, zipName)}`);
    } else {
      console.log(
        `Zip skipped (no 'zip' utility on this machine). ` +
        `The folder itself is complete: ${backupDir}`
      );
    }
  } else {
    console.log(`Folder: ${backupDir}`);
  }

  console.log("\nDone.");
  process.exit(0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
