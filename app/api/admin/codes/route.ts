import { NextResponse } from "next/server";
import { adminFetch, verifyAdmin, readMetafield, writeMetafield } from "lib/admin/utils";

export const dynamic = "force-dynamic";

export type DiscountCode = {
  id: string;
  code: string;
  title: string;
  type: "percentage" | "fixed";
  value: number;
  athleteSlug?: string;
  athleteName?: string;
  active: boolean;
  createdAt: string;
  oncePer: boolean;
  usageLimit: number | null;
};

async function readCodes(): Promise<DiscountCode[]> {
  const raw = await readMetafield("discount-codes");
  return Array.isArray(raw) ? raw : [];
}

async function writeCodes(codes: DiscountCode[]): Promise<string | null> {
  return writeMetafield("discount-codes", codes);
}

export async function GET() {
  if (!(await verifyAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    const codes = await readCodes();
    return NextResponse.json({ codes });
  } catch (err) {
    console.error("[admin/codes] GET error:", err);
    return NextResponse.json({ error: "failed to load codes" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!(await verifyAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = await request.json();
  const { code, title, type, value, oncePer, usageLimit } = body as {
    code: string;
    title: string;
    type: "percentage" | "fixed";
    value: number;
    oncePer?: boolean;
    usageLimit?: number | null;
  };

  if (!code || !title || !type || value === undefined) {
    return NextResponse.json({ error: "code, title, type, and value are required" }, { status: 400 });
  }
  if (!/^[A-Z0-9_-]{3,30}$/.test(code.toUpperCase())) {
    return NextResponse.json({ error: "code must be 3–30 characters (letters, numbers, - _)" }, { status: 400 });
  }
  if (type === "percentage" && (value <= 0 || value > 50)) {
    return NextResponse.json({ error: "percentage must be 1–50" }, { status: 400 });
  }
  if (type === "fixed" && value <= 0) {
    return NextResponse.json({ error: "fixed amount must be greater than 0" }, { status: 400 });
  }

  const customerGets =
    type === "percentage"
      ? { value: { percentage: value / 100 }, items: { allItems: true } }
      : { value: { discountAmount: { amount: String(value.toFixed(2)), appliesOnEachItem: false } }, items: { allItems: true } };

  const result = await adminFetch(
    `mutation discountCodeBasicCreate($input: DiscountCodeBasicInput!) {
      discountCodeBasicCreate(basicCodeDiscount: $input) {
        codeDiscountNode { id }
        userErrors { code field message }
      }
    }`,
    {
      input: {
        title,
        code: code.toUpperCase(),
        startsAt: new Date().toISOString(),
        customerGets,
        customerSelection: { all: true },
        appliesOncePerCustomer: oncePer ?? false,
        ...(usageLimit ? { usageLimit } : {}),
      },
    },
  );

  const errors = result.data?.discountCodeBasicCreate?.userErrors ?? [];
  if (errors.length > 0) {
    return NextResponse.json({ error: errors[0].message }, { status: 400 });
  }

  const shopifyId = result.data?.discountCodeBasicCreate?.codeDiscountNode?.id;
  if (!shopifyId) {
    return NextResponse.json({ error: "shopify did not return a discount ID" }, { status: 500 });
  }

  const newCode: DiscountCode = {
    id: shopifyId,
    code: code.toUpperCase(),
    title,
    type,
    value,
    active: true,
    createdAt: new Date().toISOString(),
    oncePer: oncePer ?? false,
    usageLimit: usageLimit ?? null,
  };

  const codes = await readCodes();
  const writeErr = await writeCodes([...codes, newCode]);
  if (writeErr) console.warn("[admin/codes] metafield write warning:", writeErr);

  return NextResponse.json({ code: newCode });
}
