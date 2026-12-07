import { NextResponse } from "next/server";
import { adminFetch, verifyAdmin, readMetafield, writeMetafield } from "lib/admin/utils";
import type { DiscountCode } from "../route";

export const dynamic = "force-dynamic";

async function readCodes(): Promise<DiscountCode[]> {
  const raw = await readMetafield("discount-codes");
  return Array.isArray(raw) ? raw : [];
}

async function writeCodes(codes: DiscountCode[]): Promise<void> {
  await writeMetafield("discount-codes", codes);
}

// PATCH: toggle active/inactive or assign to athlete
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await verifyAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await request.json();
  const { active, athleteSlug, athleteName } = body as {
    active?: boolean;
    athleteSlug?: string | null;
    athleteName?: string | null;
  };

  const codes = await readCodes();
  const idx = codes.findIndex((c) => c.id === decodeURIComponent(id));
  if (idx === -1) return NextResponse.json({ error: "code not found" }, { status: 404 });

  // Toggle active in Shopify
  if (active !== undefined) {
    const mutation = active
      ? `mutation activate($id: ID!) { discountCodeActivate(id: $id) { codeDiscountNode { id } userErrors { message } } }`
      : `mutation deactivate($id: ID!) { discountCodeDeactivate(id: $id) { codeDiscountNode { id } userErrors { message } } }`;

    const result = await adminFetch(mutation, { id: codes[idx]!.id });
    const activateErrors = result.data?.discountCodeActivate?.userErrors
      ?? result.data?.discountCodeDeactivate?.userErrors
      ?? [];
    if (activateErrors.length > 0) {
      return NextResponse.json({ error: activateErrors[0].message }, { status: 400 });
    }
    codes[idx]!.active = active;
  }

  // Assign/unassign athlete
  if ("athleteSlug" in body) {
    codes[idx]!.athleteSlug = athleteSlug ?? undefined;
    codes[idx]!.athleteName = athleteName ?? undefined;
  }

  await writeCodes(codes);
  return NextResponse.json({ code: codes[idx] });
}

// DELETE: remove from Shopify and metafield
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await verifyAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { id } = await params;
  const codes = await readCodes();
  const idx = codes.findIndex((c) => c.id === decodeURIComponent(id));
  if (idx === -1) return NextResponse.json({ error: "code not found" }, { status: 404 });

  const shopifyId = codes[idx]!.id;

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

  codes.splice(idx, 1);
  await writeCodes(codes);
  return NextResponse.json({ success: true });
}
