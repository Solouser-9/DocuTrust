import Link from "next/link";
import Logo from "./Logo";

// Shared footer: seal mark, tagline, the three section anchors, colophon.
export default function SiteFooter() {
  return (
    <footer className="border-t border-line bg-paper/60">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3">
          <Logo size={28} />
          <div>
            <p className="font-display font-bold tracking-tight">DocuTrust</p>
            <p className="text-xs text-muted">Sealed records. Verified proof.</p>
          </div>
        </div>

        <nav
          className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-semibold text-muted"
          aria-label="Footer"
        >
          <Link href="/#verify" className="transition-colors hover:text-ink">
            Verify
          </Link>
          <Link href="/#how" className="transition-colors hover:text-ink">
            How it works
          </Link>
          <Link href="/#trust" className="transition-colors hover:text-ink">
            Trust
          </Link>
        </nav>

        <p className="text-xs leading-relaxed text-muted">
          © {new Date().getFullYear()} DocuTrust. Verification reads integrity metadata only —
          document contents stay sealed.
        </p>
      </div>
    </footer>
  );
}
