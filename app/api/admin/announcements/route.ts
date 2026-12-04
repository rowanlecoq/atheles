import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { readMetafield, verifyAdmin, writeMetafield } from "lib/admin/utils";

const CACHE_HEADERS = { "Cache-Control": "s-maxage=60, stale-while-revalidate=300" };

function parseStored(raw: unknown): { announcements: string[]; rotationInterval: number } {
  if (Array.isArray(raw)) {
    return { announcements: raw as string[], rotationInterval: 5 };
  }
  if (raw && typeof raw === "object") {
    const d = raw as Record<string, unknown>;
    return {
      announcements: Array.isArray(d.announcements) ? (d.announcements as string[]) : [],
      rotationInterval: typeof d.rotationInterval === "number" ? d.rotationInterval : 5,
    };
  }
  return { announcements: [], rotationInterval: 5 };
}

export async function GET() {
  try {
    const raw = await readMetafield("announcements");
    const data = parseStored(raw);
    return NextResponse.json(data, { headers: CACHE_HEADERS });
  } catch {
    return NextResponse.json({ announcements: [], rotationInterval: 5 });
  }
}

export async function POST(request: Request) {
  if (!(await verifyAdmin())) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  if (!Array.isArray(body.announcements)) {
    return NextResponse.json({ error: "announcements must be an array" }, { status: 400 });
  }

  const announcements = (body.announcements as string[]).filter((a) => a.trim().length > 0);
  const rotationInterval = typeof body.rotationInterval === "number"
    ? Math.min(30, Math.max(2, body.rotationInterval))
    : 5;

  const err = await writeMetafield("announcements", { announcements, rotationInterval });
  if (err) return NextResponse.json({ error: err }, { status: 500 });
  revalidateTag("announcements", "seconds");
  return NextResponse.json({ success: true, count: announcements.length });
}
