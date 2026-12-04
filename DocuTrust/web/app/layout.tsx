import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DocuTrust — Public verification",
  description: "Verify the authenticity of a document sealed with DocuTrust.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-bg text-text antialiased">{children}</body>
    </html>
  );
}
