import { NextResponse } from "next/server";
import { ok, requireVendor, verifySameOrigin } from "@/lib/api-helpers";
import { NotificationModel } from "@/models";

export async function GET() {
  const ctx = await requireVendor();
  if (ctx instanceof NextResponse) return ctx;

  const notifications = await NotificationModel.find({ userId: ctx.user.id }, { _id: 0 })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  return ok(notifications);
}

export async function PATCH(req: Request) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;

  const ctx = await requireVendor();
  if (ctx instanceof NextResponse) return ctx;

  const body = (await req.json()) as { id?: string; markAll?: boolean };
  if (body.markAll) {
    await NotificationModel.updateMany({ userId: ctx.user.id, isRead: false }, { $set: { isRead: true } });
  } else if (body.id) {
    await NotificationModel.updateOne(
      { id: body.id, userId: ctx.user.id },
      { $set: { isRead: true } },
    );
  }
  return ok({ updated: true });
}
