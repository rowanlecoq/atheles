import { NextResponse } from "next/server";
import { adminFetch, verifyAdmin, readMetafield, writeMetafield } from "lib/admin/utils";

export const dynamic = "force-dynamic";

export type DiscountCode = {
  id: string;
  codeNodeId?: string;
  code: string;
  title: string;
  type: "percentage" | "fixed" | "other";
  value: number;
  athleteSlug?: string;
  athleteName?: string;
  allowedTiers?: string[];
  active: boolean;
  createdAt: string;
  endsAt: string | null;
  oncePer: boolean;
  usageLimit: number | null;
  usageCount: number;
};

type CodeMeta = Record<string, { athleteSlug?: string; athleteName?: string; allowedTiers?: string[] }>;

async function readMeta(): Promise<CodeMeta> {
  const raw = await readMetafield("discount-codes-meta");
  return raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as CodeMeta) : {};
}

async function writeMeta(meta: CodeMeta): Promise<void> {
  await writeMetafield("discount-codes-meta", meta);
}

export async function GET() {
  if (!(await verifyAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  try {
    const [result, meta] = await Promise.all([
      adminFetch(`
        query {
          codeDiscountNodes(first: 100, sortKey: CREATED_AT, reverse: true) {
            nodes {
              id
              codeDiscount {
                ... on DiscountCodeBasic {
                  title
                  status
                  startsAt
                  endsAt
                  usageLimit
                  asyncUsageCount
                  appliesOncePerCustomer
                  codes(first: 1) { nodes { id code } }
                  customerGets {
                    value {
                      ... on DiscountPercentage { percentage }
                      ... on DiscountAmount { amount { amount } }
                    }
                  }
                }
                ... on DiscountCodeBxgy {
                  title
                  status
                  codes(first: 1) { nodes { code } }
                }
                ... on DiscountCodeFreeShipping {
                  title
                  status
                  codes(first: 1) { nodes { code } }
                }
              }
            }
          }
        }
      `),
      readMeta(),
    ]);

    const nodes = result.data?.codeDiscountNodes?.nodes ?? [];
    const codes: DiscountCode[] = nodes
      .map((node: { id: string; codeDiscount: Record<string, unknown> | null }) => {
        const d = node.codeDiscount;
        if (!d) return null;
        const codeNode = (d.codes as { nodes: { id: string; code: string }[] } | undefined)?.nodes?.[0];
        const code = codeNode?.code;
        if (!code) return null;

        let type: DiscountCode["type"] = "other";
        let value = 0;
        const v = (d.customerGets as { value: Record<string, unknown> } | undefined)?.value;
        if (v) {
          if (typeof v.percentage === "number") {
            type = "percentage";
            value = Math.round(v.percentage * 100);
          } else if (v.amount && typeof (v.amount as { amount: string }).amount === "string") {
            type = "fixed";
            value = parseFloat((v.amount as { amount: string }).amount);
          }
        }

        const nodeMeta = meta[node.id] ?? {};
        return {
          id: node.id,
          codeNodeId: codeNode?.id,
          code,
          title: (d.title as string) || code,
          type,
          value,
          active: d.status === "ACTIVE",
          createdAt: (d.startsAt as string) || new Date().toISOString(),
          endsAt: (d.endsAt as string | null) ?? null,
          oncePer: (d.appliesOncePerCustomer as boolean) || false,
          usageLimit: (d.usageLimit as number | null) ?? null,
          usageCount: (d.asyncUsageCount as number) || 0,
          athleteSlug: nodeMeta.athleteSlug,
          athleteName: nodeMeta.athleteName,
          allowedTiers: nodeMeta.allowedTiers,
        } satisfies DiscountCode;
      })
      .filter(Boolean) as DiscountCode[];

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
    endsAt: null,
    oncePer: oncePer ?? false,
    usageLimit: usageLimit ?? null,
    usageCount: 0,
  };

  return NextResponse.json({ code: newCode });
}
