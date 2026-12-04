import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { readMetafield, verifyAdmin, writeMetafield } from "lib/admin/utils";

export async function GET() {
  try {
    const raw = await readMetafield("site_default_bg");
    const bg = typeof raw === "string" && raw.length > 0 ? raw : null;
    return NextResponse.json({ bg });
  } catch {
    return NextResponse.json({ bg: null });
  }
}

export async function POST(request: Request) {
  if (!(await verifyAdmin())) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const bg = typeof body.bg === "string" ? body.bg : null;

  const err = await writeMetafield("site_default_bg", bg ?? "");
  if (err) return NextResponse.json({ error: err }, { status: 500 });
  revalidateTag("site-default-bg", "seconds");
  return NextResponse.json({ success: true, bg });
}
