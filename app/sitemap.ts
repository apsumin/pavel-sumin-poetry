import type { MetadataRoute } from "next";

import { getPoems } from "@/lib/data";
import { SITE_URL } from "@/lib/constants";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const poems = await getPoems();
  const staticPages: MetadataRoute.Sitemap = [
    "",
    "/poems",
    "/songs",
    "/about",
    "/audio",
  ].map((p) => ({
    url: `${SITE_URL}${p}`,
    lastModified: new Date(),
  }));

  const poemPages: MetadataRoute.Sitemap = poems.map((p) => ({
    url: `${SITE_URL}/poems/${p.slug}`,
    lastModified: new Date(p.updatedAt || Date.now()),
  }));

  return [...staticPages, ...poemPages];
}
