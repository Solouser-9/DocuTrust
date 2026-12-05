"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import Logo from "@/components/Logo";

// Accept a full verify link (.../verify/<token> or .../api/public/verify/<token>)
// or a bare token. Anything else is passed through untouched - the verify page
// renders its "not available" state for unknown values.
function extractToken(raw) {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  const match = trimmed.match(/verify\/([A-Za-z0-9_-]+)/);
  return match ? match[1] : trimmed;
}

const STEPS = [
  {
    n: "01",
    title: "Open the proof",
    body: "The issuer hands you a link or token. No account, no install — verification is public.",
    icon: "link",
  },
  {
    n: "02",
    title: "Compare the digest",
    body: "The seal carries the document's SHA-256 fingerprint. Any copy is digested and compared byte-for-byte.",
    icon: "hash",
  },
  {
    n: "03",
    title: "Read the verdict",
    body: "Valid, tampered, expired or revoked — stamped plainly, with the sealed metadata beside it.",
    icon: "stamp",
  },
];

const PILLARS = [
  {
    title: "Digest-first",
    body: "Every proof is anchored to a SHA-256 digest of the exact bytes — change one comma and the fingerprint changes completely.",
  },
  {
    title: "Metadata sealed",
    body: "Title, issuer, version and timestamps travel inside the proof and are covered by the same integrity check.",
  },
  {
    title: "Minimal exposure",
    body: "Verification compares digests and metadata only. Originals stay in the issuer vault; contents are never exposed or stored.",
  },
];

function StepIcon({ name }) {
  const common = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    className: "h-5 w-5",
    "aria-hidden": true,
  };
  if (name === "link") {
    return (
        <svg {...common}>
          <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
          <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
        </svg>
    );
  }
  if (name === "hash") {
    return (
        <svg {...common}>
          <path d="M4 9h16M4 15h16M10 3 8 21M16 3l-2 18" />
        </svg>
    );
  }
  return (
      <svg {...common}>
        <path d="M5 22h14" />
        <path d="M19.27 13.73A2.5 2.5 0 0 0 17.5 13h-11a2.5 2.5 0 0 0-2.5 2.5V17a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-1.5c0-.66-.26-1.3-.73-1.77Z" />
        <path d="M14 13V8.5C14 7 15 7 15 5a3 3 0 0 0-6 0c0 2 1 2 1 3.5V13" />
      </svg>
  );
}

function ShieldGlyph() {
  return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5" aria-hidden="true">
        <path d="M12 3l7 3v5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z" />
        <path d="m9 11.5 2 2 4-4.5" />
      </svg>
  );
}

const clamp01 = (v) => Math.min(1, Math.max(0, v));

