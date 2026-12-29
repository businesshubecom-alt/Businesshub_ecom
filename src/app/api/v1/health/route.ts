import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import { ensureSeeded } from "@/lib/seed";
import { ok, fail } from "@/lib/api-helpers";

export async function GET() {
  try {
    await connectToDatabase();
    await ensureSeeded();
    return ok({
      status: "connected",
      database: mongoose.connection.name,
      readyState: mongoose.connection.readyState,
    });
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Database connection failed", 500);
  }
}
