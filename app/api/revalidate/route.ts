import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";

import { ADMIN_PATH } from "@/lib/constants";

/**
 * On-demand cache refresh for the public pages.
 *
 * Called automatically by the admin panel right after a poem / song /
 * settings change, so a published change is visible to the NEXT visitor
 * within seconds, without waiting for the ISR window (revalidate = 10)
 * or the CDN TTL.
 *
 * Guard: the "x-admin-path" header must equal the secret admin segment
 * (the admin page knows it — it is the URL it is being viewed at).
 * Only someone who already knows the secret admin URL can trigger this;
 * the worst possible abuse is an extra page regeneration.
 */
export async function POST(req: Request) {
  const token = (req.headers.get("x-admin-path") ?? "").replace(/^\/+/, "").replace(/\/+$/, "");
  if (!token || token !== ADMIN_PATH) {
    return NextResponse.json({ ok: false, error: "forbidden" }, { status: 403 });
  }

  let body: { slug?: string } = {};
  try {
    body = await req.json();
  } catch {
    /* empty body is fine */
  }

  const paths = ["/", "/poems", "/songs", "/about"];
  if (body.slug) paths.push(`/poems/${body.slug}`);

  for (const p of paths) {
    try {
      revalidatePath(p);
    } catch {
      /* best effort */
    }
  }
  // the whole dynamic detail segment (all poem pages)
  try {
    revalidatePath("/poems/[slug]", "page");
  } catch {
    /* best effort */
  }

  return NextResponse.json({ ok: true, revalidated: paths });
}
