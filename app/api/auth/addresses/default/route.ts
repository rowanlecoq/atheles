import { setDefaultCustomerAddress } from "lib/auth/shopify-customer";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function PUT(req: Request) {
  const cookieStore = await cookies();
  const token = cookieStore.get("atheles-auth-token")?.value;
  if (!token) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    const { addressId } = await req.json();
    const result = await setDefaultCustomerAddress(token, addressId);
    if (!result.success) return NextResponse.json({ error: result.error }, { status: 400 });
    // Store choice server-side so it survives refresh regardless of localStorage/Shopify propagation
    const res = NextResponse.json({ success: true });
    res.cookies.set("atheles-default-addr", addressId, {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
      httpOnly: false,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "failed to set default address" }, { status: 500 });
  }
}
