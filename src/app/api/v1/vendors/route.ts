import { ensureSeeded } from "@/lib/seed";
import { ok } from "@/lib/api-helpers";
import { VendorModel } from "@/models";

export async function GET() {
  await ensureSeeded();
  const vendors = await VendorModel.find({ approvalStatus: "approved", accountStatus: "active" }, { _id: 0 }).lean();
  return ok(vendors);
}