export default function LandingPage() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [nudge, setNudge] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const inputRef = useRef(null);
  const howRef = useRef(null);
  const trustRef = useRef(null);
  const token = useMemo(() => extractToken(value), [value]);

  // Progressive reveals: [data-reveal] elements fade-rise once, then stay put.
  useEffect(() => {
    const elements = document.querySelectorAll("[data-reveal]");
    const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("in-view");
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.15 }
    );
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  // Scroll-driven parallax + pinned how-it-works progress + trust-band hue shift
  // (paper -> ink -> paper). Everything is rAF-throttled and skipped when the
  // visitor prefers reduced motion.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const scrollY = window.scrollY;
        document.querySelectorAll("[data-parallax]").forEach((el) => {
          const speed = parseFloat(el.dataset.parallax || "0");
          el.style.transform = `translate3d(0, ${(scrollY * speed).toFixed(1)}px, 0)`;
        });

        if (howRef.current) {
          const rect = howRef.current.getBoundingClientRect();
          const viewport = window.innerHeight;
          const pinned = rect.height - viewport;
          const progress =
              pinned > 200
                  ? clamp01(-rect.top / pinned)
                  : clamp01((viewport - rect.top) / (rect.height + viewport));
          setActiveStep(Math.min(2, Math.floor(progress * 3)));
        }

        if (trustRef.current) {
          const rect = trustRef.current.getBoundingClientRect();
          const viewport = window.innerHeight;
          const progress = clamp01((viewport * 0.6 - rect.top) / (rect.height + viewport * 0.2));
          const t = 1 - Math.abs(2 * progress - 1);
          const styles = getComputedStyle(document.documentElement);
          const hex = (name, fallback) => {
            const raw = styles.getPropertyValue(name).trim();
            return /^#[0-9a-fA-F]{6}$/.test(raw)
                ? [parseInt(raw.slice(1, 3), 16), parseInt(raw.slice(3, 5), 16), parseInt(raw.slice(5, 7), 16)]
                : fallback;
          };
          const paper = hex("--color-parchment", [247, 243, 234]);
          const ink = hex("--color-ink", [14, 27, 44]);
          const mix = (a, b) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
          const bg = mix(paper, ink);
          const fg = mix(ink, paper);
          const style = trustRef.current.style;
          style.backgroundColor = `rgb(${bg.join(" ")})`;
          style.color = `rgb(${fg.join(" ")})`;
          style.setProperty("--band-fg-rgb", fg.join(" "));
          style.setProperty("--band-line", bg.join(" "));
        }
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  const submit = (event) => {
    event.preventDefault();
    if (!token) {
      setNudge(true);
      inputRef.current?.focus();
      return;
    }
    setNudge(false);
    router.push(`/verify/${encodeURIComponent(token)}`);
  };

  const focusToken = () => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    inputRef.current?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
    inputRef.current?.focus({ preventScroll: true });
  };

  return (
      <>
        {/* Hero: staged entrance — seal, wordmark, tagline, then the token input. */}
        <section id="verify" className="relative overflow-hidden px-4 pb-16 pt-32 sm:px-6">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div data-parallax="0.16" className="absolute -top-24 left-[8%] h-72 w-72 rounded-full bg-seal/20 blur-3xl" />
            <div data-parallax="-0.10" className="absolute right-[6%] top-40 h-80 w-80 rounded-full bg-info/15 blur-3xl" />
            <div data-parallax="0.08" className="absolute bottom-0 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-sage/15 blur-3xl" />
          </div>

          <div className="relative mx-auto flex max-w-2xl flex-col items-center text-center">
            <div className="rise">
              <Logo size={76} className="drop-shadow-[0_18px_30px_rgba(217,164,65,0.35)]" />
            </div>
            <h1
                className="rise mt-7 font-display text-4xl font-bold tracking-tight sm:text-5xl"
                style={{ animationDelay: "90ms" }}
            >
              DocuTrust
            </h1>
            <p className="rise mt-3 text-base text-muted sm:text-lg" style={{ animationDelay: "170ms" }}>
              Sealed records. Verified proof.
            </p>

            <form onSubmit={submit} noValidate className="rise mt-9 w-full" style={{ animationDelay: "250ms" }}>
              <label htmlFor="token" className="sr-only">
                Verification link or token
              </label>
              {/* Single clipped input-group: the wrapper owns radius/border/ring and
                overflow-hidden clips the children, so the button's right edge and
                the input's left edge follow the exact same curve as the outline. */}
              <div
                  className={`flex flex-col overflow-hidden rounded-sheet border-2 bg-paper shadow-warm transition-colors sm:flex-row sm:items-stretch ${
                      nudge
                          ? "border-coral"
                          : "border-seal/70 focus-within:border-seal focus-within:ring-4 focus-within:ring-seal/25"
                  }`}
              >
                <input suppressHydrationWarning
                       id="token"
                       name="token"
                       ref={inputRef}
                       value={value}
                       onChange={(event) => {
                         setValue(event.target.value);
                         if (nudge) setNudge(false);
                       }}
                       placeholder="Paste a verification link or token"
                       autoComplete="off"
                       spellCheck={false}
                       aria-invalid={nudge}
                       aria-describedby="token-hint"
                       className="min-w-0 flex-1 border-0 bg-transparent px-5 py-4 font-mono text-sm text-ink outline-none placeholder:text-muted/70"
                />
                <button suppressHydrationWarning
                        type="submit"
                        className="shrink-0 border-0 bg-seal px-6 py-4 text-sm font-bold text-ink transition hover:brightness-105 active:scale-[0.98]"
                >
                  Verify document
                </button>
              </div>
              <p
                  id="token-hint"
                  role={nudge ? "alert" : undefined}
                  className={`mt-2 text-xs ${nudge ? "font-semibold text-coral-text" : "text-muted"}`}
              >
                {nudge
                    ? "Paste a verification link or token first."
                    : "Links like …/verify/<token> work too — the token is extracted automatically."}
              </p>
            </form>

            <div
                className="rise mt-8 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-xs text-muted"
                style={{ animationDelay: "330ms" }}
            >
            <span className="inline-flex items-center gap-1.5">
              <ShieldGlyph />
              SHA-256 integrity
            </span>
              <span aria-hidden="true" className="h-1 w-1 rounded-full bg-line" />
              <span>No document contents exposed</span>
              <span aria-hidden="true" className="h-1 w-1 rounded-full bg-line" />
              <span>Works on any device</span>
            </div>
          </div>
        </section>

        {/* How it works: pinned on desktop, progressive step highlights. */}
        <section id="how" ref={howRef} className="relative px-4 md:h-[230vh]">
          <div className="py-6 md:sticky md:top-0 md:flex md:h-screen md:flex-col md:justify-center md:py-0">
            <div className="mx-auto w-full max-w-5xl">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-seal-text" data-reveal>
                How it works
              </p>
              <h2 className="mt-3 max-w-xl font-display text-3xl font-bold tracking-tight sm:text-4xl" data-reveal>
                Three steps between doubt and certainty.
              </h2>

              <ol className="mt-10 grid gap-4 md:grid-cols-3">
                {STEPS.map((step, index) => (
                    <li
                        key={step.n}
                        data-reveal
                        style={{ transitionDelay: `${index * 90}ms` }}
                        className={`rounded-card border bg-paper p-6 transition duration-500 ${
                            activeStep === index ? "-translate-y-1 border-seal shadow-lift" : "border-line"
                        }`}
                    >
                      <div
                          className={`flex h-10 w-10 items-center justify-center rounded-chip transition-colors duration-500 ${
                              activeStep === index ? "bg-seal text-ink" : "bg-cream text-muted"
                          }`}
                      >
                        <StepIcon name={step.icon} />
                      </div>
                      <p className="mt-4 font-mono text-xs text-seal-text">{step.n}</p>
                      <h3 className="mt-1 font-display text-lg font-bold">{step.title}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-muted">{step.body}</p>
                    </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* Trust band: hue shifts paper -> ink -> paper as it crosses mid-viewport. */}
        <section
            id="trust"
            ref={trustRef}
            className="band mx-auto mt-20 max-w-6xl rounded-sheet border px-4 py-16 shadow-lift sm:px-10 sm:py-20"
            style={{ borderColor: "rgb(var(--band-line) / 0.5)" }}
        >
          <div className="mx-auto max-w-3xl text-center" data-reveal>
            <p
                className="text-xs font-bold uppercase tracking-[0.2em]"
                style={{ color: "rgb(var(--band-fg-rgb) / 0.7)" }}
            >
              Trust
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              The seal is arithmetic.
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed" style={{ color: "rgb(var(--band-fg-rgb) / 0.8)" }}>
              Verification never interprets your document — it measures it. The sealed digest turns
              authenticity into a comparison anyone can audit, on any device, without trusting our
              word for it.
            </p>
          </div>

          <div className="mx-auto mt-10 grid max-w-4xl gap-4 sm:grid-cols-3">
            {PILLARS.map((pillar) => (
                <div
                    key={pillar.title}
                    data-reveal
                    className="rounded-card border p-5"
                    style={{
                      borderColor: "rgb(var(--band-line) / 0.5)",
                      backgroundColor: "rgb(var(--band-fg-rgb) / 0.06)",
                    }}
                >
                  <h3 className="font-display text-base font-bold">{pillar.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed" style={{ color: "rgb(var(--band-fg-rgb) / 0.75)" }}>
                    {pillar.body}
                  </p>
                </div>
            ))}
          </div>
        </section>

        {/* Closing action. */}
        <section className="mx-auto mt-16 max-w-3xl px-4 pb-24 text-center sm:px-6" data-reveal>
          <div className="rounded-card border border-line bg-paper p-8 shadow-warm sm:p-10">
            <Logo size={40} className="mx-auto" />
            <h2 className="mt-4 font-display text-2xl font-bold tracking-tight">Have a proof in hand?</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
              Paste the link or token — the verdict takes a second, and your document never leaves
              your hands.
            </p>
            <button suppressHydrationWarning
                    type="button"
                    onClick={focusToken}
                    className="mt-6 inline-flex items-center justify-center rounded-chip bg-seal px-6 py-3 text-sm font-bold text-ink shadow-warm transition hover:brightness-105 active:scale-95"
            >
              Verify a document
            </button>
          </div>
        </section>
      </>
  );
}