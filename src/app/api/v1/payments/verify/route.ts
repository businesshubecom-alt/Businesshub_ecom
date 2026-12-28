import { NextResponse } from "next/server";
import { ok, requireSession } from "@/lib/api-helpers";

export async function POST(req: Request) {
  const session = await requireSession();
  if (session instanceof NextResponse) return session;
  await req.json();
  return ok({ verified: false, status: "mock_pending" });
}
