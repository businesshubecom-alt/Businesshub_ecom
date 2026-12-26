import type { Metadata } from "next";
import { ResetPasswordClient } from "@/components/pages/ResetPasswordClient";

export const metadata: Metadata = {
  title: "Set a new password — Bznesshub",
  description: "Choose a new password for your Bznesshub account.",
  robots: { index: false },
};

export default function ResetPasswordPage() {
  return <ResetPasswordClient />;
}
