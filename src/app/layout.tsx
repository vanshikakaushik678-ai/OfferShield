
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OfferShield AI | Safer Career Opportunities",
  description:
    "Screen suspicious job offers and internship messages. Identify warning signs and make safer career decisions with OfferShield AI.",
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
