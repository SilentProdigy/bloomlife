import type { Metadata, Viewport } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "BloomLife • Daily wellness",
  description:
    "Grow a garden with everyday habits, plan your meals and celebrate small wins.",
  manifest: "/manifest.webmanifest",
  icons: { apple: "/apple.png", icon: "/192.png" },
  appleWebApp: { capable: true, title: "BloomLife", statusBarStyle: "default" },
};
export const viewport: Viewport = {
  themeColor: "#fafbf6",
  viewportFit: "cover",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
