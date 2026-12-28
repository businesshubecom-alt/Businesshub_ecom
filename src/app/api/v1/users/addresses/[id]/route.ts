import { NextResponse } from "next/server";
import { ok, requireSession } from "@/lib/api-helpers";
import { AddressModel } from "@/models";

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireSession();
  if (session instanceof NextResponse) return session;
  const { id } = await params;
  await AddressModel.deleteOne({ id, userId: session.id });
  return ok({ deleted: true });
}
