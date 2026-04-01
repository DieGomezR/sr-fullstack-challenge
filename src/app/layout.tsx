import type { Metadata, Viewport } from "next";

import { AppProviders } from "@/components/app-providers";
import { cn } from "@/lib/utils";

import "./globals.css";

const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "Logistics Notification Hub",
    template: "%s | Logistics Notification Hub",
  },
  description:
    "Internal dashboard for monitoring warehouse notifications in real time.",
  applicationName: "Logistics Notification Hub",
  keywords: [
    "logistics",
    "warehouse monitoring",
    "real-time dashboard",
    "notifications",
    "operations",
  ],
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
};

export const viewport: Viewport = {
  themeColor: "#08101f",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn("dark h-full font-sans antialiased")}
    >
      <body className="min-h-full flex flex-col">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-lg focus:bg-background focus:px-4 focus:py-3 focus:text-sm focus:text-white focus:ring-2 focus:ring-orange-300"
        >
          Skip to main content
        </a>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
