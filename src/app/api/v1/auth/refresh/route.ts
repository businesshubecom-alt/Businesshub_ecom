import { ensureSeeded } from "@/lib/seed";
import { fail, ok, verifySameOrigin } from "@/lib/api-helpers";
import { rotateRefreshSession } from "@/lib/server-auth";

export async function POST(req: Request) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;

  await ensureSeeded();
  const user = await rotateRefreshSession();
  if (!user) return fail("Refresh session is invalid or expired", 401);
  return ok(user);
}

