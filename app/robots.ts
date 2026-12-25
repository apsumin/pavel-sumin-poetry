import type { MetadataRoute } from "next";

import { ADMIN_PATH, SITE_URL } from "@/lib/constants";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", `/${ADMIN_PATH}`],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
