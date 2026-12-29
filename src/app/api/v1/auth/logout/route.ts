import { NextResponse } from "next/server";
import { verifySameOrigin } from "@/lib/api-helpers";
import { clearSessionCookie } from "@/lib/server-auth";

export async function POST(req: Request) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;

  await clearSessionCookie();
  return NextResponse.json({ success: true, message: "Signed out successfully" });
}
