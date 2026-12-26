import type { Metadata } from "next";
import { AuthClient } from "@/components/pages/AuthClient";

export const metadata: Metadata = {
  title: "Sign in or register — Bznesshub",
  description: "Sign in to your Bznesshub account or create a new one to shop and sell.",
  openGraph: {
    title: "Sign in or register — Bznesshub",
    description: "Sign in to your Bznesshub account or create a new one to shop and sell.",
    type: "website",
  },
  twitter: {
    card: "summary",
  },
};

export default function AuthPage() {
  return <AuthClient />;
}
