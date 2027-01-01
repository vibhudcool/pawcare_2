import type { Metadata, Viewport } from "next";

import { PwaRegister } from "@/components/shared/pwa-register";
import { ThemeScript } from "@/components/theme/theme-provider";
import { Toaster } from "@/components/ui/sonner";

import "./globals.css";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: {
    default: "Between Us — Two hearts. One story. Endless memories.",
    template: "%s · Between Us",
  },
  description:
    "Between Us is a private digital home for couples: daily diaries, shared memories, love letters, streaks and the little rituals that keep two people close.",
  applicationName: "Between Us",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Between Us" },
  icons: {
    icon: [{ url: "/icons/icon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/icons/apple-touch-icon.svg", type: "image/svg+xml" }],
  },
  openGraph: {
    title: "Between Us",
    description: "A private digital home for two. Diaries, memories, letters and streaks — visible only to you.",
    type: "website",
    url: APP_URL,
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FFF8F2" },
    { media: "(prefers-color-scheme: dark)", color: "#18121E" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body className="min-h-dvh antialiased">
        {children}
        <Toaster />
        <PwaRegister />
      </body>
    </html>
  );
}
