import { ok } from "@/lib/api-helpers";

export async function POST(req: Request) {
  const body = (await req.json()) as { email?: string };
  return ok({
    message: `If ${body.email ?? "your email"} exists, a password reset OTP has been queued.`,
  });
}
