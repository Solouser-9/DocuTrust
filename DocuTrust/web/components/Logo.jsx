// Canonical DocuTrust mark — inline SVG twin of mobile/src/components/Logo.js and
// scripts/gen-brand-assets.mjs: same 0..100 geometry, same mobile palette tokens
// (palette.amber seal, palette.ink check). Keep the three in sync.
//
// The check-mark stroke uses `var(--color-ink, #0F172A)` so it follows the
// active scheme — dark ink on blue seal in light mode, light ink on blue seal
// in dark mode (WCAG AA contrast in both).
const SEAL = "#2563EB"; // mobile palette.amber
const CHECK = "var(--color-ink, #0F172A)"; // mobile palette.ink (scheme-aware)

export default function Logo({ size = 40, className = "", title = "DocuTrust seal" }) {
  return (
      <svg
          width={size}
          height={size}
          viewBox="0 0 100 100"
          fill="none"
          role="img"
          aria-label={title}
          className={className}
      >
        {/* seal body: circle top + pointed bottom, tangent lines meeting at the apex */}
        <path
            d="M50 8 A32 32 0 0 0 24.78 59.69 L50 92 L75.22 59.69 A32 32 0 0 0 50 8 Z"
            fill={SEAL}
        />
        {/* engraved check */}
        <path
            d="M34 46 L46 58 L68 34"
            stroke={CHECK}
            strokeWidth="7"
            strokeLinecap="round"
            strokeLinejoin="round"
        />
      </svg>
  );
}