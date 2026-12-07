import { getCustomerByToken, updateCustomerTier } from "lib/auth/shopify-customer";
import { unstable_cache } from "next/cache";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

// Cache customer lookups per token for 60s — avoids hitting Shopify on every
// navbar render and repeated profile page loads within the same minute.
const getCachedCustomer = unstable_cache(
  async (token: string) => getCustomerByToken(token),
  ["customer-session"],
  { revalidate: 60 },
);

const TIERS = [
  { name: "bronze", min: 0, max: 5000 },
  { name: "silver", min: 5000, max: 15000 },
  { name: "gold", min: 15000, max: 30000 },
  { name: "platinum", min: 30000, max: 50000 },
  { name: "champion", min: 50000, max: Infinity },
];

function getTierName(points: number): string {
  return (TIERS.find((t) => points >= t.min && points < t.max) || TIERS[0]!).name;
}

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("atheles-auth-token")?.value;

    if (!token) {
      return NextResponse.json({ user: null });
    }

    const customer = await getCachedCustomer(token);
    if (!customer) {
      cookieStore.delete("atheles-auth-token");
      cookieStore.delete("atheles-logged-in");
      return NextResponse.json({ user: null });
    }

    // Admin points override
    const adminEmails = (process.env.ADMIN_EMAILS || "").split(",").map((e) => e.trim().toLowerCase());
    const totalSpent = adminEmails.includes(customer.email.toLowerCase())
      ? "1100.00"
      : customer.totalSpent;

    // Auto-tag customer with their tier (non-blocking) — skip if athlete, admin, or manually overridden
    const points = Math.floor(parseFloat(totalSpent) * 50) + (customer.bonusPoints || 0);
    const tierName = getTierName(points);
    const effectiveTier = customer.isAdmin ? "admin"
      : customer.isAthlete ? "athlete"
      : customer.tierOverride ?? tierName;
    if (!customer.isAthlete && !customer.isAdmin && !customer.tierOverride) {
      updateCustomerTier(customer.email, tierName).catch(() => {});
    }

    // Get discount code for the customer's tier from env vars
    const discountCodes: Record<string, string | undefined> = {
      silver: process.env.DISCOUNT_SILVER,
      gold: process.env.DISCOUNT_GOLD,
      platinum: process.env.DISCOUNT_PLATINUM,
      champion: process.env.DISCOUNT_CHAMPION,
    };

    return NextResponse.json({
      user: {
        id: customer.id,
        email: customer.email,
        firstName: customer.firstName,
        lastName: customer.lastName,
        name: customer.displayName || customer.firstName || "athlete",
        phone: customer.phone,
        acceptsMarketing: customer.acceptsMarketing,
        createdAt: customer.createdAt,
        numberOfOrders: customer.numberOfOrders,
        totalSpent,
        points,
        bonusPoints: customer.bonusPoints || 0,
        dob: customer.dob,
        theme: customer.theme,
        globalTheme: customer.globalTheme,
        isAthlete: customer.isAthlete,
        isAdmin: customer.isAdmin,
        tierOverride: customer.tierOverride ?? null,
        discordLinked: !!customer.discordId,
        discordUsername: customer.discordUsername,
        discountCode: customer.isAthlete
          ? (process.env.DISCOUNT_ATHLETE || "athelesathlete")
          : (discountCodes[effectiveTier] || null),
      },
    });
  } catch {
    return NextResponse.json({ user: null });
  }
}
