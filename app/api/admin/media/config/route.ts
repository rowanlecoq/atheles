import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { readMetafield, verifyAdmin, writeMetafield } from "lib/admin/utils";
import type { MediaConfig } from "lib/media-config";

const EMPTY: MediaConfig = { items: [], bw: false, opacity: 100, transition: "crossfade", interval: 5 };

export async function GET() {
  try {
    const raw = await readMetafield("site_bg_media");
    if (raw && typeof raw === "object" && Array.isArray((raw as MediaConfig).items)) {
      return NextResponse.json({ config: raw });
    }
  } catch {}
  return NextResponse.json({ config: EMPTY });
}

export async function POST(request: Request) {
  if (!(await verifyAdmin())) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const body = await request.json() as { config: MediaConfig };
  const err = await writeMetafield("site_bg_media", body.config);
  if (err) return NextResponse.json({ error: err }, { status: 500 });
  revalidateTag("site-bg-media", "seconds");
  return NextResponse.json({ success: true });
}
