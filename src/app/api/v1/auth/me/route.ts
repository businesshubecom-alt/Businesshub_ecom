import { ensureSeeded } from "@/lib/seed";
import { getSessionUser, rotateRefreshSession } from "@/lib/server-auth";
import { ok } from "@/lib/api-helpers";

export async function GET() {
  await ensureSeeded();
  const user = (await getSessionUser()) ?? (await rotateRefreshSession());
  return ok(user);
}
