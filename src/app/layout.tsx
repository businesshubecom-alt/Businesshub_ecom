import type { Metadata } from "next";
import type { ReactNode } from "react";
import "../styles.css";
import { Providers } from "@/components/providers";

export const metadata: Metadata = {
  title: "Bznesshub — Shop from trusted independent sellers",
  description:
    "Bznesshub is a multi-vendor marketplace where customers shop and independent sellers grow their business.",
  authors: [{ name: "Bznesshub" }],
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
  },
  openGraph: {
    title: "Bznesshub — Shop from trusted independent sellers",
    description:
      "Bznesshub is a multi-vendor marketplace where customers shop and independent sellers grow their business.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
        />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
