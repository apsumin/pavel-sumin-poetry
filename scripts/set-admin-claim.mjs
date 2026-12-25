#!/usr/bin/env node
/**
 * Marks a Firebase Auth user as the site administrator by setting the
 * custom claim { admin: true }. Firestore and Storage security rules in
 * this repo check exactly this claim.
 *
 * Requires a service-account key (same as import-data.mjs):
 *   Firebase Console → Project settings → Service accounts →
 *   "Generate new private key" → save as ./service-account.json
 *
 * Usage:
 *   node scripts/set-admin-claim.mjs you@example.com
 */

import { existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");

const email = process.argv[2];
if (!email) {
  console.error("Usage: node scripts/set-admin-claim.mjs you@example.com");
  process.exit(1);
}

const keyPath = process.env.SERVICE_ACCOUNT || resolve(root, "service-account.json");
if (!existsSync(keyPath)) {
  console.error("Service account key not found: " + keyPath);
  process.exit(1);
}

const admin = require("firebase-admin");
admin.initializeApp({ credential: admin.credential.cert(require(keyPath)) });

(async () => {
  const user = await admin.auth().getUserByEmail(email);
  await admin.auth().setCustomUserClaims(user.uid, { admin: true });
  console.log(`OK: ${email} is now an admin of this site.`);
  console.log("Log out and log back into the admin panel for the claim to apply.");
  process.exit(0);
})().catch((e) => {
  console.error("Failed:", e.message);
  process.exit(1);
});
