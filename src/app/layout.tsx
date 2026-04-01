import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "Logistics Notification Hub",
  description: "Initial scaffold for the senior full-stack challenge.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
