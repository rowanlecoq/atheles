import { NextResponse } from "next/server";
import { adminFetch, verifyAdmin, readMetafield, writeMetafield } from "lib/admin/utils";

export const dynamic = "force-dynamic";

type CodeMeta = Record<string, { athleteSlug?: string; athleteName?: string; allowedTiers?: string[] }>;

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
  let body: { active?: boolean; athleteSlug?: string | null; athleteName?: string | null; title?: string; type?: "percentage" | "fixed"; value?: number; oncePer?: boolean; usageLimit?: number | null; endsAt?: string | null; newCode?: string; codeNodeId?: string; allowedTiers?: string[] | null };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
  }
  const { active, athleteSlug, athleteName, title, type, value, oncePer, usageLimit, endsAt, newCode, codeNodeId, allowedTiers } = body;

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

  if (title !== undefined || value !== undefined || type !== undefined || oncePer !== undefined || usageLimit !== undefined || "endsAt" in body) {
    const input: Record<string, unknown> = {};
    if (title !== undefined) input.title = title;
    if (oncePer !== undefined) input.appliesOncePerCustomer = oncePer;
    if (usageLimit !== undefined) input.usageLimit = usageLimit ?? null;
    if ("endsAt" in body) input.endsAt = endsAt ?? null;
    if (value !== undefined && type !== undefined) {
      input.customerGets =
        type === "percentage"
          ? { value: { percentage: value / 100 }, items: { allItems: true } }
          : { value: { discountAmount: { amount: String(value.toFixed(2)), appliesOnEachItem: false } }, items: { allItems: true } };
    }

    const result = await adminFetch(
      `mutation discountCodeBasicUpdate($id: ID!, $input: DiscountCodeBasicInput!) {
        discountCodeBasicUpdate(id: $id, basicCodeDiscount: $input) {
          codeDiscountNode { id }
          userErrors { code field message }
        }
      }`,
      { id: shopifyId, input },
    );

    const errs = result.data?.discountCodeBasicUpdate?.userErrors ?? [];
    if (errs.length > 0) {
      return NextResponse.json({ error: errs[0].message }, { status: 400 });
    }
  }

  if (newCode && codeNodeId) {
    const addResult = await adminFetch(
      `mutation discountRedeemCodeBulkAdd($discountId: ID!, $codes: [DiscountRedeemCodeInput!]!) {
        discountRedeemCodeBulkAdd(discountId: $discountId, codes: $codes) {
          bulkCreation { id }
          userErrors { code field message }
        }
      }`,
      { discountId: shopifyId, codes: [{ code: newCode.toUpperCase() }] },
    );
    const addErrs = addResult.data?.discountRedeemCodeBulkAdd?.userErrors ?? [];
    if (addErrs.length > 0) {
      return NextResponse.json({ error: addErrs[0].message }, { status: 400 });
    }

    const delResult = await adminFetch(
      `mutation discountRedeemCodeBulkDelete($discountId: ID!, $ids: [ID!]!) {
        discountRedeemCodeBulkDelete(discountId: $discountId, ids: $ids) {
          userErrors { code field message }
        }
      }`,
      { discountId: shopifyId, ids: [codeNodeId] },
    );
    const delErrs = delResult.data?.discountRedeemCodeBulkDelete?.userErrors ?? [];
    if (delErrs.length > 0) {
      return NextResponse.json({ error: delErrs[0].message }, { status: 400 });
    }
  }

  if ("athleteSlug" in body || "allowedTiers" in body) {
    const meta = await readMeta();
    const existing = meta[shopifyId] ?? {};
    if ("athleteSlug" in body) {
      if (athleteSlug) {
        meta[shopifyId] = { ...existing, athleteSlug, athleteName: athleteName ?? undefined };
      } else {
        const { athleteSlug: _a, athleteName: _n, ...rest } = existing;
        if (Object.keys(rest).length > 0) {
          meta[shopifyId] = rest;
        } else {
          delete meta[shopifyId];
        }
      }
    }
    if ("allowedTiers" in body) {
      const current = meta[shopifyId] ?? existing;
      if (allowedTiers && allowedTiers.length > 0) {
        meta[shopifyId] = { ...current, allowedTiers };
      } else {
        const { allowedTiers: _t, ...rest } = current;
        meta[shopifyId] = Object.keys(rest).length > 0 ? rest : undefined as unknown as typeof current;
        if (!meta[shopifyId]) delete meta[shopifyId];
      }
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
