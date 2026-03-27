import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SketchMail - Your Hand-Drawn Email Client",
  description: "A beautiful email client with a 2D sketch art style",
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
