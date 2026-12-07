import { NextResponse } from "next/server";
import { adminFetch, verifyAdmin, readMetafield, writeMetafield } from "lib/admin/utils";

export const dynamic = "force-dynamic";

type CodeMeta = Record<string, { athleteSlug?: string; athleteName?: string }>;

async function readMeta(): Promise<CodeMeta> {
  const raw = await readMetafield("discount-codes-meta");
  return raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as CodeMeta) : {};
}

// PATCH: toggle active/inactive or assign athlete
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await verifyAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { id } = await params;
  const shopifyId = decodeURIComponent(id);
  const body = await request.json();
  const { active, athleteSlug, athleteName } = body as {
    active?: boolean;
    athleteSlug?: string | null;
    athleteName?: string | null;
  };

  if (active !== undefined) {
    const mutation = active
      ? `mutation { discountCodeActivate(id: "${shopifyId}") { codeDiscountNode { id } userErrors { message } } }`
      : `mutation { discountCodeDeactivate(id: "${shopifyId}") { codeDiscountNode { id } userErrors { message } } }`;

    const result = await adminFetch(mutation);
    const errs =
      result.data?.discountCodeActivate?.userErrors ??
      result.data?.discountCodeDeactivate?.userErrors ??
      [];
    if (errs.length > 0) {
      return NextResponse.json({ error: errs[0].message }, { status: 400 });
    }
  }

  if ("athleteSlug" in body) {
    const meta = await readMeta();
    if (athleteSlug) {
      meta[shopifyId] = { athleteSlug, athleteName: athleteName ?? undefined };
    } else {
      delete meta[shopifyId];
    }
    await writeMetafield("discount-codes-meta", meta);
  }

  return NextResponse.json({ success: true });
}

// DELETE: remove from Shopify
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await verifyAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { id } = await params;
  const shopifyId = decodeURIComponent(id);

  const result = await adminFetch(
    `mutation discountCodeDelete($id: ID!) {
      discountCodeDelete(id: $id) {
        deletedCodeDiscountId
        userErrors { message }
      }
    }`,
    { id: shopifyId },
  );

  const errors = result.data?.discountCodeDelete?.userErrors ?? [];
  if (errors.length > 0) {
    return NextResponse.json({ error: errors[0].message }, { status: 400 });
  }

  // Clean up athlete assignment metadata if any
  const meta = await readMeta();
  if (meta[shopifyId]) {
    delete meta[shopifyId];
    await writeMetafield("discount-codes-meta", meta);
  }

  return NextResponse.json({ success: true });
}
