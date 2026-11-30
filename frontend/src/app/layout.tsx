import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AEON — Urban Emergency Intelligence",
  description:
    "An AI-powered urban incident detection and emergency response intelligence network for Bengaluru.",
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