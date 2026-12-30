import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { fail, ok, requireSession, verifySameOrigin } from "@/lib/api-helpers";
import { normalizeCloudinaryCloudName } from "@/lib/cloudinary-config";

const ALLOWED_FOLDERS = ["vendor-kyc", "vendor-products", "vendor-store", "profiles"];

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
    return fail("Cloudinary server credentials are not configured.", 503);
  }

  const body = (await req.json()) as { folder?: string };
  const requestedFolder = body.folder?.trim() ?? "vendor-products";
  const safeBase = ALLOWED_FOLDERS.includes(requestedFolder) ? requestedFolder : "vendor-products";
  const folder = `bznesshub/${safeBase}/${session.id}`;
  const timestamp = Math.floor(Date.now() / 1000);

  const signature = crypto
    .createHash("sha1")
    .update(`folder=${folder}&timestamp=${timestamp}${apiSecret}`)
    .digest("hex");

  return ok({
    cloudName,
    apiKey,
    timestamp,
    signature,
    folder,
  });
}
