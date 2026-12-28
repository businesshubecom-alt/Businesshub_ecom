import { NextResponse } from "next/server";
import { ok, requireSession } from "@/lib/api-helpers";
import { UserModel } from "@/models";

export async function GET() {
  const session = await requireSession();
  if (session instanceof NextResponse) return session;
  const doc = await UserModel.findOne({ id: session.id }, { wishlistIds: 1, _id: 0 }).lean();
  return ok(doc?.wishlistIds ?? []);
}
