import { createCustomerAddress, getCustomerAddresses } from "lib/auth/shopify-customer";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const numericId = (id: string | null | undefined) =>
  id?.split("/").pop()?.split("?")[0] ?? id ?? null;

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get("atheles-auth-token")?.value ?? null;
  if (!token) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    const result = await getCustomerAddresses(token);
    // If user has an explicit cookie choice, honour it over Shopify's (possibly stale) default
    const cookieChoice = cookieStore.get("atheles-default-addr")?.value ?? null;
    if (cookieChoice) {
      const choiceNumeric = numericId(cookieChoice);
      const match = result.addresses.find((a) => numericId(a.id) === choiceNumeric);
      if (match) result.defaultAddressId = match.id;
    }
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "failed to fetch addresses" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const token = (await cookies()).get("atheles-auth-token")?.value ?? null;
  if (!token) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    const address = await req.json();
    const result = await createCustomerAddress(token, address);
    if ("error" in result) return NextResponse.json({ error: result.error }, { status: 400 });
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "failed to create address" }, { status: 500 });
  }
}
