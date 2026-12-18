import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getCustomerByToken } from "lib/auth/shopify-customer";
import { readMetafield } from "lib/admin/utils";
import type { AthleteData } from "lib/athletes";

export async function POST(request: Request): Promise<NextResponse> {
  const cookieStore = await cookies();
  const token = cookieStore.get("atheles-auth-token")?.value;
  const customer = token ? await getCustomerByToken(token) : null;

  if (!customer) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  // Allow athlete-tier accounts, admins, and anyone linked to an athlete profile
  if (!customer.isAthlete && !customer.isAdmin) {
    const email = customer.email?.toLowerCase();
    const raw = await readMetafield("athletes");
    const athletes: AthleteData[] = Array.isArray(raw) ? raw : [];
    const isLinked = email && athletes.some((a) => a.linkedEmail?.toLowerCase() === email);
    if (!isLinked) {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }
  }

  const body = (await request.json()) as HandleUploadBody;

  try {
    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        return {
          allowedContentTypes: ["image/jpeg", "image/png", "image/webp", "video/mp4", "video/webm"],
          maximumSizeInBytes: 10 * 1024 * 1024,
          tokenPayload: JSON.stringify({ pathname }),
        };
      },
      onUploadCompleted: async () => {},
    });

    return NextResponse.json(jsonResponse);
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 400 },
    );
  }
}
