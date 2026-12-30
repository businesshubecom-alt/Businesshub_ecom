import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { fail, ok, requireSession, verifySameOrigin } from "@/lib/api-helpers";
import { normalizeCloudinaryCloudName } from "@/lib/cloudinary-config";

export async function POST(req: Request) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;

  const session = await requireSession();
  if (session instanceof NextResponse) return session;

  const cloudName = normalizeCloudinaryCloudName(
    process.env.CLOUDINARY_CLOUD_NAME || process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
  );
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    return ok({ deleted: false, skipped: true });
  }

  const body = (await req.json()) as { publicId?: string; resourceType?: string };
  const publicId = body.publicId?.trim() ?? "";
  const resourceType = body.resourceType ?? "image";
  if (resourceType !== "image" && resourceType !== "raw") {
    return fail("Invalid Cloudinary resource type.", 400);
  }
  if (!publicId || (!publicId.includes(`/${session.id}/`) && session.role !== "admin")) {
    return fail("Not authorized to delete this file.", 403);
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const signature = crypto
    .createHash("sha1")
    .update(`public_id=${publicId}&timestamp=${timestamp}${apiSecret}`)
    .digest("hex");

  const form = new URLSearchParams({
    public_id: publicId,
    timestamp: String(timestamp),
    api_key: apiKey,
    signature,
  });

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/destroy`, {
    method: "POST",
    body: form,
  });
  const data = (await res.json()) as { result?: string };
  return ok({ deleted: data.result === "ok" });
}
