import { NextResponse } from "next/server";
import { adminFetch, verifyAdmin } from "lib/admin/utils";

const VALID_TIERS = ["bronze", "silver", "gold", "platinum", "champion", "athlete", "admin", "auto"];
// "auto" clears the override so the user returns to points-based calculation

const ADMIN_EMAILS = new Set(
  (process.env.ADMIN_EMAILS || "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean),
);
const ADMIN_TOTAL_SPENT = 1100.00; // same override as session route

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await verifyAdmin())) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  try {
    const data = await adminFetch(`
      query {
        customers(first: 100, sortKey: CREATED_AT, reverse: true) {
          edges {
            node {
              id
              email
              firstName
              lastName
              tags
              createdAt
              numberOfOrders
              orders(first: 250) { edges { node { totalPrice } } }
              emailMarketingConsent {
                marketingState
              }
            }
          }
        }
      }
    `);

    if (data.errors) {
      const msg = data.errors.map((e: { message: string }) => e.message).join("; ");
      console.error("[admin/members] GraphQL errors:", msg);
      return NextResponse.json({ error: msg }, { status: 500 });
    }

    const customers = (data.data?.customers?.edges || []).map(
      (e: { node: Record<string, unknown> }) => {
        const c = e.node as {
          id: string;
          email: string;
          firstName: string;
          lastName: string;
          tags: string[];
          createdAt: string;
          numberOfOrders: string;
          orders: { edges: { node: { totalPrice: string } }[] };
          emailMarketingConsent: { marketingState: string } | null;
        };
        const tierTag = c.tags?.find((t) => t.startsWith("tier:"));
        const dobTag = c.tags?.find((t) => t.startsWith("dob:"));
        const overrideTag = c.tags?.find((t) => t.startsWith("tier-override:"));
        const bonusTag = c.tags?.find((t) => t.startsWith("bonus-points:"));
        const bonusPoints = bonusTag ? parseInt(bonusTag.replace("bonus-points:", ""), 10) || 0 : 0;
        const rawSpent = ADMIN_EMAILS.has(c.email?.toLowerCase())
          ? ADMIN_TOTAL_SPENT
          : (c.orders?.edges || []).reduce(
              (sum: number, edge: { node: { totalPrice: string } }) =>
                sum + parseFloat(edge.node.totalPrice || "0"),
              0,
            );
        const spendPoints = Math.floor(rawSpent * 50);
        return {
          id: c.id,
          email: c.email,
          name: `${c.firstName || ""} ${c.lastName || ""}`.trim() || c.email,
          tier: tierTag ? tierTag.replace("tier:", "") : "bronze",
          tierOverride: overrideTag ? overrideTag.replace("tier-override:", "") : null,
          dob: dobTag ? dobTag.replace("dob:", "") : null,
          bonusPoints,
          points: spendPoints + bonusPoints,
          createdAt: c.createdAt,
          orders: c.numberOfOrders || "0",
          tags: c.tags,
          newsletter: c.emailMarketingConsent?.marketingState === "SUBSCRIBED",
        };
      },
    );

    return NextResponse.json({ customers });
  } catch (err) {
    console.error("[admin/members] Error:", err);
    return NextResponse.json({ error: "failed to fetch customers" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!(await verifyAdmin())) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { customerId, tier, bonusPoints } = body;

  if (!customerId) {
    return NextResponse.json({ error: "customerId required" }, { status: 400 });
  }

  // Must provide tier or bonusPoints (or both)
  if (tier === undefined && bonusPoints === undefined) {
    return NextResponse.json({ error: "tier or bonusPoints required" }, { status: 400 });
  }

  if (tier !== undefined && !VALID_TIERS.includes(tier)) {
    return NextResponse.json({ error: `invalid tier. valid: ${VALID_TIERS.join(", ")}` }, { status: 400 });
  }

  if (bonusPoints !== undefined && (typeof bonusPoints !== "number" || !Number.isInteger(bonusPoints) || bonusPoints === 0)) {
    return NextResponse.json({ error: "bonusPoints must be a non-zero integer" }, { status: 400 });
  }

  const customerData = await adminFetch(
    `query node($id: ID!) { node(id: $id) { ... on Customer { id tags } } }`,
    { id: customerId },
  );

  const currentTags: string[] = customerData.data?.node?.tags || [];
  let newTags = currentTags;

  if (tier !== undefined) {
    // Strip existing tier and override tags
    newTags = newTags.filter(
      (t: string) => !t.startsWith("tier:") && !t.startsWith("tier-override:"),
    );
    if (tier !== "auto") {
      // Set tier tag + override tag so session route won't auto-overwrite
      newTags = [...newTags, `tier:${tier}`, `tier-override:${tier}`];
    }
  }

  if (bonusPoints !== undefined) {
    // Add to existing bonus points (additive, clamped at 0)
    const existingBonusTag = currentTags.find((t: string) => t.startsWith("bonus-points:"));
    const existingBonus = existingBonusTag ? parseInt(existingBonusTag.replace("bonus-points:", ""), 10) || 0 : 0;
    const newBonus = Math.max(0, existingBonus + bonusPoints);
    newTags = newTags.filter((t: string) => !t.startsWith("bonus-points:"));
    if (newBonus > 0) {
      newTags = [...newTags, `bonus-points:${newBonus}`];
    }
  }

  const updateData = await adminFetch(
    `mutation customerUpdate($input: CustomerInput!) {
      customerUpdate(input: $input) {
        customer { id tags }
        userErrors { message }
      }
    }`,
    { input: { id: customerId, tags: newTags } },
  );

  const errors = updateData.data?.customerUpdate?.userErrors || [];
  if (errors.length > 0) {
    return NextResponse.json({ error: errors[0].message }, { status: 400 });
  }

  // Compute resulting bonusPoints total for the client optimistic update
  const existingBonusTag2 = currentTags.find((t: string) => t.startsWith("bonus-points:"));
  const existingBonus2 = existingBonusTag2 ? parseInt(existingBonusTag2.replace("bonus-points:", ""), 10) || 0 : 0;
  const resultingBonus = bonusPoints !== undefined ? Math.max(0, existingBonus2 + bonusPoints) : undefined;
  return NextResponse.json({ success: true, tier, bonusPoints: resultingBonus });
}

export async function DELETE(request: Request) {
  if (!(await verifyAdmin())) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { customerId } = body;

  if (!customerId) {
    return NextResponse.json({ error: "customerId required" }, { status: 400 });
  }

  const result = await adminFetch(
    `mutation customerDelete($input: CustomerDeleteInput!) {
      customerDelete(input: $input) {
        deletedCustomerId
        userErrors { field message }
      }
    }`,
    { input: { id: customerId } },
  );

  const errors = result.data?.customerDelete?.userErrors || [];
  if (errors.length > 0) {
    return NextResponse.json({ error: errors[0].message }, { status: 400 });
  }

  return NextResponse.json({ success: true, deletedCustomerId: customerId });
}
