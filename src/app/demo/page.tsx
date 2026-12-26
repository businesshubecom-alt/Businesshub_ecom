import type { Metadata } from "next";
import { DemoClient } from "@/components/pages/DemoClient";

export const metadata: Metadata = {
  title: "Demo accounts — Bznesshub",
};

export default function DemoPage() {
  return <DemoClient />;
}
