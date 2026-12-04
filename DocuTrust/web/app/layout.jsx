import "./globals.css";

export const metadata = {
  title: "DocuTrust — Public verification",
  description: "Verify the authenticity of a document sealed with DocuTrust.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-bg text-text antialiased">{children}</body>
    </html>
  );
}
