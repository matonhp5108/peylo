import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next"
import "./globals.css";

export const metadata: Metadata = {
  title: "Peylo | Money skills for real life",
  description:
    "Build practical financial confidence through short, rewarding daily lessons.",
  icons: {
    icon: "/peylo-icon.png",
    apple: "/peylo-icon.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Peylo",
  },
  formatDetection: { telephone: false },
};

export const viewport = {
  themeColor: "#282c34",
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="dark" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
      <Analytics />
    </html>
  );
}
