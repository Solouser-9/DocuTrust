import "./globals.css";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";

export const metadata = {
  title: "DocuTrust — Seal-verified documents",
  description:
    "Verify the authenticity of a document sealed with DocuTrust. Paste a proof link or token and see whether your copy is byte-identical to what the issuer approved.",
};

// Applies the saved theme before first paint so dark mode never flashes.
const themeInit = `(function(){try{var s=localStorage.getItem("docutrust-theme");var d=s?s==="dark":window.matchMedia("(prefers-color-scheme: dark)").matches;if(d)document.documentElement.classList.add("dark");}catch(e){}})();`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-parchment text-ink antialiased">
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
        <div className="backdrop" aria-hidden="true">
          <div className="aurora" />
        </div>
        <SiteHeader />
        <main id="main">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
