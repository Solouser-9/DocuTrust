import "./globals.css";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";

export const metadata = {
    title: "DocuTrust — Seal-verified documents",
    description:
        "Verify the authenticity of a document sealed with DocuTrust. Paste a proof link or token and see whether your copy is byte-identical to what the issuer approved.",
};

const themeInit = `(function(){try{var s=localStorage.getItem("docutrust-theme");var d=s?s==="dark":window.matchMedia("(prefers-color-scheme: dark)").matches;if(d)document.documentElement.classList.add("dark");}catch(e){}})();`;

export default function RootLayout({ children }) {
    return (
        <html lang="en" suppressHydrationWarning>
        <body className="min-h-screen bg-parchment text-ink antialiased">
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
        <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-chip focus:bg-seal focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-ink focus:shadow-warm"
        >
            Skip to content
        </a>
        <div className="backdrop" aria-hidden="true">
            <div className="aurora" />
        </div>
        <SiteHeader />
        {/* ADDED tabIndex={-1} TO MAKE THE SKIP LINK ACTUALLY MOVE FOCUS */}
        <main id="main" tabIndex={-1} className="outline-none">{children}</main>
        <SiteFooter />
        </body>
        </html>
    );
}