import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BUCKMe",
  description: "Workouts with or without equipment",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-ink text-chalk antialiased">{children}</body>
    </html>
  );
}