/**
 * Admin URL segment.
 *
 * The admin panel is reachable ONLY at  /<ADMIN_PATH>   (e.g. /admin-x7k2)
 * — /admin itself is hidden by middleware. To change the segment either set
 * ADMIN_SECRET_PATH in .env (before `firebase deploy`) or edit the default
 * below, then redeploy. Keep this value private; the panel is additionally
 * protected by a Firebase login.
 */
export const ADMIN_PATH = process.env.ADMIN_SECRET_PATH || "admin-x7k2";

export const CATEGORIES = [
  "philosophy",
  "love",
  "daughters",
  "sons",
  "humor",
  "other",
] as const;

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://pavel-sumin-poetry.web.app";
