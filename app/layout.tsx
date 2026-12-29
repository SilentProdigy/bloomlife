import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./modules.css";
export const metadata: Metadata = {
  title: "BloomLife • My 6 F’s",
  description:
    "Track Fitness and Health, Faculty of Learning, Faith, Finances, Family and Future.",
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
